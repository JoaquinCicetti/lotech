# Settings

Every setting, where to change it and where it is kept. The values come from `app/src/renderer/src/constants/settings.ts`, `components/panels/SettingsPanel.tsx`, `controller/src/config.h` and `controller/src/state_persistence.cpp`.

## How settings are kept

- **The controller** keeps its settings in EEPROM. Each `SET_…` command saves them at once, so they survive a restart. When it starts, it only restores them if their checksum is right; otherwise it uses the defaults and prints `SETTINGS:USING_DEFAULTS`. A value that is out of range when it is read back is replaced by its default.
- **The app** keeps its own copy in its local storage (`lotech-settings`). When it connects, it asks the controller for the times, the wheel, the elevator speed and the longest running times (`GET:DELAYS`, `GET:DOSING`, `GET:ELEVATOR`, `GET:TIMEOUTS`) and shows those. **It cannot ask for the calibration factor, the smallest change, the sensor distances or the lights**, so for those it shows the last value sent from this computer.
- Settings are locked while a batch runs and while the machine does not answer.
- The app keeps a value within its range: if you type a number outside it, it uses the nearest end.

## Elevador (elevator)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Tiempo máximo de subida** (longest time up) | 4000 | ms | 1000–20 000 | `SET_DELAYS:elevUp:…` | If the elevator is not at the top in this time, the batch stops with an error. In **Manual** it stops the motor. |
| **Tiempo máximo de bajada** (longest time down) | 4000 | ms | 1000–20 000 | `SET_DELAYS:elevDown:…` | The same, at the bottom |
| **Distancia con el elevador arriba** (distance, elevator up) | 100 | mm | 50–120 | `SET_PROXIMITY:bottom,top` (second value) | At or below this distance, the elevator is at the top |
| **Distancia con el elevador abajo** (distance, elevator down) | 300 | mm | 121–400 | `SET_PROXIMITY:bottom,top` (first value) | At or above this distance, the elevator is at the bottom |
| **Velocidad** (speed) | 800 | steps/s | 100–2000 | `SET_ELEVATOR:speed:…` | Elevator motor speed |

