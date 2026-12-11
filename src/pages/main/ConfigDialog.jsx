import { useEffect, useRef } from 'react';
import { controlChange } from '../../helpers/midi/messages.js';
import { CC_EXT_KBD_MODE, EXT_KBD_TO_LO } from '../../helpers/midi/nordCC.js';
import { detectModel } from '../../helpers/midi/useMidi.js';
import Dropdown from '../../components/Dropdown.jsx';
import MidiLed from '../../components/MidiLed.jsx';
import '../../styles/ConfigDialog.css';


const CHANNEL_OPTIONS = Array.from({ length: 16 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const MODEL_NAMES = { nord6: 'Nord Electro 6', nord7: 'Nord Electro 7' };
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
        const model = detectModel(name);
        update(model ? { inputName: name, model } : { inputName: name });
    };

    // Same as SHIFT + KBD SPLIT on the panel, on the global channel.
    const setExtKbdToLo = () => {
        midi.send(controlChange(midi.globalChannel, CC_EXT_KBD_MODE, EXT_KBD_TO_LO));
    };

    return (
        <dialog ref={ref} className='config-dialog' onClose={onClose}>
            <form method='dialog'>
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
                    {settings.model === 'nord6' && (
                        <ChannelSelect
                            label='Ext Kb'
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

                <div className='config-actions'>
                    <button type='submit'>Done</button>
                </div>
            </form>
        </dialog>
    );
};


export default ConfigDialog;
