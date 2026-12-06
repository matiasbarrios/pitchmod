import { useEffect, useRef } from 'react';
import { controlChange } from '../../helpers/midi/messages.js';
import { CC_EXT_KBD_MODE, EXT_KBD_TO_LO } from '../../helpers/midi/nordCC.js';
import { detectModel } from '../../helpers/midi/useMidi.js';
import MidiLed from '../../components/MidiLed.jsx';
import '../../styles/ConfigDialog.css';


const CHANNELS = Array.from({ length: 16 }, (_, i) => i + 1);
const MODEL_NAMES = { nord6: 'Nord Electro 6', nord7: 'Nord Electro 7' };

const statusText = {
    pending: 'Waiting for MIDI access…',
    unsupported: 'This browser has no Web MIDI. Open it in Chrome.',
    denied: 'MIDI access was not allowed.',
};


const PortSelect = ({ label, ports, value, onChange, children }) => {
    // Si el puerto guardado no está conectado, se muestra igual para que se vea
    // qué se había elegido.
    const missing = value && !ports.some(p => p.name === value);
    return (
        <label className='config-row'>
            <span>{label}</span>
            <span className='config-control'>
                {children}
                <select value={value ?? ''} onChange={e => onChange(e.target.value)}>
                    <option value=''>None</option>
                    {ports.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                    {missing && <option value={value}>{value} (not connected)</option>}
                </select>
            </span>
        </label>
    );
};


const ChannelSelect = ({ label, value, onChange }) => (
    <label className='config-row'>
        <span>{label}</span>
        <select value={value} onChange={e => onChange(Number(e.target.value))}>
            {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
    </label>
);


const ConfigDialog = ({ open, onClose, midi }) => {
    const ref = useRef(null);
    const { settings, update } = midi;

    useEffect(() => {
        const dialog = ref.current;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    // '' = "None" elegido a mano: no se vuelve a elegir el Nord por defecto.
    const chooseInput = (name) => {
        const model = detectModel(name);
        update(model ? { inputName: name, model } : { inputName: name });
    };

    // Lo mismo que SHIFT + KBD SPLIT en el panel, por el canal global.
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
                    <label className='config-row'>
                        <span>Keyboard</span>
                        <select value={settings.model} onChange={e => update({ model: e.target.value })}>
                            {Object.entries(MODEL_NAMES).map(([key, name]) => (
                                <option key={key} value={key}>{name}</option>
                            ))}
                        </select>
                    </label>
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

                {/* La app no es oficial: el nombre del fabricante solo aparece para decir
                    con qué es compatible. */}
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
