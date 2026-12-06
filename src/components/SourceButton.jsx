import buttonUrl from '../assets/nord-button.png';
import '../styles/NordButton.css';


// Gray panel button with one light per option, above the button. It starts
// with none lit (value null); each tap moves to the next option, and after the
// last one it goes back to the first. It never returns to "none".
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
                    // Keyboard only (Enter or space): taps are already handled above.
                    if (e.detail === 0) next();
                }}
            >
                <img className='nord-button-face' src={buttonUrl} alt='' draggable={false} />
            </button>
        </div>
    );
};


export default SourceButton;
