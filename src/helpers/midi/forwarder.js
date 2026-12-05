// Modo Nord 6: las secciones en LO solo suenan con lo que llega por el canal del
// External KBD. La app escucha lo que el Nord manda por su canal global (las
// teclas) y lo devuelve por el canal External KBD, junto con el bend de la app.
//
// Se reenvían solo los mensajes que la sección en LO lee por ese canal: notas,
// sustain (CC64) y expresión (CC11). El resto (perillas, program change) se
// descarta para no mandarle al Nord cosas que no corresponden.

const NOTE_OFF = 0x80;
const NOTE_ON = 0x90;
const CONTROL_CHANGE = 0xB0;
const FORWARDED_CCS = new Set([64, 11]);


export const createForwarder = ({ fromChannel, toChannel, send }) => {
    if (fromChannel === toChannel) {
        throw new RangeError('El canal global y el External KBD tienen que ser distintos.');
    }
    const held = new Set();
    const outStatus = type => type | (toChannel - 1);

    const handle = (data) => {
        const [status, d1, d2] = data;
        if (status < 0x80 || status >= 0xF0) return;
        if ((status & 0x0F) !== fromChannel - 1) return;
        const type = status & 0xF0;

        if (type === NOTE_ON && d2 > 0) {
            held.add(d1);
            send([outStatus(NOTE_ON), d1, d2]);
        } else if (type === NOTE_OFF || type === NOTE_ON) {
            held.delete(d1);
            send([outStatus(type), d1, d2]);
        } else if (type === CONTROL_CHANGE && FORWARDED_CCS.has(d1)) {
            send([outStatus(CONTROL_CHANGE), d1, d2]);
        }
    };

    // Apaga las notas que quedaron prendidas (al cambiar de modo, de canal o de
    // dispositivo), para que no quede ninguna colgada.
    const releaseAll = () => {
        held.forEach(note => send([outStatus(NOTE_OFF), note, 0]));
        held.clear();
    };

    return { handle, releaseAll };
};
