import buttonUrl from '../assets/nord-button.png';
import '../styles/NordButton.css';


// Botón gris de panel Nord, con etiqueta y luz verde: cada toque cambia de
// estado. Se activa al apoyar el dedo (pointerdown) para que responda al
// instante y funcione mientras se usa otro control con el otro dedo.
const NordButton = ({ label, on, onToggle }) => (
    <div className='nord-button'>
        <span className='nord-button-label'>{label}</span>
        <span className={`led ${on ? 'is-on' : ''}`} />
        <button
            type='button'
            className='nord-button-key'
            aria-pressed={on}
            aria-label={label}
            onPointerDown={(e) => {
                e.preventDefault();
                onToggle();
            }}
            onClick={(e) => {
                // Solo teclado (Enter o espacio): el toque ya se manejó arriba.
                if (e.detail === 0) onToggle();
            }}
        >
            <img className='nord-button-face' src={buttonUrl} alt='' draggable={false} />
        </button>
    </div>
);


export default NordButton;
