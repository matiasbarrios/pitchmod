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

## Try it in the browser

No phone at hand? Connect the keyboard to your Mac or PC over USB and open
**[matiasbarrios.github.io/pitchmod](https://matiasbarrios.github.io/pitchmod/)**
in **Chrome** or **Edge**. Accept the MIDI permission the browser asks for,
then pick the keyboard in **Config**.

- Safari has no Web MIDI: on a Mac, use Chrome.
- A Mac needs no driver. On Windows, install the Nord USB MIDI driver
  from nordkeyboards.com if the keyboard does not show up.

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

On the **Electro 5** (beta), the app plays Part Upper on its Upper Split
channel in the same way. On the **Electro 6**, the app listens to the keys and sends them back on the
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

## Setup checklist

If the app connects but the bend does nothing, go through this list.

### All models

- [ ] A **data** cable from the phone to the keyboard's **USB** port (not
      a charge-only cable; the 5-pin MIDI jacks are not used).
- [ ] Android: the phone supports USB OTG, and it is turned on if the phone
      has a setting for it. Lightning iPhones: Apple's Lightning to USB
      Camera Adapter.
- [ ] In the app's **Config**, the keyboard shows up as both MIDI output
      and input, and the model (Electro 5, 6 or 7) is right.
- [ ] In the keyboard's MIDI settings (Electro 5: the **MIDI** menu button,
      browse with the MENU dial and change with SHIFT + dial; Electro 6:
      **SHIFT + SYSTEM**, the Program 1 button; Electro 7: **SHIFT + MIDI**,
      Program 3):
  - [ ] **Global channel** is a channel, not **Off** (default 1).
  - [ ] **Local Control** is **On** (it goes back to On at every power-up).
- [ ] **Global** in Config matches the keyboard's Global channel.

### Electro 6 only

- [ ] **Control/Program Change mode**, CC: **Send & Receive** (the
      default), so the Vibe button and **Set it now** reach the keyboard.
- [ ] **External KBD** channel in the System menu is a channel, not
      **Off** (default 16), and **different from Global**. If they are the
      same, the app does not forward the keys and nothing bends.
- [ ] **Ext Kb** in Config matches that channel.
- [ ] **EXTERNAL KBD TO LO** is on: **SHIFT + KBD SPLIT**, red LED lit. The
      **Set it now** button in Config does the same.
- [ ] Every section you want to bend (Organ, Piano, Synth) is in **LO**:
      **SHIFT + ZONE SELECT** on it until its **LO** LED is red. Sections left
      in UP play as usual, without bend.
- [ ] **Store the program.** EXTERNAL KBD TO LO and the LO zones are saved
      per program: on another program, or after loading this one without
      storing, they are gone and have to be set again. Storing needs
      **Memory Protect** off (first page of the System menu).
- [ ] Nothing else (a DAW, another app) is also echoing the keys to the
      External KBD channel, or notes sound twice.

### Electro 5 only (beta)

Electro 5 support follows its MIDI specification but has not been tried on
one yet. If something does not respond, please
[open an issue](https://github.com/matiasbarrios/pitchmod/issues).

- [ ] **Control Change Mode** in the MIDI menu: **Receive** or
      **Send/Receive**, so the Vibe button reaches the keyboard.
- [ ] **Channel Upper Split** in the MIDI menu is a channel, not **Off**
      (the default is Off), and **different from Channel Global**.
- [ ] **Upper Split** in Config matches that channel.
- [ ] **KB SPLIT** is on, with the split point at **MIDI Upper Rcv**: hold
      KB SPLIT and turn the VALUE dial to it. The keyboard then plays Part
      Lower and the app plays Part Upper.
- [ ] The sound you want to bend is on **Part Upper**: the Electro 5 only
      bends Part Upper, and only what reaches it on the Upper Split channel.
      Turn Part Lower off, or keep it as a layer without bend.
- [ ] If the split is gone after changing programs, **store the program**
      with **Memory Protect** off (first item of the System menu).
- [ ] The wheel sets the **Rate** of the Vibe (Effect 2), its speed, not
      its depth.

### Electro 7 only

- [ ] Nothing on the keyboard beyond the common list: bend and vibrato go
      to the Global channel.

---

Independent app, not affiliated with, endorsed or sponsored by Clavia DMI AB.
Nord and Nord Electro are trademarks of their respective owners. Google Play
is a trademark of Google LLC. App Store is a service mark of Apple Inc.
