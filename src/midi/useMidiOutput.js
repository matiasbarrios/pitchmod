import { useCallback, useEffect, useRef, useState } from 'react';
import { createWebMidiTransport } from './webMidi.js';


const STORAGE_KEY = 'nordmod.midi';
const DEFAULT_CHANNEL = 16;


const loadSettings = () => {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
};


const saveSettings = (settings) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
};


// Elige la salida guardada (por nombre, porque los ids cambian al reconectar).
// Si no está, prefiere un Nord; si hay una sola salida, usa esa. Si no, ninguna:
// nunca se manda a todas, para no doblar también la Grandmother u otro equipo.
const pickOutput = (outputs, savedName) => {
    const saved = outputs.find(o => o.name === savedName);
    if (saved) return saved;
    const nord = outputs.find(o => /nord/i.test(o.name));
    if (nord) return nord;
    if (outputs.length === 1) return outputs[0];
    return null;
};


export const useMidiOutput = () => {
    const [status, setStatus] = useState('pending');
    const [error, setError] = useState(null);
    const [outputs, setOutputs] = useState([]);
    const [outputName, setOutputName] = useState(() => loadSettings().outputName ?? null);
    const [channel, setChannel] = useState(() => loadSettings().channel ?? DEFAULT_CHANNEL);
    const transportRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let unsubscribe = () => {};
        createWebMidiTransport()
            .then((transport) => {
                if (cancelled) return;
                transportRef.current = transport;
                const refresh = () => setOutputs(transport.listOutputs());
                refresh();
                unsubscribe = transport.onChange(refresh);
                setStatus('ready');
            })
            .catch((e) => {
                if (cancelled) return;
                setStatus(e.code === 'unsupported' ? 'unsupported' : 'denied');
                setError(e.message);
            });
        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        saveSettings({ outputName, channel });
    }, [outputName, channel]);

    const output = outputName === '' ? null : pickOutput(outputs, outputName);

    const send = useCallback((bytes) => {
        if (!output || !transportRef.current) return;
        transportRef.current.send(output.id, bytes);
    }, [output]);

    return {
        status,
        error,
        outputs,
        output,
        // '' = "Ninguno" elegido a mano.
        selectOutput: name => setOutputName(name),
        channel,
        setChannel,
        send,
    };
};
