---
layout: home
hero:
  name: Lotech
  text: A pill processing machine you can run in your browser
  tagline: It doses pills one at a time, weighs each one, grinds the batch and caps the jar. Firmware, control app and simulator are all open source.
  image:
    src: /simulator.png
    alt: The Lotech control app showing a 3D view of the machine during a batch
  actions:
    - theme: brand
      text: Open the simulator
      link: /simulator/
      target: _self
    - theme: alt
      text: Read the docs
      link: /guide/getting-started
features:
  - title: Try it without hardware
    details: The simulator is the real control app connected to a simulated controller. Run a batch, jam the elevator, press the emergency stop.
    link: /guide/simulator
  - title: See how it is built
    details: An Arduino Mega runs a nine-stage state machine. An Electron and React app shows it live in 3D.
    link: /reference/architecture
  - title: Talk to it yourself
    details: Everything goes over a plain-text serial protocol that you can type by hand.
    link: /reference/serial-protocol
---
