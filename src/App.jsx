import { useEffect, useMemo, useRef, useState } from 'react';
import PitchBender from './controls/PitchBender.jsx';
import { bendFromPosition, pitchBend, PITCH_BEND_CENTER } from './midi/messages.js';
import { createThrottledSender } from './midi/throttle.js';
import { useMidiOutput } from './midi/useMidiOutput.js';
import SettingsBar from './SettingsBar.jsx';


// Como mucho un mensaje de pitch bend cada 5 ms (200 por segundo): fluido para
// el oído y lejos de saturar el MIDI USB.
const BEND_INTERVAL_MS = 5;


const App = () => {
    const midi = useMidiOutput();
    const [bend, setBend] = useState(PITCH_BEND_CENTER);
    const sendRef = useRef(midi.send);
    const channelRef = useRef(midi.channel);

    useEffect(() => {
        sendRef.current = midi.send;
        channelRef.current = midi.channel;
    }, [midi.send, midi.channel]);

    const bendSender = useMemo(() => createThrottledSender((value) => {
        sendRef.current(pitchBend(channelRef.current, value));
        setBend(value);
    }, BEND_INTERVAL_MS), []);

    useEffect(() => () => bendSender.cancel(), [bendSender]);

    // Al cambiar de salida o de canal, el próximo valor sale aunque sea igual.
    useEffect(() => {
        bendSender.reset();
    }, [bendSender, midi.output?.id, midi.channel]);

    return (
        <main className='app'>
            <SettingsBar midi={midi} bend={bend} />
            <section className='controls'>
                <div className='control-pitch'>
                    <PitchBender onChange={p => bendSender.push(bendFromPosition(p))} />
                </div>
            </section>
        </main>
    );
};


export default App;
