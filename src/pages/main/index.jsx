import { useEffect, useMemo, useRef, useState } from 'react';
import NordButton from '../../components/NordButton.jsx';
import PitchBender from '../../components/PitchBender.jsx';
import { bendFromPosition, controlChange, pitchBend } from '../../helpers/midi/messages.js';
import { createThrottledSender } from '../../helpers/midi/throttle.js';
import { useMidi } from '../../helpers/midi/useMidi.js';
import MidiLed from '../../components/MidiLed.jsx';
import ConfigDialog from './ConfigDialog.jsx';


// Como mucho un mensaje de pitch bend cada 5 ms (200 por segundo): fluido para
// el oído y lejos de saturar el MIDI USB.
const BEND_INTERVAL_MS = 5;
const CC_SUSTAIN = 64;


const MainPage = () => {
    const midi = useMidi();
    const [configOpen, setConfigOpen] = useState(false);
    const [sustain, setSustain] = useState(false);
    const sendRef = useRef(midi.send);
    const channelRef = useRef(midi.performanceChannel);

    useEffect(() => {
        sendRef.current = midi.send;
        channelRef.current = midi.performanceChannel;
    }, [midi.send, midi.performanceChannel]);

    // Al arrancar, si no hay salida (ni elegida ni un Nord Electro conectado),
    // se abre la configuración sola.
    const hasOutput = Boolean(midi.output);
    const askedRef = useRef(false);
    useEffect(() => {
        if (askedRef.current || midi.status !== 'ready') return;
        askedRef.current = true;
        if (!hasOutput) setConfigOpen(true);
    }, [midi.status, hasOutput]);

    const bendSender = useMemo(() => createThrottledSender((value) => {
        sendRef.current(pitchBend(channelRef.current, value));
    }, BEND_INTERVAL_MS), []);

    useEffect(() => () => bendSender.cancel(), [bendSender]);

    // Al cambiar de salida o de canal, el próximo valor sale aunque sea igual.
    useEffect(() => {
        bendSender.reset();
    }, [bendSender, midi.output?.id, midi.performanceChannel]);

    // Sustain prendido: CC64 = 127. Al apagarlo, al cambiar de canal o de
    // salida, o al cerrar la página, CC64 = 0 donde estaba, para que no quede
    // sostenido.
    const { send, performanceChannel } = midi;
    useEffect(() => {
        if (!sustain) return undefined;
        send(controlChange(performanceChannel, CC_SUSTAIN, 127));
        const release = () => send(controlChange(performanceChannel, CC_SUSTAIN, 0));
        window.addEventListener('pagehide', release);
        return () => {
            window.removeEventListener('pagehide', release);
            release();
        };
    }, [sustain, send, performanceChannel]);

    return (
        <main className='app'>
            <header className='top-bar'>
                <MidiLed subscribe={midi.subscribeNotes} />
                <button type='button' className='top-bar-config' onClick={() => setConfigOpen(true)}>
                    Configuration
                </button>
            </header>
            <section className='controls'>
                <div className='control-pitch'>
                    <PitchBender onChange={p => bendSender.push(bendFromPosition(p))} />
                </div>
                <NordButton label='Sustain' mode='momentary' on={sustain} onChange={setSustain} />
            </section>
            <ConfigDialog open={configOpen} onClose={() => setConfigOpen(false)} midi={midi} />
        </main>
    );
};


export default MainPage;
