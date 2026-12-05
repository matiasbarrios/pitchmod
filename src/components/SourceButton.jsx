import buttonUrl from '../assets/nord-button.png';
import '../styles/NordButton.css';


// Botón gris de panel Nord con una luz por opción, encima del botón. Arranca
// sin ninguna prendida (value null); cada toque pasa a la siguiente opción y
// después de la última vuelve a la primera. Nunca vuelve a "ninguna".
const SourceButton = ({ label, options, value, onChange }) => {
    const index = options.findIndex(o => o.value === value);
    const next = () => onChange(options[(index + 1) % options.length].value);

    return (
        <div className='nord-button'>
            <span className='nord-button-label'>{label}</span>
            <div className='nord-button-leds'>
                {options.map(o => (
                    <span key={o.value} className='nord-button-led-option'>
                        <span className={`led ${o.value === value ? 'is-on' : ''}`} />
                        {o.label}
                    </span>
                ))}
            </div>
            <button
                type='button'
                className='nord-button-key'
                aria-label={`${label}: ${options[index]?.label ?? 'none'}`}
                onPointerDown={(e) => {
                    e.preventDefault();
                    next();
                }}
                onClick={(e) => {
                    // Solo teclado (Enter o espacio): el toque ya se manejó arriba.
                    if (e.detail === 0) next();
                }}
            >
                <img className='nord-button-face' src={buttonUrl} alt='' draggable={false} />
            </button>
        </div>
    );
};


export default SourceButton;
