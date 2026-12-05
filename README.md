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
MIDI. Arriba se eligen el modelo, el dispositivo y los canales.

**Nord Electro 6:** en el Nord, External KBD to Lo (Shift+KBD Split) y la sección
que se quiere doblar en LO (Shift + su On/Off, LED rojo). La app escucha las
teclas por el canal global y las devuelve por el canal External KBD junto con el
bend. Si Reaper está haciendo el mismo reenvío, desarmá ese track: si no, las
notas llegan dos veces.

**Nord Electro 7:** el bend va directo por el canal global, sin reenvío.

- `npm run lint`: lint.
- `npm run cap-dev`: compila la web y la copia al proyecto Android.
- `npm run cap-android`: abre el proyecto en Android Studio. Desde ahí, Run
  instala la app en el celular.
- `scripts/extract-pitch-wood.sh`: regenera la madera del pitch desde
  `pitch-bender.png`.
