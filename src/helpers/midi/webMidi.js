// Transporte MIDI con Web MIDI (Chrome en la Mac, para desarrollar). El de
// Capacitor, para el celular, va a respetar la misma forma.

const connected = ports => [...ports.values()]
    .filter(p => p.state === 'connected')
    .map(p => ({ id: p.id, name: p.name }));


export const createWebMidiTransport = async () => {
    if (!navigator.requestMIDIAccess) {
        const error = new Error('Este navegador no tiene Web MIDI. Usá Chrome.');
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
            // Con addEventListener el puerto no se abre solo, como con onmidimessage.
            input.open();
            input.addEventListener('midimessage', handler);
            return () => input.removeEventListener('midimessage', handler);
        },
    };
};