The two distances are always sent together. See [Calibration](../maintenance/calibration#elevator).

## Rueda dosificadora (dosing wheel)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Pastillas por lote** (pills per batch) | 10 | pills | 1–64 | `SET_DOSING:divisions,batch,speed` (second value) | Default for the next batch. Also asked for when starting each batch. The firmware accepts 1–200. |
| **Compartimentos de la rueda** (wheel slots) | App 20, firmware 21 | slots | 1–64 | `SET_DOSING` (first value, **twice** the slots) | Steps per pill: 1600 ÷ slots. The firmware accepts 1–128 divisions. |
| **Velocidad** (speed) | 2 (800 steps/s) | rad/s | 0.1–4 | `SET_DOSING` (third value, × 400 steps/s) | Continuous turning only, with **Girar** |
| **Espera después de dosificar** (wait after dosing) | 1500 | ms | 100–10 000 | `SET_DELAYS:settle:…` | Pause after the wheel stops, so the pill settles on the scale |

The two defaults for the slots differ: the app's applies only until it first hears from the controller, which then reports its own. The app sends all three wheel values together, and again at the start of every batch. See [Calibration](../maintenance/calibration#wheel).

## Balanza (scale)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Tiempo máximo de pesaje** (longest weighing time) | 2000 | ms | 100–10 000 | `SET_DELAYS:weight:…` | If the weight is not stable by then, the batch carries on with a warning |
| **Factor de calibración** (calibration factor) | 2280 | – | 100–10 000 | `SET_LOADCELL:factor,change` | Turns the load cell's signal into grams. The firmware accepts any value above 0. |
| **Cambio mínimo** (smallest change) | 0.05 | g | 0.001–1 | `SET_LOADCELL:factor,change` | Changes smaller than this are ignored. The firmware accepts 0–10 g when it restores it. |

The factor and the smallest change are always sent together. `config.h` also defines `CALIBRATION_FACTOR_DEFAULT 420`, but the firmware does not use it: the scale starts with 2280. See [Calibration](../maintenance/calibration#scale).

## Empuja pastilla (pill pusher)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de empuje** (push time) | 1200 | ms | 100–10 000 | `SET_DELAYS:transfer:…` | How long the **Traspaso** (transfer) stage keeps the solenoid on |
| **Tiempo máximo encendido** (longest time on) | 10 000 | ms | 1000–30 000 | `SET_TIMEOUTS:transfer_max:…` | The solenoid turns off after this, unless the protections are off |

## Molinillo (grinder)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de molienda** (grinding time) | 5000 | ms | 100–20 000 | `SET_DELAYS:grind:…` | Length of the **Molienda** (grind) stage |
| **Tiempo máximo encendido** (longest time on) | 30 000 | ms | 1000–120 000 | `SET_TIMEOUTS:grinder_max:…` | The grinder turns off after this, unless the protections are off |

## Empuja tapa (cap pusher)

| In the app | Default | Unit | App range | Command | Affects |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de empuje** (push time) | 2500 | ms | 100–10 000 | `SET_DELAYS:cap:…` | Length of the **Cierre** (cap) stage |
| **Tiempo máximo encendido** (longest time on) | 10 000 | ms | 1000–30 000 | `SET_TIMEOUTS:cap_max:…` | The solenoid turns off after this |

The app sends all seven times in one `SET_DELAYS` and all three longest times in one `SET_TIMEOUTS`.

::: danger Do not send 0 as a longest time
`SET_TIMEOUTS` with 0 removes the limit. The app does not allow it, but the console does.
:::

## Luces (lights)

| In the app | Default | Range | Command | Stored |
| --- | --- | --- | --- | --- |
| **Brillo** (brightness) | 128 | 0–255 | `SET_LED:BRIGHTNESS,value` | EEPROM, on every change |
| **Color** of all LEDs | Off | RGB 0–255 | `SET_LED:ALL,r,g,b` | EEPROM |
| **Color** of some LEDs | Off | RGB 0–255 | `SET_LED:index,r,g,b` and `SET_LED:RANGE,start,end,r,g,b`, then `SET_LED:SAVE` | EEPROM, after `SAVE` |

The strip has 30 LEDs, numbered 0 to 29.

## App only

| Setting | Where | Stored |
| --- | --- | --- |
| **Tema claro** / **Tema oscuro** (light or dark theme) | **Configuración** | App (`theme`) |
| Last port, to connect again | Connection screen | App (`lotech_autoconnect_port`). Cleared by **Desconectar**. |

The app also keeps the current batch and the last 10 finished ones (`pill-tracking-storage`) and the alarm history (`lotech-alarms`).

## Commands with no setting in the app

| Command | Default | Effect | Stored |
| --- | --- | --- | --- |
| `MODE:AUTO`, `MODE:MANUAL` | Manual after every start | The mode | No |
| `RESTRICTIONS:ON`, `RESTRICTIONS:OFF` | On | The protections. **Desactivar…** in **Manual** sends `OFF`. Auto turns them on. | No |
| `RESET:SETTINGS` | – | Restores the defaults of the times, the wheel, the batch size, the speeds, the sensor distances and the lights. Not the longest running times or the scale. | EEPROM |

See [Serial protocol](./serial-protocol) for every command.

## Fixed in the firmware

These are in `controller/src/config.h` and change only by editing it and [loading the firmware](../maintenance/assembly#firmware-upload).

| Constant | Value | Meaning |
| --- | --- | --- |
| `STEPS_PER_REVOLUTION` | 1600 | Steps per motor turn, 200 × 1/8 microstepping |
| `ELEVATOR_ACCELERATION` | 500 | steps/s² (defined, but the elevator moves at constant speed) |
| `DOSING_ACCELERATION` | 800 | steps/s² for the wheel |
| `DOSING_MAX_SPEED` | 2000 | steps/s, the wheel's top speed when dosing |
| `ELEVATOR_MIN_SPEED`, `ELEVATOR_MAX_SPEED` | 100, 2000 | steps/s |
| `WHEEL_DIVISIONS_MAX` | 128 | 64 slots |
| `LOT_SIZE_MAX` | 200 | Pills per batch in the firmware |
| `LED_STRIP_COUNT` | 30 | LEDs |
| `HEARTBEAT_INTERVAL` | 5000 | ms between `HB:` messages |
| Elevator hysteresis | 20 mm | In `hardware.cpp`. Distance the elevator must move away from an end to leave it. |
| Tare time limit | 2000 ms | In `hardware.h` |
