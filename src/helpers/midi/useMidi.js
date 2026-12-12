import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { createForwarder } from './forwarder.js';
import { createNativeMidiTransport } from './nativeMidi.js';
import { createWebMidiTransport } from './webMidi.js';


const STORAGE_KEY = 'pitchmod.settings';
const DEFAULTS = {
    model: 'nord6',
    inputName: null,
    outputName: null,
    globalChannel: 1,
    extChannel: 16,
    // A screen preference, not a MIDI one: stored with the rest.
    showSustain: false,
};


// iOS has no Web MIDI in its WebView: there it goes through CoreMIDI.
const createTransport = Capacitor.getPlatform() === 'ios'
    ? createNativeMidiTransport
    : createWebMidiTransport;


const loadSettings = () => {
    try {
        return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    } catch {
        return { ...DEFAULTS };
    }
};


// Model from the port name, if recognized ("Nord Electro 6 MIDI Output" →
// nord6; also 5 and 7). Otherwise null, and the one chosen by hand stays. The port name
// doesn't tell a 7 61 from a 73/HP: an "Electro 7" is a 73/HP unless the 61
// was already chosen by hand.
const detectModel = (name, current) => {
    const match = /electro\s*([567])/i.exec(name ?? '');
    if (!match) return null;
    if (match[1] === '7' && current === 'nord7-61') return current;
    return `nord${match[1]}`;
};


// Input and output are stored by name (ids change on reconnect).
// null = never chosen: the first port whose name has "nord" and "electro" is
// used. '' = "None" was chosen by hand, and is respected.
const findByName = (ports, name) => ports.find(p => p.name === name) ?? null;

const defaultNordPort = ports => ports.find(p => /nord/i.test(p.name) && /electro/i.test(p.name)) ?? null;

const resolvePort = (ports, savedName) => (savedName === null
    ? defaultNordPort(ports)
    : findByName(ports, savedName));


export const useMidi = () => {
    const [status, setStatus] = useState('pending');
    const [ports, setPorts] = useState({ outputs: [], inputs: [] });
    const [settings, setSettings] = useState(loadSettings);
    const transportRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let unsubscribe = () => {};
        createTransport()
            .then((transport) => {
                if (cancelled) return;
                transportRef.current = transport;
                const refresh = () => setPorts({
                    outputs: transport.listOutputs(),
                    inputs: transport.listInputs(),
                });
                refresh();
                unsubscribe = transport.onChange(refresh);
                setStatus('ready');
            })
            .catch((e) => {
                if (!cancelled) setStatus(e.code === 'unsupported' ? 'unsupported' : 'denied');
            });
        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }, [settings]);

    const update = useCallback(changes => setSettings(s => ({ ...s, ...changes })), []);

    const output = resolvePort(ports.outputs, settings.outputName);
    const input = resolvePort(ports.inputs, settings.inputName);

    // When the default port is used, it is stored as chosen, and the model
    // follows the input's name if recognized.
    const defaultInputName = settings.inputName === null ? input?.name ?? null : null;
    const defaultOutputName = settings.outputName === null ? output?.name ?? null : null;
    useEffect(() => {
        if (!defaultInputName && !defaultOutputName) return;
        setSettings((s) => {
            const next = { ...s };
            if (defaultOutputName) next.outputName = defaultOutputName;
            if (defaultInputName) {
                next.inputName = defaultInputName;
                next.model = detectModel(defaultInputName, s.model) ?? s.model;
            }
            return next;
        });
    }, [defaultInputName, defaultOutputName]);
    const { model, globalChannel, extChannel } = settings;
    // Nord 6: extChannel is its External KBD channel. Nord 5: its Upper Split
    // channel, the only one whose pitch bend it applies (to Part Upper).
    const usesExtChannel = model === 'nord6' || model === 'nord5';
    const forwarding = usesExtChannel && globalChannel !== extChannel;
    // Channel for bend and sustain, along with the forwarded notes: what LO
    // sections (6) or Part Upper (5) read. Nord 7: the global channel.
    const performanceChannel = usesExtChannel ? extChannel : globalChannel;

    // The dependencies are the ids, not the objects: the port list is rebuilt
    // on every state change (for example, when opening the input), and that
    // must not stop forwarding or turn notes off.
    const outputId = output?.id ?? null;
    const inputId = input?.id ?? null;

    const send = useCallback((bytes) => {
        if (!outputId || !transportRef.current) return;
        transportRef.current.send(outputId, bytes);
    }, [outputId]);

    // Reports each note (for the green light) and each CC (so the controls
    // follow what is played on the keyboard's panel) arriving on the chosen
    // input, without going through React state.
    const noteListenersRef = useRef(new Set());
    const ccListenersRef = useRef(new Set());
    const subscribeNotes = useCallback((callback) => {
        noteListenersRef.current.add(callback);
        return () => noteListenersRef.current.delete(callback);
    }, []);
    // callback(channel, controller, value)
    const subscribeControlChanges = useCallback((callback) => {
        ccListenersRef.current.add(callback);
        return () => ccListenersRef.current.delete(callback);
    }, []);

    useEffect(() => {
        if (!inputId || !transportRef.current) return undefined;
        return transportRef.current.listen(inputId, (data) => {
            const type = data[0] & 0xF0;
            if (type === 0x90 || type === 0x80) {
                noteListenersRef.current.forEach(cb => cb(data));
            } else if (type === 0xB0) {
                const channel = (data[0] & 0x0F) + 1;
                ccListenersRef.current.forEach(cb => cb(channel, data[1], data[2]));
            }
        });
    }, [inputId, status]);

    useEffect(() => {
        if (!forwarding || !inputId || !outputId || !transportRef.current) return undefined;
        const forwarder = createForwarder({ fromChannel: globalChannel, toChannel: extChannel, send });
        const stop = transportRef.current.listen(inputId, forwarder.handle);
        return () => {
            stop();
            forwarder.releaseAll();
        };
    }, [forwarding, inputId, outputId, globalChannel, extChannel, send]);

    return {
        status,
        inputs: ports.inputs,
        outputs: ports.outputs,
        output,
        input,
        settings,
        update,
        forwarding,
        performanceChannel,
        globalChannel,
        send,
        subscribeNotes,
        subscribeControlChanges,
    };
};


export { detectModel };
