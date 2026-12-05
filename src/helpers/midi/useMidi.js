import { useCallback, useEffect, useRef, useState } from 'react';
import { createForwarder } from './forwarder.js';
import { createWebMidiTransport } from './webMidi.js';


const STORAGE_KEY = 'nordmod.settings';
const DEFAULTS = {
    model: 'nord6',
    inputName: null,
    outputName: null,
    globalChannel: 1,
    extChannel: 16,
    // Preferencia de la pantalla, no de MIDI: se guarda junto con el resto.
    showSustain: false,
};


const loadSettings = () => {
    try {
        return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    } catch {
        return { ...DEFAULTS };
    }
};


// Modelo según el nombre del puerto, si se reconoce ("Nord Electro 6 MIDI
// Output" → nord6). Si no, null y queda el que se eligió a mano.
const detectModel = (name) => {
    const match = /electro\s*([67])/i.exec(name ?? '');
    return match ? `nord${match[1]}` : null;
};


// Entrada y salida se guardan por nombre (los ids cambian al reconectar).
// null = nunca se eligió: se usa el primer puerto cuyo nombre tenga "nord" y
// "electro". '' = se eligió "None" a mano, y se respeta.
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
        createWebMidiTransport()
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

    // Cuando se usa el puerto por defecto, se guarda como elegido, y el modelo se
    // ajusta al nombre de la entrada si se reconoce.
    const defaultInputName = settings.inputName === null ? input?.name ?? null : null;
    const defaultOutputName = settings.outputName === null ? output?.name ?? null : null;
    useEffect(() => {
        if (!defaultInputName && !defaultOutputName) return;
        setSettings((s) => {
            const next = { ...s };
            if (defaultOutputName) next.outputName = defaultOutputName;
            if (defaultInputName) {
                next.inputName = defaultInputName;
                next.model = detectModel(defaultInputName) ?? s.model;
            }
            return next;
        });
    }, [defaultInputName, defaultOutputName]);
    const { model, globalChannel, extChannel } = settings;
    const forwarding = model === 'nord6' && globalChannel !== extChannel;
    // Canal del bend y el sustain. Nord 6: el External KBD, junto con las notas
    // reenviadas (es lo que leen las secciones en LO). Nord 7: el canal global.
    const performanceChannel = model === 'nord6' ? extChannel : globalChannel;

    // Las dependencias son los ids y no los objetos: la lista de puertos se arma
    // de nuevo en cada cambio de estado (por ejemplo, al abrir la entrada), y eso
    // no tiene que cortar el reenvío ni apagar notas.
    const outputId = output?.id ?? null;
    const inputId = input?.id ?? null;

    const send = useCallback((bytes) => {
        if (!outputId || !transportRef.current) return;
        transportRef.current.send(outputId, bytes);
    }, [outputId]);

    // Avisa de cada nota (para la luz verde) y de cada CC (para que los
    // controles sigan lo que se toca en el panel del Nord) que llegan por la
    // entrada elegida, sin pasar por el estado de React.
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
