import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMidi } from './useMidi.js';


// Nord y Grandmother falsos: cada uno con entrada y salida del mismo nombre.
const fake = vi.hoisted(() => ({
    sent: [],
    listeners: new Map(),
    changeListeners: new Set(),
    ports: [
        { id: 'o-gm', name: 'Moog Grandmother' },
        { id: 'o-nord', name: 'Nord Electro 6D' },
    ],
}));

vi.mock('./webMidi.js', () => ({
    createWebMidiTransport: async () => ({
        listOutputs: () => fake.ports.map(p => ({ ...p })),
        listInputs: () => fake.ports.map(p => ({ id: p.id.replace('o-', 'i-'), name: p.name })),
        onChange: (cb) => {
            fake.changeListeners.add(cb);
            return () => fake.changeListeners.delete(cb);
        },
        send: (id, bytes) => fake.sent.push([id, ...bytes]),
        listen: (id, cb) => {
            fake.listeners.set(id, cb);
            return () => fake.listeners.delete(id);
        },
    }),
}));


globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let midi;
const Probe = () => {
    midi = useMidi();
    return null;
};


describe('useMidi en modo Nord 6', () => {
    let root;

    beforeEach(async () => {
        localStorage.clear();
        fake.sent.length = 0;
        fake.listeners.clear();
        root = createRoot(document.createElement('div'));
        await act(async () => root.render(<Probe />));
    });

    afterEach(async () => {
        await act(async () => root.unmount());
    });

    it('elige el Nord y reenvía sus teclas del canal 1 al 16', () => {
        expect(midi.output.name).toBe('Nord Electro 6D');
        expect(midi.bendChannel).toBe(16);
        expect([...fake.listeners.keys()]).toEqual(['i-nord']);
        fake.listeners.get('i-nord')([0x90, 60, 100]);
        expect(fake.sent).toEqual([['o-nord', 0x9F, 60, 100]]);
    });

    it('un cambio de estado de los puertos no apaga las notas', async () => {
        fake.listeners.get('i-nord')([0x90, 60, 100]);
        await act(async () => fake.changeListeners.forEach(cb => cb()));
        expect(fake.sent).toEqual([['o-nord', 0x9F, 60, 100]]);
        expect(fake.listeners.has('i-nord')).toBe(true);
    });

    it('al pasar a Nord 7 deja de reenviar, apaga las notas y el bend va al global', async () => {
        fake.listeners.get('i-nord')([0x90, 60, 100]);
        await act(async () => midi.update({ model: 'nord7' }));
        expect(fake.sent.at(-1)).toEqual(['o-nord', 0x8F, 60, 0]);
        expect(fake.listeners.size).toBe(0);
        expect(midi.bendChannel).toBe(1);
    });
});
