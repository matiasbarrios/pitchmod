# NordMod

Pitch bend, modulación, sustain y rotary por MIDI USB desde el celular a los
Nord Electro 6 y 7 de 61 teclas, que no traen pitch stick ni mod wheel.

## Desarrollo

Con el Nord conectado por USB a la Mac:

```bash
npm install
npm run dev
```

Abrí http://localhost:5180 en **Chrome** (tiene Web MIDI) y aceptá el permiso de
MIDI. Arriba se elige la salida MIDI y el canal.

- `npm test`: tests.
- `npm run lint`: lint.
- `scripts/extract-pitch-wood.sh`: regenera la madera del pitch desde
  `pitch-bender.png`.
