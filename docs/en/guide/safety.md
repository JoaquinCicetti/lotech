# Safety

Lotech is a prototype, not a certified medical or pharmaceutical device. Read this page before you run the machine, open it or change its settings.

::: danger The software is not a safety system
The checks in the firmware and the app make mistakes less likely. They do not replace guards, fuses, a lockout procedure, or an emergency stop that cuts power.
:::

## Hazards

| Part | Hazard | When |
| --- | --- | --- |
| Grinder | A blade driven by a mains (AC) motor. Cuts and entanglement. | In the **Molienda** (grind) stage, or in **Manual** after **Encender** (turn on). It keeps spinning for a moment after it is switched off. |
| Mains wiring | Electric shock. The grinder runs on mains voltage, switched by a relay. | Whenever the machine is plugged in, even if the app says the grinder is off |
| Elevator | Crushing and pinch points between the moving platform, the jar and the frame | In the **Ascensor** (lift) and **Descarga** (lower) stages, and in **Manual** while **Subir** or **Bajar** is held |
| Dosing wheel | Pinch point between the wheel and its housing | In every **Dosif** (dose) stage, and while **Girar** (turn) or **1 pastilla** is used |
| Solenoids | Sudden push of the pill pusher and the cap pusher | In **Traspaso** (transfer) and **Cierre** (cap), and in **Manual** |
| 12 V supply and drivers | Hot parts, short circuits | Whenever the machine is powered |

A batch moves the machine without asking again: it starts as soon as you confirm **Iniciar lote** (start batch), and **Reanudar** (resume) moves it at once. Choosing **Continuar lote** (continue batch) when switching to **Auto** can also make it move. See [The stages of a batch](./how-it-works).

## What the software protects

These come from the firmware. [How it works](./how-it-works#safety-checks) describes them in detail.

- The grinder starts only with the elevator at the top, and stops if the elevator leaves the top.
- The elevator cannot go down while the grinder runs.
- The elevator stops at both ends of its travel, and a batch stops with an error if it does not arrive in time.
- The grinder and both solenoids turn off at a maximum running time: 30 s for the grinder and 10 s for each solenoid by default. See [Settings](../reference/settings).
- The emergency button on pin 23 stops everything, and nothing moves again until it is released and someone presses **Restablecer** (reset).
- Auto mode always turns the protections on. The app asks for confirmation before turning them off in **Manual**.
- Before a batch, the app asks the operator to confirm that there is an empty jar, pills in the wheel, and no hands or tools inside.

## What it does NOT protect

::: danger
- **The emergency button is only a software input today.** If its wire breaks or the firmware hangs, it does nothing and the grinder can keep running. It must be wired to cut power, see [Emergency stop wiring](#emergency-stop-wiring).
- **PARAR TODO is not an emergency stop.** It is a message sent over USB. If the cable, the computer or the app fails, it does not arrive.
- **Disconnecting the app does not stop the machine.** A batch carries on by itself.
- **The protections trust the distance sensor.** If it fails, the controller may keep an old position such as "at the top".
- **With the protections off, nothing stops the motors at their ends**, and the grinder can start with the blade exposed.
- **`RELAY_TEST` blocks the emergency button** while it runs (0.6 s).
- **The dosing wheel has no maximum running time.**
- **There are no guards or interlocks in the code.** Nothing detects an open cover or a hand inside.
:::

The firmware fixes in the current release have not been tested on the machine yet. See [Firmware](../reference/firmware) for the list of tests and the known issues.

## Emergency stop wiring {#emergency-stop-wiring}

::: danger Required before production use
Wire the emergency button so that it cuts power to everything that moves: the grinder's mains and the 12 V to the motor drivers and solenoids. Use normally closed contacts, so that a broken wire has the same effect as pressing the button.
:::

[Hardware](../reference/hardware#emergency-stop) has the recommended wiring and the firmware change that a normally closed contact needs. Have it done and checked by someone qualified.

## Before maintenance: lockout {#lockout}

Do this before you open the machine, clear a jam, clean it or adjust anything mechanical.

1. Stop any batch. Press **PARAR TODO**, then press the emergency button.
2. Wait until everything is still, including the grinder blade.
3. Unplug the machine from mains. Switching off the relay from the app is not enough.
4. Disconnect the 12 V supply, so the motors and solenoids cannot move.
5. Keep the plug with you, or lock or tag it, so that nobody plugs it back in while you work.
6. Check that nothing moves: the grinder does not start and the elevator does not move when you try from the app.

Working with the machine powered is only for adjustments that need it, such as [calibration](../maintenance/calibration). Then use **Manual**, keep the protections on, keep the grinder unplugged when you do not need it, and keep hands out of the elevator and the wheel while a button is held.

## First power-up {#first-power-up}

Follow the checklist in [Hardware](../reference/hardware#before-the-first-power-up), and:

1. Start with the grinder unplugged from mains and the scale empty. The controller sets the scale to zero when it starts.
2. Check that nothing moves when the Arduino starts. The firmware starts in **Manual** with the protections on.
3. Check that the relay stays off. Some relay modules turn on when their input is low, and would start the grinder.
4. Press the emergency button and check that everything stops and that **Restablecer** is refused until you release it.
5. Move each part by hand in **Manual**: elevator, wheel, pill pusher, cap pusher. Check that the elevator stops at both ends by itself.
6. Run a batch with the grinder still unplugged.
7. Only then plug in the grinder, and run the tests in [Firmware](../reference/firmware) that need it.

## Related pages

- [Troubleshooting](./troubleshooting)
- [Cleaning and care](../maintenance/cleaning)
- [Hardware](../reference/hardware)
