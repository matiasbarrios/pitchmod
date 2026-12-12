// Nord 6 mode: sections set to LO only play what arrives on the External KBD
// channel. Nord 5 the same with Part Upper and its Upper Split channel. The app listens to what the keyboard sends on its global channel
// (the keys) and sends it back on the External KBD channel, together with the
// app's bend.
//
// Only the messages a LO section reads on that channel are forwarded: notes,
// sustain (CC64) and expression (CC11). Everything else (knobs, program
// change) is dropped so the keyboard doesn't get messages it shouldn't.

const NOTE_OFF = 0x80;
const NOTE_ON = 0x90;
const CONTROL_CHANGE = 0xB0;
const FORWARDED_CCS = new Set([64, 11]);


export const createForwarder = ({ fromChannel, toChannel, send }) => {
    if (fromChannel === toChannel) {
        throw new RangeError('The global and external channels must be different.');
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

    // Turns off notes left on (when changing mode, channel or device), so none
    // are left hanging.
    const releaseAll = () => {
        held.forEach(note => send([outStatus(NOTE_OFF), note, 0]));
        held.clear();
    };

    return { handle, releaseAll };
};
