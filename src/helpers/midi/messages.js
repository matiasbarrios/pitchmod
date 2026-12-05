// Bytes de los mensajes MIDI que manda la app. Los canales van de 1 a 16.

const PITCH_BEND_MIN = 0;
const PITCH_BEND_CENTER = 8192;
const PITCH_BEND_MAX = 16383;


const statusByte = (type, channel) => {
    if (!Number.isInteger(channel) || channel < 1 || channel > 16) {
        throw new RangeError(`Canal MIDI inválido: ${channel}`);
    }
    return type | (channel - 1);
};


export const pitchBend = (channel, value) => {
    const v = Math.min(PITCH_BEND_MAX, Math.max(PITCH_BEND_MIN, Math.round(value)));
    return [statusByte(0xE0, channel), v & 0x7F, (v >> 7) & 0x7F];
};


export const controlChange = (channel, controller, value) => [
    statusByte(0xB0, channel),
    controller & 0x7F,
    Math.min(127, Math.max(0, Math.round(value))),
];


// Posición normalizada (-1 a 1) a valor de 14 bits. El centro cae exacto en 8192
// y los extremos en 0 y 16383.
export const bendFromPosition = (position) => {
    const p = Math.min(1, Math.max(-1, position));
    if (p >= 0) return PITCH_BEND_CENTER + Math.round(p * (PITCH_BEND_MAX - PITCH_BEND_CENTER));
    return PITCH_BEND_CENTER + Math.round(p * (PITCH_BEND_CENTER - PITCH_BEND_MIN));
};


export { PITCH_BEND_CENTER, PITCH_BEND_MAX, PITCH_BEND_MIN };
