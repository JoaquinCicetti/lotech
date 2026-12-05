# ADR-004: App state

**Status:** accepted. Rewritten to describe what was built. The first version was a proposal in Spanish, in `app/adr/`.

## Context

The app started with one large store that mixed the connection, the machine, the settings and the interface. It was hard to tell what was known about the machine and what the operator had only asked for.

## Decision

Use one small [Zustand](https://zustand.docs.pmnd.rs/) store per subject, and keep commands as plain functions outside the stores.

| Store | Contents | Kept after closing |
| --- | --- | --- |
| `connectionStore` | Port, connection health, recent lines | No |
| `controllerStateStore` | What the controller reported: stage, pause, faults, sensors, parts | No |
| `settingsStore` | Machine settings, lights, weight adjustment | Yes |
| `pillTrackingStore` | The current batch and the last 10 | Yes |
| `alarmStore` | The last 100 alarms | Yes |
| `uiStore` | Mode and open panel | No |
| `cameraStore` | 3D camera | No |
| `coverStore` | The simulator's cover | No |

Three rules go with it:

- The machine's state only changes when the controller reports it. A stop or a start that was sent is stored separately, as pending.
- `getMachineStatus()` turns that state into the one sentence the operator sees, and `getPermissions()` into which controls work. A few components add a rule of their own, such as **Bajar** while the grinder runs.
- After connecting, nothing is assumed until the controller answers `STATUS`.

## Consequences

- The rules about what is allowed are in one file, and are tested without a screen.
- Machine settings exist twice: in the controller's EEPROM and in the app. The app reads back some of them when it connects, but not the sensor distances, the calibration or the lights.
- The original `appStore` remains. Only the wheel and elevator animation reads it, and nothing writes the values it reads, so it should be removed.
