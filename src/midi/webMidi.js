// Transporte MIDI con Web MIDI (Chrome en la Mac, para desarrollar). El de
// Capacitor, para el celular, va a respetar la misma forma.

export const createWebMidiTransport = async () => {
    if (!navigator.requestMIDIAccess) {
        const error = new Error('Este navegador no tiene Web MIDI. Usá Chrome.');
        error.code = 'unsupported';
        throw error;
    }
    const access = await navigator.requestMIDIAccess({ sysex: false });

    return {
        listOutputs: () => [...access.outputs.values()]
            .filter(o => o.state === 'connected')
            .map(o => ({ id: o.id, name: o.name })),
        onChange: (callback) => {
            access.addEventListener('statechange', callback);
            return () => access.removeEventListener('statechange', callback);
        },
        send: (outputId, bytes) => {
            access.outputs.get(outputId)?.send(bytes);
        },
    };
};
