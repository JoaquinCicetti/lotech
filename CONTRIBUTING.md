# Contributing

Bug reports, fixes and questions are welcome. For a large change, open an issue first so we can agree on the approach.

## App and simulator

You need Node.js 22 and pnpm 10.

```bash
cd app
pnpm install
pnpm dev:web
```

Before opening a pull request, run:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

## Firmware

Build it with `pio run` in `controller/`. If you change a message, a command or a stage, also update:

- `app/src/renderer/src/simulator/VirtualController.ts`, so the simulator still matches
- `docs/reference/serial-protocol.md`

Say in the pull request whether you tested on a real machine.

## Documentation

```bash
cd docs
pnpm install
pnpm dev
```

## 3D model

`app/src/renderer/src/assets/model.glb` is compressed with gltfpack. The animation looks parts up by name and sets their positions directly, so keep the names and do not quantise positions:

```bash
npx gltfpack -i original.glb -o model.glb -cc -kn -km -vpf
```
