---
title: Pitch Mod support
---

# Pitch Mod support

Pitch Mod adds pitch bend, a vibrato wheel and sustain to the 61-key
Nord Electro 6 and 7, from your phone or tablet over USB MIDI.

## What you need

- A Nord Electro 6 or 7.
- An iPhone, iPad or Android phone or tablet.
- A cable from the device to the keyboard's USB port:
  - **USB-C devices:** a USB-C to USB-B cable.
  - **Lightning iPhones and iPads:** Apple's Lightning to USB Camera Adapter
    plus a USB-A to USB-B cable.
  - **Android:** the device must support USB OTG (most current phones do).

## Getting started

1. Plug the device into the keyboard's USB port.
2. Open Pitch Mod and tap **Config**.
3. Check that the keyboard shows up as the MIDI output and input, and that
   the model is right. The app picks them by itself when it recognizes the
   keyboard.
4. Set **Global** and **Ext Kb** to the MIDI channels set on the keyboard, in
   its System settings.

### Nord Electro 6

The Electro 6 only bends the sections that listen to the external keyboard,
so it needs two settings on the keyboard (Config shows them too):

1. Turn on **EXTERNAL KBD TO LO** by pressing **SHIFT + KBD SPLIT**. The red
   LED below it lights up. The **Set it now** button in Config can do it for
   you.
2. Choose the sections to bend (Organ, Piano, Synth) by pressing
   **SHIFT + ZONE SELECT** on each one until its **LO** LED is lit.

From then on the app plays what you play on the keys, together with the bend.

The vibrato wheel sets the amount of the Vibe effect, and the **Vibe** button
turns on Effect 2 as Vibe for Organ, Piano or Synth.

### Nord Electro 7

No keyboard setup is needed: everything goes to the global channel. The
vibrato wheel drives the Synth vibrato (CC1), following the keyboard's own
wheel.

## Troubleshooting

- **The keyboard doesn't show up in Config:** unplug and plug the cable
  again, and check that it is a data cable, not a charge-only one. On
  Android, check that USB OTG is on if your device has a setting for it.
- **The bend does nothing on the Electro 6:** check that EXTERNAL KBD TO LO
  is on and that the sections you play have LO lit, and that Ext Kb in
  Config matches the keyboard's External keyboard channel.

## Contact

Report a problem or ask a question by opening an issue at
<https://github.com/matiasbarrios/pitchmod/issues>.

Privacy: Pitch Mod collects no data. See the [privacy policy](privacy).

---

Pitch Mod is an independent app, not affiliated with, endorsed or sponsored
by Clavia DMI AB. Nord and Nord Electro are trademarks of their respective
owners.
