// MIDI transport over Web MIDI (Chrome on the Mac and the Android WebView). A
// native transport, if ever needed, should keep the same shape.

const connected = ports => [...ports.values()]
    .filter(p => p.state === 'connected')
    .map(p => ({ id: p.id, name: p.name }));


export const createWebMidiTransport = async () => {
    if (!navigator.requestMIDIAccess) {
        const error = new Error('This browser has no Web MIDI. Use Chrome.');
        error.code = 'unsupported';
        throw error;
    }
    const access = await navigator.requestMIDIAccess({ sysex: false });

    return {
        listOutputs: () => connected(access.outputs),
        listInputs: () => connected(access.inputs),
        onChange: (callback) => {
            access.addEventListener('statechange', callback);
            return () => access.removeEventListener('statechange', callback);
        },
        send: (outputId, bytes) => {
            access.outputs.get(outputId)?.send(bytes);
        },
        listen: (inputId, callback) => {
            const input = access.inputs.get(inputId);
            if (!input) return () => {};
            const handler = e => callback(e.data);
            // With addEventListener the port doesn't open by itself, as with onmidimessage.
            input.open();
            input.addEventListener('midimessage', handler);
            return () => input.removeEventListener('midimessage', handler);
        },
    };
};
