// Números de CC del Nord, capturados con MIDI Monitor desde el panel del
// Electro 6D (canal global). Los nombres que muestra MIDI Monitor son los de
// General MIDI y no tienen nada que ver con lo que hacen en el Nord.

export const CC_MOD_WHEEL = 1; // Electro 7: vibrato de la sección Synth.
export const CC_SUSTAIN = 64;

// Electro 6: lo que manda SHIFT + KBD SPLIT al prender External KBD to Lo.
export const CC_EXT_KBD_MODE = 3;
export const EXT_KBD_TO_LO = 55;

// Electro 6, Effect 2.
export const CC_EFFECT2_ON = 91; // 0 apagado, 127 prendido.
export const CC_EFFECT2_TYPE = 87;
export const EFFECT2_TYPE_VIBE = 127;
export const CC_EFFECT2_SOURCE = 88;
export const CC_EFFECT2_AMOUNT = 90;

export const EFFECT2_SOURCES = [
    { value: 0, label: 'Organ' },
    { value: 64, label: 'Piano' },
    { value: 127, label: 'Synth' },
];

// El valor que llega del Nord, a la opción más cercana.
export const nearestSource = value => EFFECT2_SOURCES.reduce((best, s) => (Math.abs(s.value - value) < Math.abs(best.value - value) ? s : best)).value;
