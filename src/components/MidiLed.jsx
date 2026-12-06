import { useEffect, useRef } from 'react';
import '../styles/Led.css';


// Cuánto queda prendida la luz después de cada nota.
const FLASH_MS = 90;


// Luz verde como las del Nord: parpadea con cada nota que llega por la entrada
// MIDI elegida. Se prende y apaga tocando la clase directo, sin redibujar.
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
