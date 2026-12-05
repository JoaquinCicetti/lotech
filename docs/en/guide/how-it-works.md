# How the machine works

::: tip See it move
The [cycle explorer](./cycle-explorer) shows each stage in an interactive diagram, the path of one pill to scale, and how long a batch takes.
:::

A batch moves through nine stages. Dosing, weighing and transferring repeat once for every pill.

```mermaid
stateDiagram-v2
  [*] --> INICIO
  INICIO --> ASCENSOR: start
  ASCENSOR --> DOSIF: jar at the top
  state "Once per pill" as pill {
    DOSIF --> PESAJE: pill settled
    PESAJE --> TRASPASO: weighed
    TRASPASO --> DOSIF: more pills
  }
  TRASPASO --> MOLIENDA: batch full
  MOLIENDA --> DESCARGA: ground
  DESCARGA --> CIERRE: jar at the bottom
  CIERRE --> RETIRO: capped
  RETIRO --> INICIO: reset
```

| Stage | What happens | Ends when |
| --- | --- | --- |
| `INICIO` Start | Waits for the app | Start is pressed |
| `ASCENSOR` Lift | The elevator raises the jar | The sensor sees it at the top |
| `DOSIF` Dose | The wheel turns one slot and drops a pill on the scale | The turn finishes and 1.5 s pass |
| `PESAJE` Weigh | The load cell weighs the pill | The weight is stable, or 2 s pass |
| `TRASPASO` Transfer | A solenoid pushes the pill off the scale | 1.2 s pass |
| `MOLIENDA` Grind | The grinder runs | 5 s pass |
| `DESCARGA` Lower | The elevator lowers the jar | The sensor sees it at the bottom |
| `CIERRE` Cap | A solenoid presses the cap on | 2.5 s pass |
| `RETIRO` Remove | Waits for someone to take the jar | Reset is pressed |

These times are the defaults, and all of them can be changed from the app.

## When something goes wrong

```mermaid
flowchart LR
  batch["Batch running"]
  paused["Paused"]
  error["ERROR"]
  emergency["Emergency"]
  start["INICIO"]

  batch -->|"pause, or switch to Manual"| paused
  paused -->|resume| batch
  batch -->|"elevator late or out of place"| error
  batch -->|"emergency button"| emergency
  paused -->|cancel| start
  batch -->|"cancel or PARAR TODO"| start
  error -->|reset| start
  emergency -->|"release the button, then reset"| start
```

- **The elevator does not arrive in time** (4 s by default), or is not at the top when a pill is transferred or ground. The controller stops everything, goes to `ERROR` and waits for a reset.
- **The weight never settles.** The controller sends a warning and carries on.
- **The emergency button is pressed**, also during a pause. Everything stops, and nothing can be moved from the app or by command. Releasing the button does not restart anything: the controller stays blocked until it gets a reset, and it refuses the reset while the button is pressed.
- **The batch is paused, or someone switches to Manual.** Everything stops. Resuming repeats the current stage from its beginning, except that a dose already started is only finished, so no second pill drops. If you moved the elevator in between, put it back before resuming. If you turned the wheel, cancel the batch instead.

A reset never moves the machine, and always ends the batch.

## Safety checks

- The grinder only starts with the elevator at the top, and stops if the sensor sees it leave.
- The elevator cannot be lowered while the grinder runs.
- The elevator stops at both ends of its travel.
- The solenoids and the grinder have a maximum running time, so they turn off even if a command is lost.

In manual mode these checks can be turned off for maintenance, including the maximum running times. The emergency button still works. Auto mode always turns them back on.

### What they do not cover

- They trust the distance sensor. If it stops answering, the controller keeps its last position, which may be "at the top". Check that the position on the screen is right before every session.
- The dosing wheel has no maximum running time. If the connection fails while you hold **Girar**, it keeps turning until you press the emergency button. With the protections off, the same is true of every part.
- Nothing checks that a pill dropped. An empty slot is counted as a pill, although the report shows its weight as about 0 g.
- In the firmware, the emergency button is a signal that it reads about 20 times per second. While the scale is zeroed, which happens after almost every pill, or settings are saved, a stop can be up to about a second late. If its wire breaks or the firmware hangs, it does nothing. That is why the button must also cut the power, see [Emergency stop](../reference/hardware#emergency-stop).

::: warning
Lotech is a prototype, not a certified medical or pharmaceutical device. These checks are software. They do not replace guards, fuses or an emergency stop that cuts power.
:::
