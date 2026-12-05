# Contributing

Bug reports, fixes and questions are welcome. For a large change, open an issue first so we can agree on the approach.

## App and simulator

You need Node.js 22 and pnpm 10.

```bash
cd app
pnpm install
pnpm dev:web
```

Merging a change in `app/` to `main` publishes a new Windows release, so leave `main` ready to use.

Before opening a pull request, run:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

## Firmware

Build it with `pio run` in `controller/`. If you change a message, a command or a stage, also update:

- `app/src/renderer/src/simulator/VirtualController.ts`, so the simulator still matches
- `app/src/renderer/src/serial/parser.ts` and `machineReports.ts`, which read the messages
- `app/src/renderer/src/machine/alarms.ts`, if the operator should know about it
- `docs/reference/serial-protocol.md`, and `docs/guide/how-it-works.md` for a stage

CI does not build the firmware or compare it with the simulator, so check both yourself.

Say in the pull request whether you tested on a real machine.

## Documentation

The site is built with [VitePress](https://vitepress.dev/), so its components are Vue, while the app and simulator are React. That is deliberate: the docs are where we learn Vue. [ADR-005](docs/en/adr/005-vue-for-docs.md) explains why and compares the two. Keep code the two share, like the 3D scene, in plain TypeScript.

The landing page uses code and the 3D model from `app/`, so install that first. Diagrams are written in [Mermaid](https://mermaid.js.org/). The simulator link only works on the published site.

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
