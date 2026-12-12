import { useEffect, useRef, useState } from 'react';
import { controlChange } from '../../helpers/midi/messages.js';
import { CC_EXT_KBD_MODE, EXT_KBD_TO_LO } from '../../helpers/midi/nordCC.js';
import { detectModel } from '../../helpers/midi/useMidi.js';
import Dropdown from '../../components/Dropdown.jsx';
import MidiLed from '../../components/MidiLed.jsx';
import '../../styles/ConfigDialog.css';


const CHANNEL_OPTIONS = Array.from({ length: 16 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
// 'nord7' is the 73 and HP (the value saved before the 61 had its own).
const MODEL_NAMES = {
    nord5: 'Nord Electro 5 (beta)',
    nord6: 'Nord Electro 6',
    'nord7-61': 'Nord Electro 7 61',
    nord7: 'Nord Electro 7 73 / HP',
};
const MODEL_OPTIONS = Object.entries(MODEL_NAMES).map(([value, label]) => ({ value, label }));

const statusText = {
    pending: 'Waiting for MIDI access…',
    unsupported: 'This browser has no Web MIDI. Open it in Chrome.',
    denied: 'MIDI access was not allowed.',
};


const PortSelect = ({ label, ports, value, onChange, children }) => {
    // If the saved port isn't connected, it is still shown so you can see what
    // was chosen.
    const missing = value && !ports.some(p => p.name === value);
    const options = [
        { value: '', label: 'None' },
        ...ports.map(p => ({ value: p.name, label: p.name })),
        ...(missing ? [{ value, label: `${value} (not connected)` }] : []),
    ];
    return (
        <div className='config-row'>
            <span>{label}</span>
            <span className='config-control'>
                {children}
                <Dropdown label={label} value={value ?? ''} options={options} onChange={onChange} />
            </span>
        </div>
    );
};


const ChannelSelect = ({ label, value, onChange }) => (
    <div className='config-row'>
        <span>{label}</span>
        <Dropdown label={label} value={value} options={CHANNEL_OPTIONS} onChange={onChange} />
    </div>
);


const ConfigDialog = ({ open, onClose, midi }) => {
    const ref = useRef(null);
    const { settings, update } = midi;

    useEffect(() => {
        const dialog = ref.current;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    // '' = "None" chosen by hand: the keyboard isn't picked by default again.
    const chooseInput = (name) => {
        const model = detectModel(name, settings.model);
        update(model ? { inputName: name, model } : { inputName: name });
    };

    // A thin bar that stays visible, like the dropdowns': the system one on
    // Android and iOS only shows while scrolling. null = everything fits.
    const bodyRef = useRef(null);
    const [thumb, setThumb] = useState(null);
    const measureThumb = () => {
        const form = bodyRef.current;
        if (!form) return;
        const { scrollTop, scrollHeight, clientHeight } = form;
        const next = scrollHeight <= clientHeight + 1 ? null : {
            top: (scrollTop / scrollHeight) * 100,
            height: (clientHeight / scrollHeight) * 100,
        };
        setThumb(prev => (prev?.top === next?.top && prev?.height === next?.height ? prev : next));
    };

    // Measured again when it opens, when the window changes size, and when the
    // content changes (a model with instructions is longer).
    useEffect(() => {
        const form = bodyRef.current;
        if (!open || !form) return undefined;
        measureThumb();
        const observer = new ResizeObserver(measureThumb);
        observer.observe(form);
        Array.from(form.children).forEach(child => observer.observe(child));
        return () => observer.disconnect();
    }, [open, settings.model, midi.status]);

    // Same as SHIFT + KBD SPLIT on the panel, on the global channel.
    const setExtKbdToLo = () => {
        midi.send(controlChange(midi.globalChannel, CC_EXT_KBD_MODE, EXT_KBD_TO_LO));
    };

    return (
        <dialog ref={ref} className='config-dialog' onClose={onClose}>
            <form method='dialog'>
                {/* Only the body scrolls: Done stays at the foot, always in view. */}
                <div className='config-scroll'>
                    <div ref={bodyRef} className='config-body' onScroll={measureThumb}>
                        <h1>Configuration</h1>

                        <section>
                            <h2>Keyboard MIDI device</h2>
                            {midi.status === 'ready' ? (
                                <>
                                    <PortSelect
                                        label='Its output'
                                        ports={midi.inputs}
                                        value={settings.inputName}
                                        onChange={chooseInput}
                                    >
                                        <MidiLed subscribe={midi.subscribeNotes} />
                                    </PortSelect>
                                    <PortSelect
                                        label='Its input'
                                        ports={midi.outputs}
                                        value={settings.outputName}
                                        onChange={name => update({ outputName: name })}
                                    >
                                        <span className='midi-led-spacer' />
                                    </PortSelect>
                                </>
                            ) : (
                                <p className='config-note'>{statusText[midi.status]}</p>
                            )}
                        </section>

                        <section>
                            <h2>Match the keyboard&apos;s MIDI channels set in System settings</h2>
                            <ChannelSelect
                                label='Global'
                                value={settings.globalChannel}
                                onChange={c => update({ globalChannel: c })}
                            />
                            {(settings.model === 'nord6' || settings.model === 'nord5') && (
                                <ChannelSelect
                                    label={settings.model === 'nord5' ? 'Upper Split' : 'Ext Kb'}
                                    value={settings.extChannel}
                                    onChange={c => update({ extChannel: c })}
                                />
                            )}
                        </section>

                        <section>
                            <h2>Model</h2>
                            <div className='config-row'>
                                <span>Keyboard</span>
                                <Dropdown
                                    label='Keyboard'
                                    value={settings.model}
                                    options={MODEL_OPTIONS}
                                    onChange={model => update({ model })}
                                />
                            </div>

                        </section>

                        {settings.model === 'nord6' && (
                            <section>
                                <h2>Instructions</h2>
                                <ul className='config-instructions'>
                                    <li>
                                        <div className='config-step'>
                                            <span>
                                        Activate <b>EXTERNAL KBD TO LO</b> by
                                        pressing <b>SHIFT + KBD SPLIT</b>. The red LED below it should
                                        light up.
                                            </span>
                                            <button
                                                type='button'
                                                className='config-step-action'
                                                disabled={!midi.output}
                                                onClick={setExtKbdToLo}
                                            >
                                        Set it now
                                            </button>
                                        </div>
                                    </li>
                                    <li>
                                Select which section (Organ, Piano, Synth) to apply to by
                                pressing <b>SHIFT + ZONE SELECT</b> of the desired section(s) until <b>LO</b> is on with a red LED.
                                    </li>
                                </ul>
                            </section>
                        )}

                        {settings.model === 'nord7-61' && (
                            <section>
                                <h2>Instructions</h2>
                                <ul className='config-instructions'>
                                    <li>
                                The Electro 7 61 has no vibrato wheel. Like on the 73, turn
                                on <b>Synth Vib Wheel</b> and the app&apos;s wheel controls the Synth
                                vibrato. It turns on the Synth section&apos;s <b>VIBRATO</b>, and the
                                wheel sets its <b>Amount</b> in the current program (the one you see
                                holding <b>VIBRATO</b> down).
                                    </li>
                                    <li>
                                In <b>System › MIDI</b>, set <b>Control Change</b> to Receive or Send
                                &amp; Receive, and <b>Type</b> to <b>CC + NRPN</b> (the defaults).
                                    </li>
                                    <li>
                                Storing the program keeps the last Amount set with the wheel.
                                    </li>
                                </ul>
                            </section>
                        )}

                        {settings.model === 'nord5' && (
                            <section>
                                <h2>Instructions</h2>
                                <ul className='config-instructions'>
                                    <li>
                                        Electro 5 support is new: it follows the Electro 5&apos;s
                                        MIDI specification, but it hasn&apos;t been tried on one yet.
                                        If something doesn&apos;t respond, please let us know.
                                    </li>
                                    <li>
                                        The Electro 5 only bends <b>Part Upper</b>, and only what reaches
                                        it on its <b>Upper Split</b> channel. The app sends the notes you
                                        play there, with the bend.
                                    </li>
                                    <li>
                                        In the keyboard&apos;s <b>MIDI</b> menu, set <b>Channel Upper
                                        Split</b> to a channel other than <b>Channel Global</b>, and set
                                        both above to match. Set <b>Control Change Mode</b> to Receive or
                                        Send/Receive.
                                    </li>
                                    <li>
                                        Turn on <b>KB SPLIT</b> and, holding it, turn the <b>VALUE</b> dial
                                        to the split point <b>MIDI Upper Rcv</b>. The keyboard then plays
                                        Part Lower and the app plays Part Upper.
                                    </li>
                                    <li>
                                        Put the sound you want to bend on <b>Part Upper</b>. Turn
                                        Part Lower off, or keep it as an unbent layer.
                                    </li>
                                    <li>
                                        The <b>Vibe</b> button turns on <b>Effect 2</b> in Vibe mode on
                                        the <b>LO</b> or <b>UP</b> part, and the wheel sets its{' '}
                                        <b>Rate</b>, the speed of the Vibe.
                                    </li>
                                </ul>
                            </section>
                        )}

                        <section>
                            <h2>Controls</h2>
                            <label className='config-row'>
                                <span>Show Sustain button</span>
                                <input
                                    type='checkbox'
                                    checked={settings.showSustain}
                                    onChange={e => update({ showSustain: e.target.checked })}
                                />
                            </label>
                        </section>

                        {/* The app isn't official: the maker's name only appears to say what it is
                    compatible with. */}
                        <p className='config-disclaimer'>
                    Independent app, not affiliated with, endorsed or sponsored by Clavia DMI AB.
                    Nord and Nord Electro are trademarks of their respective owners.
                        </p>
                    </div>
                    {thumb && (
                        <div className='config-scrollbar' aria-hidden='true'>
                            <div
                                className='config-scrollbar-thumb'
                                style={{ top: `${thumb.top}%`, height: `${thumb.height}%` }}
                            />
                        </div>
                    )}
                </div>

                <div className='config-actions'>
                    <button type='submit'>Done</button>
                </div>
            </form>
        </dialog>
    );
};


export default ConfigDialog;
