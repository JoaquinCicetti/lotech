<script setup>
import { withBase } from 'vitepress'
</script>

# Serial protocol

Plain text over USB at **115200 baud**. Each message is one line ending in `\n`. You can type these commands in the app's console, including in the <a :href="withBase('/simulator/')" target="_self">simulator</a>.

## Commands

### Batch control (auto mode)

| Command | Effect |
| --- | --- |
| `MODE:AUTO`, `MODE:MANUAL` | Changes mode. Manual stops all hardware. Auto turns the safety checks on. |
| `START` | Starts a batch |
| `PAUSE`, `RESUME` | Stops the hardware, then runs the current stage again from its beginning |
| `STOP` | Goes back to `INICIO` |
| `EMERGENCY_STOP` | Stops everything, clears the count and goes back to `INICIO`. Works in any mode. |
| `RESET` | Clears errors and emergencies and goes back to `INICIO`. Works in any mode. |

### Moving parts

| Command | Effect |
| --- | --- |
| `ELEVATOR_UP`, `ELEVATOR_DOWN`, `ELEVATOR_STOP` | Elevator |
| `HOME` | Lowers the elevator |
| `DISPENSE_ONE` | Turns the wheel one slot (manual mode only) |
| `DOSING_FWD`, `DOSING_BWD`, `DOSING_STOP` | Turns the wheel continuously |
| `TRANSFER_OPEN`, `TRANSFER_CLOSE` | Transfer solenoid |
| `CAP_PUSH`, `CAP_RETRACT` | Cap solenoid |
| `GRINDER_ON`, `GRINDER_OFF` | Grinder. `GRINDER_ON` is ignored in auto mode. |
| `LOADCELL_TEST`, `LOADCELL_TARE` | Reads or zeroes the scale |
| `RESTRICTIONS:ON`, `RESTRICTIONS:OFF` | Safety checks. They cannot be turned off in auto mode. |

### Settings

Settings are saved to EEPROM.

| Command | Values |
| --- | --- |
| `SET_DELAYS:settle:1500,weight:2000,…` | Milliseconds. Keys: `settle`, `weight`, `transfer`, `grind`, `cap`, `elevUp`, `elevDown`. You can send only some of them. |
| `SET_DOSING:42,10,800` | Wheel divisions, batch size, motor speed in steps/s (optional) |
| `SET_PROXIMITY:300,100` | Sensor distance in mm with the elevator at the **bottom**, then at the **top** |
| `SET_ELEVATOR:speed:800` | Steps/s, from 100 to 2000 |
| `SET_TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` | Longest running times in milliseconds |
| `SET_LOADCELL:2280,0.05` | Calibration factor, then the smallest change to report in grams |
| `SET_LED:ALL,r,g,b` | Also `SET_LED:index,r,g,b`, `RANGE,start,end,r,g,b`, `BRIGHTNESS,value`, `CLEAR` and `SAVE` |
| `RESET:SETTINGS` | Restores the defaults |

::: tip Wheel divisions
The controller expects **twice** the number of slots in the wheel, so a 21-slot wheel is `42`. The app does this conversion for you.
:::

### Queries

| Command | Answer |
| --- | --- |
| `STATUS` | `STATUS:MODE:AUTO,STATE:INICIO,PILLS:0` |
| `GET:DELAYS` | `DELAYS:settle:1500,weight:2000,…` |
| `GET:DOSING` | `DOSING:divisions:42,lot_size:10,motor_speed:800` |
| `GET:ELEVATOR` | `ELEVATOR:speed:800,min_speed:100,max_speed:2000` |
| `GET:TIMEOUTS` | `TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` |

## Messages from the controller

| Message | Meaning |
| --- | --- |
| `STATE:PESAJE` | The [stage](../guide/how-it-works) changed |
| `PROGRESS:PESAJE,2000` | Expected length of the stage in milliseconds |
| `PILLS:3/10` | Pills done and batch size |
| `WEIGHT:1.0020 g` | Weight. Sent every 200 ms while weighing and every second in manual mode. |
| `PROX:103,POS:UP` | Distance to the elevator in mm, and `UP`, `MID` or `DOWN`. Sent when it changes. |
| `DOSING:FWD`, `DOSING:STOPPED` | Wheel movement |
| `GRINDER:ON`, `TRANSFER:OPEN`, `CAP:PUSHED` | Actuator state. The opposites are `OFF`, `CLOSED` and `RETRACTED`. |
| `HB:INICIO,15100,R:ON` | Heartbeat every 5 s: stage, uptime in milliseconds, safety checks |
| `CYCLE:COMPLETE` | The batch finished |
| `EMERGENCY:ACTIVATED` | The emergency button was pressed |
| `ERROR:…`, `WARNING:…` | Shown to the operator |
| `DEBUG:…`, `ENTRY:…` | Diagnostics. Safe to ignore. |

New messages may be added, so ignore any line you do not recognise.
