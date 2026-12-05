import { describe, expect, it } from 'vitest';
import { bendFromPosition, pitchBend } from './messages.js';


describe('pitchBend', () => {
    it('arma el mensaje de 14 bits con el canal en el status', () => {
        expect(pitchBend(1, 8192)).toEqual([0xE0, 0x00, 0x40]);
        expect(pitchBend(16, 8192)).toEqual([0xEF, 0x00, 0x40]);
        expect(pitchBend(1, 0)).toEqual([0xE0, 0x00, 0x00]);
        expect(pitchBend(1, 16383)).toEqual([0xE0, 0x7F, 0x7F]);
    });

    it('recorta los valores fuera de rango', () => {
        expect(pitchBend(1, -5)).toEqual([0xE0, 0x00, 0x00]);
        expect(pitchBend(1, 20000)).toEqual([0xE0, 0x7F, 0x7F]);
    });

    it('rechaza canales inválidos', () => {
        expect(() => pitchBend(0, 8192)).toThrow(RangeError);
        expect(() => pitchBend(17, 8192)).toThrow(RangeError);
    });
});


describe('bendFromPosition', () => {
    it('lleva centro y extremos a 8192, 0 y 16383', () => {
        expect(bendFromPosition(0)).toBe(8192);
        expect(bendFromPosition(-1)).toBe(0);
        expect(bendFromPosition(1)).toBe(16383);
        expect(bendFromPosition(2)).toBe(16383);
    });
});
