// Bytes of the MIDI messages the app sends. Channels go from 1 to 16.

const PITCH_BEND_MIN = 0;
const PITCH_BEND_CENTER = 8192;
const PITCH_BEND_MAX = 16383;


const statusByte = (type, channel) => {
    if (!Number.isInteger(channel) || channel < 1 || channel > 16) {
        throw new RangeError(`Invalid MIDI channel: ${channel}`);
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


// NRPN: four CCs. Parameter number in CC99 (MSB) and CC98 (LSB), value in
// CC6 (MSB) and CC38 (LSB).
export const nrpn = (channel, [msb, lsb], value) => {
    const v = Math.max(0, Math.round(value));
    return [
        controlChange(channel, 99, msb),
        controlChange(channel, 98, lsb),
        controlChange(channel, 6, (v >> 7) & 0x7F),
        controlChange(channel, 38, v & 0x7F),
    ];
};


// Normalized position (-1 to 1) to a 14-bit value. The center lands exactly on
// 8192 and the ends on 0 and 16383.
export const bendFromPosition = (position) => {
    const p = Math.min(1, Math.max(-1, position));
    if (p >= 0) return PITCH_BEND_CENTER + Math.round(p * (PITCH_BEND_MAX - PITCH_BEND_CENTER));
    return PITCH_BEND_CENTER + Math.round(p * (PITCH_BEND_CENTER - PITCH_BEND_MIN));
};


export { PITCH_BEND_CENTER, PITCH_BEND_MAX, PITCH_BEND_MIN };
