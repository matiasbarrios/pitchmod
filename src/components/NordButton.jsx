import { useRef } from 'react';
import buttonUrl from '../assets/nord-button.png';
import '../styles/NordButton.css';


const isActivationKey = e => e.key === ' ' || e.key === 'Enter';


// Botón gris de panel Nord, con etiqueta y luz verde. Dos modos:
// - 'toggle': cada toque cambia de estado.
// - 'momentary': encendido solo mientras está apretado.
// Responde al apoyar el dedo (pointerdown), sin esperar al click, y toma un solo
// dedo, así funciona mientras se usa otro control con otro dedo.
const NordButton = ({ label, on, onChange, mode = 'toggle' }) => {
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
            // Sin captura igual se suelta con pointerup sobre el botón.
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
            <span className='nord-button-label'>{label}</span>
            <span className={`led ${on ? 'is-on' : ''}`} />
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
