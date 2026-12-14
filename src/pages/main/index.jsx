import { useEffect, useMemo, useRef, useState } from 'react';
import ModWheel from '../../components/ModWheel.jsx';
import NordButton from '../../components/NordButton.jsx';
import PitchBender from '../../components/PitchBender.jsx';
import SourceButton from '../../components/SourceButton.jsx';
import { bendFromPosition, controlChange, nrpn, pitchBend } from '../../helpers/midi/messages.js';
import {
    CC_EFFECT2_AMOUNT,
    CC_EFFECT2_ON,
    CC_EFFECT2_SOURCE,
    CC_EFFECT2_TYPE,
    CC_MOD_WHEEL,
    CC_SUSTAIN,
    CC_SYNTH_VIB_ENABLE,
    E5_CC_EFFECT2_ON,
    E5_CC_EFFECT2_PART,
    E5_CC_EFFECT2_RATE,
    E5_CC_EFFECT2_TYPE,
    E5_EFFECT2_PARTS,
    E5_EFFECT2_TYPE_VIBE,
    EFFECT2_SOURCES,
    EFFECT2_TYPE_VIBE,
    NRPN_SYNTH_VIB_AMOUNT,
    isE5Vibe,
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
    const [synthVib, setSynthVib] = useState(false);
    const isNord6 = midi.settings.model === 'nord6';
    const isNord761 = midi.settings.model === 'nord7-61';
    const isNord5 = midi.settings.model === 'nord5';
    const isNord6Ref = useRef(isNord6);
    const isNord761Ref = useRef(isNord761);
    const isNord5Ref = useRef(isNord5);

    useEffect(() => {
        sendRef.current = midi.send;
        channelRef.current = midi.performanceChannel;
        globalChannelRef.current = midi.globalChannel;
        isNord6Ref.current = isNord6;
        isNord761Ref.current = isNord761;
        isNord5Ref.current = isNord5;
    }, [midi.send, midi.performanceChannel, midi.globalChannel, isNord6, isNord761, isNord5]);

    const bendSender = useMemo(() => createThrottledSender((value) => {
        sendRef.current(pitchBend(channelRef.current, value));
    }, BEND_INTERVAL_MS), []);

    // Wheel. Electro 6: Effect 2 Amount (the Vibe). Electro 7 73 / HP: CC1, the
    // Synth vibrato. Electro 7 61: the Synth vibrato Amount, by NRPN (it
    // doesn't respond to CC1). Electro 5: Effect 2 Rate, the speed of its Vibe.
    // All on the global channel: in LO mode the external channel only reads
    // CC64 and CC11.
    const wheelSender = useMemo(() => createThrottledSender((value) => {
        const ch = globalChannelRef.current;
        if (isNord761Ref.current) {
            nrpn(ch, NRPN_SYNTH_VIB_AMOUNT, value).forEach(m => sendRef.current(m));
            return;
        }
        let cc = CC_MOD_WHEEL;
        if (isNord6Ref.current) cc = CC_EFFECT2_AMOUNT;
        else if (isNord5Ref.current) cc = E5_CC_EFFECT2_RATE;
        sendRef.current(controlChange(ch, cc, value));
    }, WHEEL_INTERVAL_MS), []);

    useEffect(() => () => {
        bendSender.cancel();
        wheelSender.cancel();
    }, [bendSender, wheelSender]);

    const moveWheel = (value) => {
        setWheel(value);
        wheelSender.push(value);
    };

    // Electro 7 61: turns the Synth vibrato on or off, like the Synth section's
    // VIBRATO button.
    const toggleSynthVib = (on) => {
        setSynthVib(on);
        midi.send(controlChange(midi.globalChannel, CC_SYNTH_VIB_ENABLE, on ? 127 : 0));
    };

    // Choosing a section (Electro 6) or a part (Electro 5) turns Effect 2 on in
    // Vibe mode for it.
    const chooseVibeSource = (value) => {
        setVibeSource(value);
        const ch = midi.globalChannel;
        if (isNord5) {
            midi.send(controlChange(ch, E5_CC_EFFECT2_ON, 127));
            midi.send(controlChange(ch, E5_CC_EFFECT2_TYPE, E5_EFFECT2_TYPE_VIBE));
            midi.send(controlChange(ch, E5_CC_EFFECT2_PART, value));
            return;
        }
        midi.send(controlChange(ch, CC_EFFECT2_ON, 127));
        midi.send(controlChange(ch, CC_EFFECT2_TYPE, EFFECT2_TYPE_VIBE));
        midi.send(controlChange(ch, CC_EFFECT2_SOURCE, value));
    };

    // What is played on the keyboard shows up in the app. Electro 6: the
    // source lights and the Effect 2 knob. Electro 5: the part lights and the
    // Effect 2 Rate knob. Electro 7: the physical wheel (CC1).
    const { subscribeControlChanges } = midi;
    useEffect(() => subscribeControlChanges((channel, cc, value) => {
        if (channel !== globalChannelRef.current) return;
        if (isNord5Ref.current) {
            if (cc === E5_CC_EFFECT2_PART) setVibeSource(value >= 64 ? 127 : 0);
            else if (cc === E5_CC_EFFECT2_ON && value === 0) setVibeSource(null);
            else if (cc === E5_CC_EFFECT2_TYPE && !isE5Vibe(value)) setVibeSource(null);
            else if (cc === E5_CC_EFFECT2_RATE) {
                setWheel(value);
                wheelSender.reset();
            }
            return;
        }
        if (isNord761Ref.current) {
            if (cc === CC_SYNTH_VIB_ENABLE) setSynthVib(value >= 64);
            return;
        }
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

    // Each model has its own Vibe options: a light from the previous one would lie.
    useEffect(() => {
        setVibeSource(null);
    }, [midi.settings.model]);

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
                    {(isNord6 || isNord5) && (
                        <div className='control-vibe'>
                            <SourceButton
                                label='Vibe'
                                options={isNord5 ? E5_EFFECT2_PARTS : EFFECT2_SOURCES}
                                value={vibeSource}
                                onChange={chooseVibeSource}
                            />
                        </div>
                    )}
                    {/* Named like the 73's button: with it on, the wheel moves the vibrato. */}
                    {isNord761 && (
                        <div className='control-vibe'>
                            <NordButton
                                label='Synth Vib Wheel'
                                group='Synth Vib'
                                ledLabel='Wheel'
                                on={synthVib}
                                onChange={toggleSynthVib}
                            />
                        </div>
                    )}
                    {/* Placed by app.css: left of the vibe button when stacked,
                        in the bottom-left corner when side by side. */}
                    {midi.settings.showSustain && (
                        <div className='control-sustain'>
                            <NordButton label='Sustain' mode='momentary' on={sustain} onChange={setSustain} />
                        </div>
                    )}
                </div>
            </section>
            <ConfigDialog open={configOpen} onClose={() => setConfigOpen(false)} midi={midi} />
        </main>
    );
};


export default MainPage;
