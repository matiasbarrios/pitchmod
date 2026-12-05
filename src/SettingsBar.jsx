const CHANNELS = Array.from({ length: 16 }, (_, i) => i + 1);


const statusText = {
    pending: 'Pidiendo acceso a MIDI…',
    unsupported: 'Este navegador no tiene Web MIDI. Abrilo en Chrome.',
    denied: 'No hay permiso para usar MIDI.',
};


const ChannelSelect = ({ label, value, onChange }) => (
    <label className='settings-field'>
        <span>{label}</span>
        <select value={value} onChange={e => onChange(Number(e.target.value))}>
            {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
    </label>
);


const forwardingNote = (midi) => {
    const { settings } = midi;
    if (settings.model !== 'nord6' || !midi.output) return null;
    if (settings.globalChannel === settings.extChannel) return 'Los dos canales tienen que ser distintos';
    if (!midi.input) return 'Este dispositivo no manda MIDI: no hay reenvío';
    return `Reenviando ${settings.globalChannel} → ${settings.extChannel}`;
};


const SettingsBar = ({ midi, bend }) => {
    if (midi.status !== 'ready') {
        return (
            <header className='settings-bar'>
                <span className='settings-status'>{statusText[midi.status]}</span>
            </header>
        );
    }
    const { settings, update } = midi;
    const note = forwardingNote(midi);
    return (
        <header className='settings-bar'>
            <label className='settings-field'>
                <span>Modelo</span>
                <select value={settings.model} onChange={e => update({ model: e.target.value })}>
                    <option value='nord6'>Nord Electro 6</option>
                    <option value='nord7'>Nord Electro 7</option>
                </select>
            </label>
            <label className='settings-field'>
                <span>Dispositivo</span>
                <select
                    value={midi.output?.name ?? ''}
                    onChange={e => update({ deviceName: e.target.value })}
                >
                    <option value=''>
                        {midi.outputs.length ? 'Ninguno' : 'No hay dispositivos'}
                    </option>
                    {midi.outputs.map(o => <option key={o.id} value={o.name}>{o.name}</option>)}
                </select>
            </label>
            <ChannelSelect
                label='Canal global'
                value={settings.globalChannel}
                onChange={c => update({ globalChannel: c })}
            />
            {settings.model === 'nord6' && (
                <ChannelSelect
                    label='External KBD'
                    value={settings.extChannel}
                    onChange={c => update({ extChannel: c })}
                />
            )}
            {note && <span className='settings-status'>{note}</span>}
            <span className='settings-readout'>Bend {bend} · canal {midi.bendChannel}</span>
        </header>
    );
};


export default SettingsBar;
