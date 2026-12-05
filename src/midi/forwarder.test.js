import { describe, expect, it } from 'vitest';
import { createForwarder } from './forwarder.js';


const make = () => {
    const sent = [];
    const forwarder = createForwarder({ fromChannel: 1, toChannel: 16, send: b => sent.push(b) });
    return { sent, forwarder };
};


describe('createForwarder', () => {
    it('pasa las notas del canal global al External KBD', () => {
        const { sent, forwarder } = make();
        forwarder.handle([0x90, 60, 100]);
        forwarder.handle([0x80, 60, 40]);
        forwarder.handle([0x90, 62, 0]);
        expect(sent).toEqual([[0x9F, 60, 100], [0x8F, 60, 40], [0x9F, 62, 0]]);
    });

    it('pasa sustain y expresión, y descarta los demás CC', () => {
        const { sent, forwarder } = make();
        forwarder.handle([0xB0, 64, 127]);
        forwarder.handle([0xB0, 11, 90]);
        forwarder.handle([0xB0, 1, 50]);
        forwarder.handle([0xC0, 3]);
        expect(sent).toEqual([[0xBF, 64, 127], [0xBF, 11, 90]]);
    });

    it('ignora otros canales y mensajes de sistema', () => {
        const { sent, forwarder } = make();
        forwarder.handle([0x9F, 60, 100]);
        forwarder.handle([0x91, 60, 100]);
        forwarder.handle([0xF8]);
        expect(sent).toEqual([]);
    });

    it('apaga las notas que quedaron prendidas', () => {
        const { sent, forwarder } = make();
        forwarder.handle([0x90, 60, 100]);
        forwarder.handle([0x90, 64, 100]);
        forwarder.handle([0x80, 60, 0]);
        sent.length = 0;
        forwarder.releaseAll();
        expect(sent).toEqual([[0x8F, 64, 0]]);
        forwarder.releaseAll();
        expect(sent).toEqual([[0x8F, 64, 0]]);
    });

    it('no acepta el mismo canal de entrada y salida', () => {
        expect(() => createForwarder({ fromChannel: 16, toChannel: 16, send: () => {} })).toThrow(RangeError);
    });
});
