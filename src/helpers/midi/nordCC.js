// Keyboard CC numbers, captured with MIDI Monitor from the Electro 6D panel
// (global channel). The names MIDI Monitor shows are the General MIDI ones and
// have nothing to do with what they do on the keyboard.

export const CC_MOD_WHEEL = 1; // Electro 7 73 / HP: Synth section vibrato.

// Electro 7 61. It has no wheel and doesn't respond to CC1, so the app moves
// the vibrato's own settings: Enable (CC50, the Synth VIBRATO button) and
// Amount (NRPN 3:16; the display shows 0–10). Like a CC, the NRPN value goes
// 0–127 in CC38 with CC6 at 0, and the keyboard scales it to the parameter.
export const CC_SYNTH_VIB_ENABLE = 50; // 0 off, 127 on.
export const NRPN_SYNTH_VIB_AMOUNT = [3, 16];
export const CC_SUSTAIN = 64;

// Electro 6: what SHIFT + KBD SPLIT sends when turning External KBD to Lo on.
export const CC_EXT_KBD_MODE = 3;
export const EXT_KBD_TO_LO = 55;

// Electro 6, Effect 2.
export const CC_EFFECT2_ON = 91; // 0 off, 127 on.
export const CC_EFFECT2_TYPE = 87;
export const EFFECT2_TYPE_VIBE = 127;
export const CC_EFFECT2_SOURCE = 88;
export const CC_EFFECT2_AMOUNT = 90;

export const EFFECT2_SOURCES = [
    { value: 0, label: 'Organ' },
    { value: 64, label: 'Piano' },
    { value: 127, label: 'Synth' },
];

// Electro 5, Effect 2 (from its user manual; confirmed by Electro 5 users).
// Six types: Small Stone, Mu-Tron, Flanger, Chorus 1, Chorus 2, Vibe. With six
// options over 0–127 the last one, Vibe, takes the top values.
export const E5_CC_EFFECT2_ON = 80; // 0 off, 127 on.
export const E5_CC_EFFECT2_TYPE = 61;
export const E5_EFFECT2_TYPE_VIBE = 127;
export const E5_CC_EFFECT2_RATE = 62;
export const E5_CC_EFFECT2_PART = 72;

export const E5_EFFECT2_PARTS = [
    { value: 0, label: 'Lo' },
    { value: 127, label: 'Up' },
];

// A Type value from the keyboard is Vibe if it falls on the last of the six.
export const isE5Vibe = value => Math.round((value * 5) / 127) === 5;

// The value coming from the keyboard, snapped to the nearest option.
export const nearestSource = value => EFFECT2_SOURCES.reduce((best, s) => (Math.abs(s.value - value) < Math.abs(best.value - value) ? s : best)).value;
