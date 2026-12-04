# How the machine works

A batch moves through nine stages. The middle three repeat once for every pill.

```
INICIO → ASCENSOR → DOSIF → PESAJE → TRASPASO → MOLIENDA → DESCARGA → CIERRE → RETIRO
                      ↑___________________|
                       until the batch is full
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

- **The elevator does not arrive in time** (4 s by default). The controller stops everything, goes to `ERROR` and waits for a reset.
- **The weight never settles.** The controller sends a warning and carries on.
- **The emergency button is pressed.** Everything stops. Releasing the button does not restart anything: the controller stays blocked until it gets a reset.

## Safety checks

- The grinder only runs with the elevator at the top.
- The elevator stops at both ends of its travel.
- The solenoids and the grinder have a maximum running time, so they cannot overheat if a command is lost.

In manual mode these checks can be turned off for maintenance. Auto mode always turns them back on.

::: warning
Lotech is a prototype, not a certified medical or pharmaceutical device. These checks are software. They do not replace guards, fuses or an emergency stop that cuts power.
:::
