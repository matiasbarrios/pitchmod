import Foundation
import Capacitor
import CoreMIDI

// MIDI over CoreMIDI, for iOS: WKWebView has no Web MIDI. It has the same
// shape as the Web MIDI transport (src/helpers/midi/webMidi.js): ports are
// listed by id (the endpoint's unique id) and name, a "change" event fires when
// something is plugged in or out, and a "message" event brings each MIDI 1.0
// message from the inputs being listened to. SysEx is ignored, as in Web MIDI
// without the sysex permission.
//
// State (listened inputs and their connections) is only touched on the main
// thread. Messages arrive on CoreMIDI's own thread and go straight to JS.
@objc(CoreMidiPlugin)
public class CoreMidiPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CoreMidiPlugin"
    public let jsName = "CoreMidi"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "listPorts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlisten", returnType: CAPPluginReturnPromise)
    ]

    private var client = MIDIClientRef()
    private var inPort = MIDIPortRef()
    private var outPort = MIDIPortRef()
    // Inputs JS listens to, by unique id, and the endpoint each one is
    // connected through. Reconnected when the setup changes, since a device
    // plugged in again is a new endpoint with the same unique id.
    private var listened = Set<MIDIUniqueID>()
    private var connected: [MIDIUniqueID: MIDIEndpointRef] = [:]

    override public func load() {
        // On the main thread, so setup notifications arrive there too.
        MIDIClientCreateWithBlock("Pitch Mod" as CFString, &client) { [weak self] notification in
            if notification.pointee.messageID == .msgSetupChanged {
                self?.setupChanged()
            }
        }
        MIDIOutputPortCreate(client, "Pitch Mod Out" as CFString, &outPort)
        MIDIInputPortCreateWithProtocol(client, "Pitch Mod In" as CFString, ._1_0, &inPort) { [weak self] list, refCon in
            guard let self, let refCon else { return }
            self.receive(list, from: Self.uniqueID(from: refCon))
        }
    }

    // MARK: - JS methods

    @objc func listPorts(_ call: CAPPluginCall) {
        let inputs = (0..<MIDIGetNumberOfSources()).compactMap { describe(MIDIGetSource($0)) }
        let outputs = (0..<MIDIGetNumberOfDestinations()).compactMap { describe(MIDIGetDestination($0)) }
        call.resolve(["inputs": inputs, "outputs": outputs])
    }

    @objc func send(_ call: CAPPluginCall) {
        guard let id = call.getString("outputId").flatMap({ MIDIUniqueID($0) }),
              let bytes = call.getArray("data", Int.self),
              let destination = endpoint(id) else {
            call.resolve()
            return
        }
        let words = Self.umpWords(bytes.map { UInt8(truncatingIfNeeded: $0) })
        if !words.isEmpty {
            var list = MIDIEventList()
            withUnsafeMutablePointer(to: &list) { listPointer in
                var packet = MIDIEventListInit(listPointer, ._1_0)
                words.withUnsafeBufferPointer { buffer in
                    packet = MIDIEventListAdd(listPointer, MemoryLayout<MIDIEventList>.size, packet, 0,
                                              buffer.count, buffer.baseAddress!)
                }
                MIDISendEventList(outPort, destination, listPointer)
            }
        }
        call.resolve()
    }

    @objc func listen(_ call: CAPPluginCall) {
        guard let id = call.getString("inputId").flatMap({ MIDIUniqueID($0) }) else {
            call.resolve()
            return
        }
        DispatchQueue.main.async {
            self.listened.insert(id)
            self.connect(id)
        }
        call.resolve()
    }

    @objc func unlisten(_ call: CAPPluginCall) {
        guard let id = call.getString("inputId").flatMap({ MIDIUniqueID($0) }) else {
            call.resolve()
            return
        }
        DispatchQueue.main.async {
            self.listened.remove(id)
            self.disconnect(id)
        }
        call.resolve()
    }

    // MARK: - Ports

    private func describe(_ endpoint: MIDIEndpointRef) -> [String: Any]? {
        var offline: Int32 = 0
        MIDIObjectGetIntegerProperty(endpoint, kMIDIPropertyOffline, &offline)
        var id: MIDIUniqueID = 0
        guard offline == 0,
              MIDIObjectGetIntegerProperty(endpoint, kMIDIPropertyUniqueID, &id) == noErr else { return nil }
        return ["id": String(id), "name": name(of: endpoint)]
    }

    private func name(of endpoint: MIDIEndpointRef) -> String {
        for property in [kMIDIPropertyDisplayName, kMIDIPropertyName] {
            var value: Unmanaged<CFString>?
            if MIDIObjectGetStringProperty(endpoint, property, &value) == noErr,
               let name = value?.takeRetainedValue() {
                return name as String
            }
        }
        return "MIDI"
    }

    private func endpoint(_ id: MIDIUniqueID) -> MIDIEndpointRef? {
        var object = MIDIObjectRef()
        var type = MIDIObjectType.other
        guard MIDIObjectFindByUniqueID(id, &object, &type) == noErr,
              type == .source || type == .destination else { return nil }
        return object
    }

    private func connect(_ id: MIDIUniqueID) {
        disconnect(id)
        guard let source = endpoint(id) else { return }
        if MIDIPortConnectSource(inPort, source, Self.refCon(for: id)) == noErr {
            connected[id] = source
        }
    }

    private func disconnect(_ id: MIDIUniqueID) {
        if let source = connected.removeValue(forKey: id) {
            MIDIPortDisconnectSource(inPort, source)
        }
    }

    private func setupChanged() {
        listened.forEach(connect)
        notifyListeners("change", data: [:])
    }

    // The source's unique id travels as the connection's refCon. The high bit
    // keeps the pointer non-null when the id is 0.
    private static func refCon(for id: MIDIUniqueID) -> UnsafeMutableRawPointer? {
        UnsafeMutableRawPointer(bitPattern: Int(UInt32(bitPattern: id)) | (1 << 32))
    }

    private static func uniqueID(from refCon: UnsafeMutableRawPointer) -> MIDIUniqueID {
        MIDIUniqueID(bitPattern: UInt32(truncatingIfNeeded: Int(bitPattern: refCon)))
    }

    // MARK: - Messages

    private static let wordsOffset = MemoryLayout<MIDIEventPacket>.offset(of: \MIDIEventPacket.words) ?? 12
    // Words per UMP packet, by message type (the top four bits).
    private static let umpSizes = [1, 1, 1, 2, 2, 4, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4]

    private func receive(_ list: UnsafePointer<MIDIEventList>, from id: MIDIUniqueID) {
        let inputId = String(id)
        for packet in list.unsafeSequence() {
            let count = Int(packet.pointee.wordCount)
            let words = UnsafeRawPointer(packet).advanced(by: Self.wordsOffset)
                .assumingMemoryBound(to: UInt32.self)
            var index = 0
            while index < count {
                let word = words[index]
                let type = Int(word >> 28)
                // 0x1: system common and real time; 0x2: MIDI 1.0 channel voice.
                if type == 0x1 || type == 0x2 {
                    let status = UInt8((word >> 16) & 0xFF)
                    let bytes = [status, UInt8((word >> 8) & 0x7F), UInt8(word & 0x7F)]
                    let length = Self.messageLength(status)
                    notifyListeners("message", data: [
                        "inputId": inputId,
                        "data": bytes.prefix(length).map { Int($0) }
                    ])
                }
                index += Self.umpSizes[type]
            }
        }
    }

    // Length of a MIDI 1.0 message from its status byte (0 for SysEx, skipped).
    private static func messageLength(_ status: UInt8) -> Int {
        switch status {
        case 0x80...0xBF, 0xE0...0xEF, 0xF2: return 3
        case 0xC0...0xDF, 0xF1, 0xF3: return 2
        case 0xF0, 0xF7: return 0
        default: return 1
        }
    }

    // MIDI 1.0 bytes (one or more whole messages, no running status) to UMP
    // words, group 0.
    private static func umpWords(_ bytes: [UInt8]) -> [UInt32] {
        var words: [UInt32] = []
        var index = 0
        while index < bytes.count {
            let status = bytes[index]
            let length = messageLength(status)
            guard status >= 0x80, length > 0, index + length <= bytes.count else { break }
            let data1 = length > 1 ? UInt32(bytes[index + 1] & 0x7F) : 0
            let data2 = length > 2 ? UInt32(bytes[index + 2] & 0x7F) : 0
            let type: UInt32 = status >= 0xF0 ? 0x1 : 0x2
            words.append(type << 28 | UInt32(status) << 16 | data1 << 8 | data2)
            index += length
        }
        return words
    }
}
