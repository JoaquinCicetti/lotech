<script setup>
import { withBase } from 'vitepress'
</script>

# Serial protocol

Plain text over USB at **115200 baud**. Commands end in `\n`, and the controller's lines in `\r\n`. You can type commands in the app's console (**Registro**), including in the <a :href="withBase('/simulator/')" target="_self">simulator</a>, which does not have `RELAY_TEST`, `DOSING_STEPS` or `RECOVER_STATE`. During a batch the console only accepts queries, `PAUSE`, `STOP` and `EMERGENCY_STOP`.

## A batch of one pill

```mermaid
sequenceDiagram
  participant App
  participant C as Controller
  App->>C: STATUS
  C-->>App: STATUS:MODE:MANUAL,STATE:INICIO,PILLS:0,PAUSED:0,EMERGENCY:0
  App->>C: GET:DELAYS, GET:DOSING, GET:ELEVATOR, GET:TIMEOUTS
  C-->>App: The current settings
  App->>C: MODE:AUTO
  C-->>App: MODE:AUTO
  App->>C: SET_DOSING:42,1,800
  C-->>App: DOSING:UPDATED
  App->>C: START
  C-->>App: AUTO:STARTED
  C-->>App: STATE:ASCENSOR
  loop Once per pill
    C-->>App: STATE:DOSIF
    C-->>App: STATE:PESAJE
    C-->>App: WEIGHT:1.0020 g
    C-->>App: STATE:TRASPASO
    C-->>App: PILLS:1/1
  end
  C-->>App: STATE:MOLIENDA, DESCARGA, CIERRE, RETIRO
  C-->>App: CYCLE:COMPLETE
  App->>C: RESET
  C-->>App: SYSTEM:RESET_COMPLETE
```

Meanwhile the controller sends `HB:` every 5 seconds.

## Commands

### Batch control (auto mode)

| Command | Effect |
| --- | --- |
| `MODE:AUTO`, `MODE:MANUAL` | Changes mode, which stops anything that was moving. Manual also pauses a batch in progress. Auto turns the safety checks on. |
| `START` | Starts a batch |
| `PAUSE`, `RESUME` | Stops the hardware, then runs the current stage again from its beginning. A dose already started is only finished. Outside a batch, `PAUSE` stops nothing, although it answers `AUTO:PAUSED`. |
| `STOP` | Stops everything, clears the count and goes back to `INICIO` |
| `EMERGENCY_STOP` | Stops everything, clears the count and goes back to `INICIO`. Works in any mode. |
| `RESET` | Clears errors, emergencies and pauses, and goes back to `INICIO`. Works in any mode. Refused while the emergency button is pressed. |
| `CLEAR_STATE` | Goes back to `INICIO` without clearing an emergency |
| `RECOVER_STATE` | Do not use. It is unfinished: it jumps to `INICIO` without stopping what is running or clearing a pause. |

### Moving parts

During an emergency the controller refuses every command that moves or powers something, and `RESUME`.

Except where noted, these also work in auto mode, most with a `WARNING:MANUAL_CMD_IN_AUTO`. Do not send them during a batch.

| Command | Effect |
| --- | --- |
| `ELEVATOR_UP`, `ELEVATOR_DOWN`, `ELEVATOR_STOP` | Elevator. It cannot go down while the grinder runs. |
| `HOME` | Lowers the elevator |
| `DISPENSE_ONE` | Turns the wheel one slot (manual mode only) |
| `DOSING_STEPS:n` | Turns the wheel `n` steps (manual mode only) |
| `DOSING_FWD`, `DOSING_BWD`, `DOSING_STOP` | Turns the wheel continuously |
| `TRANSFER_OPEN`, `TRANSFER_CLOSE` | Transfer solenoid |
| `CAP_PUSH`, `CAP_RETRACT` | Cap solenoid |
| `GRINDER_ON`, `GRINDER_OFF` | Grinder. `GRINDER_ON` is ignored in auto mode. |
| `RELAY_TEST` | Runs the grinder for 0.6 s to check the relay (manual mode only, with the same checks as `GRINDER_ON`). Blocks everything else meanwhile, **including the emergency button**. |
| `LOADCELL_TEST`, `LOADCELL_TARE` | Reads or zeroes the scale. Zeroing is refused while the grinder or a solenoid is on. |
| `RESTRICTIONS:ON`, `RESTRICTIONS:OFF` | Safety checks. They cannot be turned off in auto mode. |

