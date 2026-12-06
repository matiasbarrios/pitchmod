# NordMod

Pitch bend, vibrato wheel and sustain over USB MIDI from an Android phone,
compatible with the 61-key Nord Electro 6 and 7, which have no pitch stick or
mod wheel.

Independent app, not affiliated with, endorsed or sponsored by Clavia DMI AB.
Nord and Nord Electro are trademarks of their respective owners.

## Development

With the keyboard connected to the Mac over USB:

```bash
npm install
npm run dev
```

Open http://localhost:5180 in **Chrome** (it has Web MIDI) and accept the MIDI
permission. The model, the MIDI ports and the channels are set in the
Configuration dialog.

**Nord Electro 6:** on the keyboard, turn on External KBD to Lo (Shift + KBD
Split) and set the section to bend to LO (Shift + its Zone Select, red LED).
The app listens to the keys on the global channel and sends them back on the
External KBD channel together with the bend. If Reaper is doing the same
forwarding, disarm that track: otherwise notes arrive twice.

**Nord Electro 7:** bend, the wheel (CC1) and sustain go straight to the
global channel, with no forwarding.

- `npm run lint`: lint.
- `npm run cap-dev`: builds the web app and copies it into the Android project.
- `npm run cap-android`: opens the project in Android Studio. From there, Run
  installs the app on the phone.
