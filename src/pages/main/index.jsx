import { useEffect, useMemo, useRef, useState } from 'react';
import ModWheel from '../../components/ModWheel.jsx';
import NordButton from '../../components/NordButton.jsx';
import PitchBender from '../../components/PitchBender.jsx';
import SourceButton from '../../components/SourceButton.jsx';
import { bendFromPosition, controlChange, pitchBend } from '../../helpers/midi/messages.js';
import {
    CC_EFFECT2_AMOUNT,
    CC_EFFECT2_ON,
    CC_EFFECT2_SOURCE,
    CC_EFFECT2_TYPE,
    CC_MOD_WHEEL,
    CC_SUSTAIN,
    EFFECT2_SOURCES,
    EFFECT2_TYPE_VIBE,
    nearestSource,
} from '../../helpers/midi/nordCC.js';
import { createThrottledSender } from '../../helpers/midi/throttle.js';
import { useMidi } from '../../helpers/midi/useMidi.js';
import MidiLed from '../../components/MidiLed.jsx';
import ConfigDialog from './ConfigDialog.jsx';


// At most one pitch bend message every 5 ms (200 per second): smooth to the
// ear and far from saturating USB MIDI.
const BEND_INTERVAL_MS = 5;
const WHEEL_INTERVAL_MS = 10;


const MainPage = () => {
    const midi = useMidi();
    const [configOpen, setConfigOpen] = useState(false);
    const [sustain, setSustain] = useState(false);
    const [vibeSource, setVibeSource] = useState(null);
    const [wheel, setWheel] = useState(0);
    const sendRef = useRef(midi.send);
    const channelRef = useRef(midi.performanceChannel);
    const globalChannelRef = useRef(midi.globalChannel);
    const isNord6 = midi.settings.model === 'nord6';
    const isNord6Ref = useRef(isNord6);

    useEffect(() => {
        sendRef.current = midi.send;
        channelRef.current = midi.performanceChannel;
        globalChannelRef.current = midi.globalChannel;
        isNord6Ref.current = isNord6;
    }, [midi.send, midi.performanceChannel, midi.globalChannel, isNord6]);

    // On start, if there is no output (neither chosen nor a compatible keyboard
    // connected), the configuration opens by itself.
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

    // Wheel. Electro 6: Effect 2 Amount (the Vibe). Electro 7: CC1, the Synth
    // vibrato. Both on the global channel: in LO mode the external channel only
    // reads CC64 and CC11.
    const wheelSender = useMemo(() => createThrottledSender((value) => {
        const cc = isNord6Ref.current ? CC_EFFECT2_AMOUNT : CC_MOD_WHEEL;
        sendRef.current(controlChange(globalChannelRef.current, cc, value));
    }, WHEEL_INTERVAL_MS), []);

    useEffect(() => () => {
        bendSender.cancel();
        wheelSender.cancel();
    }, [bendSender, wheelSender]);

    const moveWheel = (value) => {
        setWheel(value);
        wheelSender.push(value);
    };

    // Choosing a section turns Effect 2 on in Vibe mode for that section.
    const chooseVibeSource = (value) => {
        setVibeSource(value);
        const ch = midi.globalChannel;
        midi.send(controlChange(ch, CC_EFFECT2_ON, 127));
        midi.send(controlChange(ch, CC_EFFECT2_TYPE, EFFECT2_TYPE_VIBE));
        midi.send(controlChange(ch, CC_EFFECT2_SOURCE, value));
    };

    // What is played on the keyboard shows up in the app. Electro 6: the
    // source lights and the Effect 2 knob. Electro 7: the physical wheel (CC1).
    const { subscribeControlChanges } = midi;
    useEffect(() => subscribeControlChanges((channel, cc, value) => {
        if (channel !== globalChannelRef.current) return;
        if (!isNord6Ref.current) {
            if (cc === CC_MOD_WHEEL) {
                setWheel(value);
                wheelSender.reset();
            }
            return;
        }
        if (cc === CC_EFFECT2_SOURCE) setVibeSource(nearestSource(value));
        else if (cc === CC_EFFECT2_ON && value === 0) setVibeSource(null);
        else if (cc === CC_EFFECT2_TYPE && value !== EFFECT2_TYPE_VIBE) setVibeSource(null);
        else if (cc === CC_EFFECT2_AMOUNT) {
            setWheel(value);
            wheelSender.reset();
        }
    }), [subscribeControlChanges, wheelSender]);

    // After changing output or channel, the next value goes out even if equal.
    useEffect(() => {
        bendSender.reset();
    }, [bendSender, midi.output?.id, midi.performanceChannel]);

    // Sustain on: CC64 = 127. When turning it off, changing channel or output,
    // or closing the page, CC64 = 0 where it was, so nothing stays held.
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
                    Config
                </button>
            </header>
            <section className='controls'>
                <div className='controls-left'>
                    <div className='control-pitch'>
                        <PitchBender onChange={p => bendSender.push(bendFromPosition(p))} />
                    </div>
                </div>
                <div className='controls-right'>
                    <ModWheel label='Vibrato wheel' value={wheel} onChange={moveWheel} />
                    {isNord6 && (
                        <SourceButton
                            label='Vibe'
                            options={EFFECT2_SOURCES}
                            value={vibeSource}
                            onChange={chooseVibeSource}
                        />
                    )}
                </div>
            </section>
            {midi.settings.showSustain && (
                <footer className='bottom-bar'>
                    <NordButton label='Sustain' mode='momentary' on={sustain} onChange={setSustain} />
                </footer>
            )}
            <ConfigDialog open={configOpen} onClose={() => setConfigOpen(false)} midi={midi} />
        </main>
    );
};


export default MainPage;
