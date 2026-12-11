import { useRef } from 'react';
import buttonUrl from '../assets/nord-button.png';
import '../styles/NordButton.css';


const isActivationKey = e => e.key === ' ' || e.key === 'Enter';


// Gray panel button with a label and a green light. Two modes:
// - 'toggle': each tap flips the state.
// - 'momentary': on only while held down.
// It responds when the finger lands (pointerdown), without waiting for the
// click, and takes a single finger, so it works while another finger uses
// another control.
// Like on the panel, it can have a boxed group name above (group) and the light
// with its own text (ledLabel): SYNTH VIB over WHEEL. label stays the
// accessible name.
const NordButton = ({ label, on, onChange, mode = 'toggle', group, ledLabel }) => {
    const pointerRef = useRef(null);
    const momentary = mode === 'momentary';

    const press = () => onChange(momentary ? true : !on);
    const release = () => {
        if (momentary) onChange(false);
    };

    const onPointerDown = (e) => {
        if (pointerRef.current !== null) return;
        e.preventDefault();
        pointerRef.current = e.pointerId;
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Without capture it is still released by pointerup on the button.
        }
        press();
    };

    const onPointerEnd = (e) => {
        if (e.pointerId !== pointerRef.current) return;
        pointerRef.current = null;
        release();
    };

    return (
        <div className='nord-button'>
            {group && <span className='nord-button-group'>{group}</span>}
            {ledLabel ? (
                <span className='nord-button-led-option'>
                    <span className={`led ${on ? 'is-on' : ''}`} />
                    {ledLabel}
                </span>
            ) : (
                <>
                    <span className='nord-button-label'>{label}</span>
                    <span className={`led ${on ? 'is-on' : ''}`} />
                </>
            )}
            <button
                type='button'
                className={`nord-button-key ${momentary && on ? 'is-pressed' : ''}`}
                aria-pressed={on}
                aria-label={label}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onLostPointerCapture={onPointerEnd}
                onKeyDown={(e) => {
                    if (!isActivationKey(e) || e.repeat) return;
                    e.preventDefault();
                    press();
                }}
                onKeyUp={(e) => {
                    if (!isActivationKey(e)) return;
                    e.preventDefault();
                    release();
                }}
                onBlur={release}
            >
                <img className='nord-button-face' src={buttonUrl} alt='' draggable={false} />
            </button>
        </div>
    );
};


export default NordButton;
