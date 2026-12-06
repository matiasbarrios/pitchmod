// MIDI transport over CoreMIDI, for iOS (WKWebView has no Web MIDI). Same
// shape as webMidi.js; the native side is plugins/capacitor-core-midi.
import { registerPlugin } from '@capacitor/core';


const CoreMidi = registerPlugin('CoreMidi');


export const createNativeMidiTransport = async () => {
    let ports = await CoreMidi.listPorts();
    const changeCallbacks = new Set();
    // inputId → callbacks. The native side listens to an input while it has any.
    const messageCallbacks = new Map();

    await CoreMidi.addListener('change', async () => {
        ports = await CoreMidi.listPorts();
        changeCallbacks.forEach(cb => cb());
    });
    await CoreMidi.addListener('message', ({ inputId, data }) => {
        const bytes = Uint8Array.from(data);
        messageCallbacks.get(inputId)?.forEach(cb => cb(bytes));
    });

    return {
        listOutputs: () => ports.outputs,
        listInputs: () => ports.inputs,
        onChange: (callback) => {
            changeCallbacks.add(callback);
            return () => changeCallbacks.delete(callback);
        },
        send: (outputId, bytes) => {
            CoreMidi.send({ outputId, data: [...bytes] });
        },
        listen: (inputId, callback) => {
            let callbacks = messageCallbacks.get(inputId);
            if (!callbacks) {
                callbacks = new Set();
                messageCallbacks.set(inputId, callbacks);
                CoreMidi.listen({ inputId });
            }
            callbacks.add(callback);
            return () => {
                callbacks.delete(callback);
                if (callbacks.size === 0 && messageCallbacks.get(inputId) === callbacks) {
                    messageCallbacks.delete(inputId);
                    CoreMidi.unlisten({ inputId });
                }
            };
        },
    };
};
