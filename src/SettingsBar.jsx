const CHANNELS = Array.from({ length: 16 }, (_, i) => i + 1);


const statusText = {
    pending: 'Pidiendo acceso a MIDI…',
    unsupported: 'Este navegador no tiene Web MIDI. Abrilo en Chrome.',
    denied: 'No hay permiso para usar MIDI.',
};


const SettingsBar = ({ midi, bend }) => (
    <header className='settings-bar'>
        {midi.status !== 'ready' ? (
            <span className='settings-status'>{statusText[midi.status]}</span>
        ) : (
            <>
                <label className='settings-field'>
                    <span>Salida MIDI</span>
                    <select
                        value={midi.output?.name ?? ''}
                        onChange={e => midi.selectOutput(e.target.value)}
                    >
                        <option value=''>
                            {midi.outputs.length ? 'Ninguna' : 'No hay dispositivos'}
                        </option>
                        {midi.outputs.map(o => (
                            <option key={o.id} value={o.name}>{o.name}</option>
                        ))}
                    </select>
                </label>
                <label className='settings-field'>
                    <span>Canal</span>
                    <select
                        value={midi.channel}
                        onChange={e => midi.setChannel(Number(e.target.value))}
                    >
                        {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </label>
            </>
        )}
        <span className='settings-readout'>Bend {bend}</span>
    </header>
);


export default SettingsBar;
