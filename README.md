# NordMod

Pitch bend, vibrato wheel and sustain over USB MIDI from an Android phone or
an iPhone,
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

Mobile builds use Capacitor 9: Node 24 or newer, Xcode 27 and Android Studio
2026.1.4 or newer.

- `npm run lint`: lint.
- `npm run cap-dev`: builds the web app and copies it into the Android and iOS
  projects.
- `npm run cap-android`: opens the project in Android Studio. From there, Run
  installs the app on the phone.
- `npm run cap-ios`: opens the project in Xcode. Run on an iPhone, or on
  "My Mac (Designed for iPad)" to try it with the keyboard plugged into the Mac.
  The iOS Simulator sees no MIDI devices.
  Signing: create `ios/signing.xcconfig` (not in the repo) with
  `DEVELOPMENT_TEAM = <your Apple team id>`. Leave the team field in Xcode's
  Signing tab empty, so the project file doesn't get it.

On Android, MIDI goes through the WebView's Web MIDI. iOS has no Web MIDI, so
there it goes through CoreMIDI with the app's own plugin,
`plugins/capacitor-core-midi`.
