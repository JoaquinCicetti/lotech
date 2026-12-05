# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Lotech is a prototype machine that doses, weighs and grinds pills and caps the jar. The repository has:

- `controller/`: firmware for an Arduino Mega 2560 (C++, PlatformIO). It owns the machine and its safety checks.
- `app/`: Electron + React desktop app, in Spanish. The same UI is also built as a browser simulator.
- `docs/`: VitePress site, in English. Its landing page imports code and the 3D model from `app/`.

They talk over USB serial at **115200 baud**, one plain-text line per message.

## Commands

Node.js 22 and pnpm 10, as in CI.

```bash
# app/
pnpm dev:web          # simulator in the browser, no hardware needed
pnpm dev              # desktop app
pnpm typecheck && pnpm lint && pnpm test
pnpm build:web        # simulator
pnpm build            # desktop app, without an installer

# docs/ (install app/ first)
pnpm dev
pnpm build            # fails on dead links

# controller/
pio run                              # build
pio run --target upload              # moves real hardware: only when asked
pio device monitor                   # 115200, from platformio.ini
```

## Where things are

- `controller/src/state_machine.cpp`: the stages of a batch
- `controller/src/commands.cpp`: serial commands
- `controller/src/config.h`: pins and defaults
- `app/src/main/index.ts`: serial port and save dialog
- `app/src/renderer/src/machine/`: status, permissions, alarms, actions
- `app/src/renderer/src/serial/`: parsing and sending
- `app/src/renderer/src/simulator/VirtualController.ts`: the firmware, ported to TypeScript

Start with `docs/reference/architecture.md`, `docs/reference/serial-protocol.md` and the known issues in `docs/reference/firmware.md`.

## Rules

- A change to a firmware message, command or stage also needs the files listed under Firmware in `CONTRIBUTING.md`. No test compares the simulator with the C++ code.
- The firmware's main loop must stay fast: the motors move one step per pass. Avoid `delay()`.
- Firmware changes can only be compiled here. Say that they were not tested on the machine.
- Merging a change in `app/` to `main` publishes a Windows release.