### Settings

Settings are saved to EEPROM, except LED colours set by index or range, which need `SET_LED:SAVE`.

| Command | Values |
| --- | --- |
| `SET_DELAYS:settle:1500,weight:2000,…` | Milliseconds. Keys: `settle`, `weight`, `transfer`, `grind`, `cap`, `elevUp`, `elevDown`. You can send only some of them. |
| `SET_DOSING:42,10,800` | Wheel divisions (1 to 128), batch size (1 to 200), and motor speed in steps/s (optional). The speed only affects continuous turning. |
| `SET_PROXIMITY:300,100` | Sensor distance in mm with the elevator at the **bottom**, then at the **top** |
| `SET_ELEVATOR:speed:800` | Steps/s, from 100 to 2000 |
| `SET_TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` | Longest running times in milliseconds. 0 removes the limit, so do not send it. |
| `SET_LOADCELL:2280,0.05` | Calibration factor, then the smallest change to report in grams |
| `SET_LED:ALL,r,g,b` | Also `SET_LED:index,r,g,b`, `RANGE,start,end,r,g,b`, `BRIGHTNESS,value`, `CLEAR` and `SAVE` |
| `RESET:SETTINGS` | Restores the defaults, except the longest running times and the scale's settings |

::: tip Wheel divisions
The controller expects **twice** the number of slots in the wheel, so a 21-slot wheel is `42`. The app does this conversion for you.
:::

### Queries

| Command | Answer |
| --- | --- |
| `STATUS` | `STATUS:MODE:AUTO,STATE:INICIO,PILLS:0,PAUSED:0,EMERGENCY:0`. Older firmware does not send the last two. |
| `GET:DELAYS` | `DELAYS:settle:1500,weight:2000,…` |
| `GET:DOSING` | `DOSING:divisions:42,lot_size:10,motor_speed:800` |
| `GET:ELEVATOR` | `ELEVATOR:speed:800,min_speed:100,max_speed:2000` |
| `GET:TIMEOUTS` | `TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` |

There is no query for the sensor distances, the scale or the lights.

## Messages from the controller

| Message | Meaning |
| --- | --- |
| `STATE:PESAJE` | The [stage](../guide/how-it-works) changed |
| `PROGRESS:PESAJE,2000` | Expected length of the stage in milliseconds |
| `PILLS:3/10` | Pills done and batch size |
| `WEIGHT:1.0020 g` | Weight. Sent every 200 ms while weighing and every second in manual mode. While weighing there is also a longer form, `WEIGHT:1.0020g STABLE:NO …`. |
| `PROX:103,POS:UP` | Distance to the elevator in mm, and `UP`, `MID` or `DOWN`. Sent when it changes. |
| `DOSING:FWD`, `DOSING:STOPPED` | Wheel movement |
| `GRINDER:ON`, `TRANSFER:OPEN`, `CAP:PUSHED` | Actuator state. The opposites are `OFF`, `CLOSED` and `RETRACTED`. |
| `MODE:MANUAL`, `RESTRICTIONS:ENABLED` | The mode or the safety checks changed. The opposites are `AUTO` and `DISABLED`. |
| `PAUSED:1`, `PAUSED:0` | The batch was paused or resumed |
| `HB:INICIO,15100,R:ON` | Heartbeat every 5 s: stage, uptime in milliseconds, safety checks |
| `CYCLE:COMPLETE` | The batch finished |
| `EMERGENCY:BUTTON_PRESSED`, `EMERGENCY:BUTTON_RELEASED` | The emergency button. Releasing it does not end the emergency, although `EMERGENCY:DEACTIVATED` follows. |
| `EMERGENCY:STOPPED` | Answer to `EMERGENCY_STOP` |
| `SYSTEM:RESET_COMPLETE` | Answer to `RESET` |
| `LOTECH Controller v1.0` | The controller started. Any batch was lost. |
| `ERROR:…`, `WARNING:…` | Shown to the operator, with a few exceptions |
| `DEBUG:…`, `ENTRY:…` | Diagnostics. Safe to ignore. |

New messages may be added, so ignore any line you do not recognise.
