import { useCallback, useEffect, useRef, useState } from 'react';
import { createForwarder } from './forwarder.js';
import { createWebMidiTransport } from './webMidi.js';


const STORAGE_KEY = 'nordmod.midi';
const DEFAULTS = {
    model: 'nord6',
    deviceName: null,
    globalChannel: 1,
    extChannel: 16,
};


const loadSettings = () => {
    try {
        return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
    } catch {
        return { ...DEFAULTS };
    }
};


// Elige el dispositivo guardado (por nombre, porque los ids cambian al
// reconectar). Si no está, prefiere un Nord; si hay uno solo, usa ese. Si no,
// ninguno: nunca se manda a todos, para no doblar también la Grandmother.
const pickByName = (ports, savedName) => {
    if (savedName === '') return null;
    const saved = ports.find(p => p.name === savedName);
    if (saved) return saved;
    const nord = ports.find(p => /nord/i.test(p.name));
    if (nord) return nord;
    if (ports.length === 1) return ports[0];
    return null;
};


// Por USB, el Nord aparece como una entrada y una salida con el mismo nombre.
// Se elige un dispositivo y se usan las dos.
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

    const output = pickByName(ports.outputs, settings.deviceName);
    const input = output ? ports.inputs.find(p => p.name === output.name) ?? null : null;
    const { model, globalChannel, extChannel } = settings;
    const forwarding = model === 'nord6' && globalChannel !== extChannel;
    // Nord 6: el bend va por el External KBD, junto con las notas reenviadas.
    // Nord 7: va directo por el canal global.
    const bendChannel = model === 'nord6' ? extChannel : globalChannel;

    // Las dependencias son los ids y no los objetos: la lista de puertos se arma
    // de nuevo en cada cambio de estado (por ejemplo, al abrir la entrada), y eso
    // no tiene que cortar el reenvío ni apagar notas.
    const outputId = output?.id ?? null;
    const inputId = input?.id ?? null;

    const send = useCallback((bytes) => {
        if (!outputId || !transportRef.current) return;
        transportRef.current.send(outputId, bytes);
    }, [outputId]);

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
        outputs: ports.outputs,
        output,
        input,
        settings,
        update,
        forwarding,
        bendChannel,
        send,
    };
};
