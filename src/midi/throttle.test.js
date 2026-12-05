import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createThrottledSender } from './throttle.js';


describe('createThrottledSender', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const make = () => {
        const sent = [];
        const sender = createThrottledSender(v => sent.push(v), 5, () => Date.now());
        return { sent, sender };
    };

    it('manda el primero enseguida y el último del intervalo al cumplirse', () => {
        const { sent, sender } = make();
        sender.push(1);
        sender.push(2);
        sender.push(3);
        expect(sent).toEqual([1]);
        vi.advanceTimersByTime(5);
        expect(sent).toEqual([1, 3]);
    });

    it('no repite valores iguales salvo después de reset', () => {
        const { sent, sender } = make();
        sender.push(8192);
        vi.advanceTimersByTime(10);
        sender.push(8192);
        expect(sent).toEqual([8192]);
        sender.reset();
        sender.push(8192);
        expect(sent).toEqual([8192, 8192]);
    });
});
