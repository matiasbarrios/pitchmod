import { useEffect, useRef } from 'react';
import '../styles/Led.css';


// How long the light stays on after each note.
const FLASH_MS = 90;


// Green light like the Nord's: blinks with each note arriving on the chosen
// MIDI input. It toggles the class directly, without re-rendering.
const MidiLed = ({ subscribe, className = '' }) => {
    const ref = useRef(null);

    useEffect(() => {
        let timer = null;
        const unsubscribe = subscribe(() => {
            ref.current?.classList.add('is-on');
            clearTimeout(timer);
            timer = setTimeout(() => ref.current?.classList.remove('is-on'), FLASH_MS);
        });
        return () => {
            unsubscribe();
            clearTimeout(timer);
        };
    }, [subscribe]);

    return <span ref={ref} className={`led ${className}`} title='MIDI notes from the keyboard' />;
};


export default MidiLed;
