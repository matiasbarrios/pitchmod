# Pitch Mod

Pitch bend, vibrato wheel and sustain for the 61-key **Nord Electro 6 and 7**,
from your phone over USB MIDI. These keyboards have no pitch stick or mod
wheel: plug in an Android phone or an iPhone and you have them.

<p align="center">
  <img src="docs/screenshot.jpg" alt="Pitch Mod: pitch lever, vibrato wheel and Vibe button" width="280">
</p>

<p align="center">
  <a href="https://apps.apple.com/app/pitch-mod-for-nord-electro/id6843663631"><img src="docs/badges/app-store.svg" alt="Download on the App Store" height="40"></a>
  <!-- Google Play badge hidden until the app is public; put the store URL in and uncomment.
  <a href="#"><img src="docs/badges/google-play.png" alt="Get it on Google Play" height="40"></a>
  -->
</p>

## How it works

Connect the phone to the keyboard's USB port. A USB-C to USB-B cable is
enough on recent phones; older iPhones need Apple's Lightning to USB Camera
Adapter. Then:

- **Pitch lever:** bends the pitch and springs back to the center.
- **Vibrato wheel:** on the Electro 6, the amount of the Vibe effect; on the
  Electro 7, the Synth vibrato (CC1), following the keyboard's own wheel.
- **Vibe (Electro 6):** turns on Effect 2 as Vibe and picks the section it
  applies to: Organ, Piano or Synth.
- **Sustain:** an optional on-screen button.

On the **Electro 6**, the app listens to the keys and sends them back on the
External KBD channel together with the bend, so the sections set to LO bend.
The Config screen shows how to set up the keyboard. On the **Electro 7**,
everything goes straight to the global channel.

## Development

Needs Node 24 or newer. With the keyboard connected to the Mac over USB:

```bash
npm install
npm run dev
```

Open http://localhost:5180 in **Chrome** (it has Web MIDI) and accept the MIDI
permission.

### Mobile

Built with Capacitor 9: Android Studio 2026.1.4 or newer, Xcode 27 or newer.

```bash
npm run cap-dev
```

That builds the web app and copies it into both native projects. Then:

```bash
npm run cap-android
```

Opens Android Studio. Run installs the app on the phone.

```bash
npm run cap-ios
```

Opens Xcode. Run on an iPhone, or on "My Mac (Designed for iPad)" to try it
with the keyboard plugged into the Mac (the iOS Simulator sees no MIDI
devices). For signing, create `ios/signing.xcconfig`, which is not in the
repo, with `DEVELOPMENT_TEAM = <your Apple team id>`, and leave the team field
in Xcode's Signing tab empty.

On Android, MIDI goes through the WebView's Web MIDI. iOS has no Web MIDI, so
there it goes through CoreMIDI with the app's own plugin,
[`plugins/capacitor-core-midi`](plugins/capacitor-core-midi).

---

Independent app, not affiliated with, endorsed or sponsored by Clavia DMI AB.
Nord and Nord Electro are trademarks of their respective owners. Google Play
is a trademark of Google LLC. App Store is a service mark of Apple Inc.
