# Calibration

Three things need setting up for each machine: the scale, the dosing wheel and the elevator's end positions. Do them after assembly, after replacing a part, and whenever the weights or the movements look wrong.

All of them use **Manual** mode and the **Configuración** (settings) panel. Settings are locked while a batch runs. See [Settings](../reference/settings) for every value and its range.

::: warning
Calibration needs the machine powered. Keep the grinder unplugged from mains unless a step needs it, keep the protections on, and keep hands out of the elevator and the wheel while a button is held. See [Safety](../guide/safety).
:::

## Scale {#scale}

The weight is the load cell's signal divided by the **Factor de calibración** (calibration factor), after subtracting the zero (tare). The app shows the result as the controller sends it, without changing it.

### Zero (tare) {#tare}

The controller sets the scale to zero:

- when it starts, so **switch the machine on with the scale empty**;
- after every pill in a batch except the last;
- when you press **Poner en cero** (set to zero) under **Balanza** (scale) in **Manual**, which sends `LOADCELL_TARE`.

To zero it by hand:

1. Switch to **Manual**.
2. Make sure the scale is empty and still.
3. Press **Poner en cero**.
4. In **Registro** (log), check for `LOADCELL:TARED`.

| Message in **Registro** | Meaning |
| --- | --- |
| `LOADCELL:TARED` | Done |
| `ERROR:TARE_BLOCKED_PARTS_ON` | Refused, because the grinder or a solenoid was on. Turn them off and try again. |
| `LOADCELL:TARE_NOT_READY` | The amplifier (HX711) did not answer. Check its wiring. |
| `LOADCELL:TARE_TIMEOUT` | It took more than 2 s. Check its wiring. |

### Calibration factor {#calibration-factor}

You need an object whose weight you know, ideally close to the weight of your pills. Which reference weights to use is to confirm with Lotec.

1. **Make sure the controller uses the factor on the screen.** The controller cannot report its factor, so the app may show a different one. In **Configuración**, under **Balanza**, change **Factor de calibración** to another value and back. Each change sends both the factor and **Cambio mínimo** (smallest change) with `SET_LOADCELL:factor,change`, and the controller answers `LOADCELL:CALIBRATION_SET:` with the value.
2. Switch to **Manual**, empty the scale and press **Poner en cero**.
3. Put the reference object on the scale and wait until it is still.
4. Read the weight under the readings on the right. In **Manual** the controller sends it every second. You can also type `LOADCELL_TEST` in **Registro**, which answers `WEIGHT:` with two decimals.
5. Work out the new factor:

   *new factor = current factor × weight read ÷ real weight*

   For example, if the factor is 2280 and a 20 g weight reads 19 g, the new factor is 2280 × 19 ÷ 20 = 2166.
6. Enter it in **Factor de calibración**. The app accepts 100 to 10 000.
7. Remove the object, press **Poner en cero** and repeat from step 3 to check.

The default factor is 2280, in both the app and the firmware. It is saved in the controller's EEPROM and restored after a restart.

::: tip If the weight goes down when you add something
The load cell's signal wires are swapped. See [Hardware](../reference/hardware#load-cell).
:::

### Smallest change {#smallest-change}

**Cambio mínimo** makes the controller ignore changes smaller than this value. The default is 0.05 g, and the app accepts 0.001 to 1 g. A larger value gives a steadier number but hides small differences. For light pills, lower it.

## Dosing wheel {#wheel}

### Slots {#wheel-slots}

Set **Compartimentos de la rueda** (wheel slots), under **Rueda dosificadora** (dosing wheel), to the number of slots on the installed wheel. Count them. The app accepts 1 to 64.

The app sends twice this number to the controller (`SET_DOSING:divisions,batch,speed`). The controller then turns the wheel this many steps for each pill:

*steps per slot = 1600 ÷ slots*, rounded down

1600 steps is one turn of the motor at 1/8 microstepping, which the driver wiring has to select. See [Hardware](../reference/hardware#motors).

| Slots | Steps per slot | Steps lost per turn |
| --- | --- | --- |
| 10 | 160 | 0 |
| 16 | 100 | 0 |
| 20 | 80 | 0 |
| 21 | 76 | 4 |
| 32 | 50 | 0 |

When 1600 does not divide evenly, the wheel falls a little behind on each turn. This is a [known issue](../reference/firmware#known-issues).

::: warning Set it once after a firmware update
Boards set up by older firmware may have saved the wrong number of slots. Set **Compartimentos de la rueda** once after uploading the current firmware.
:::

### Check the wheel {#check-the-wheel}

1. Switch to **Manual**.
2. Line up a slot with the drop point. In **Registro** you can type `DOSING_STEPS:n` to turn the wheel `n` steps, negative to go back.
3. Press **1 pastilla** (one pill). **Registro** shows `DOSING:STEPS:` with the steps used.
4. The next slot must stop at the same place. Press it as many times as there are slots, and check that the wheel has made exactly one turn.

**Velocidad** (speed) under **Rueda dosificadora** only affects continuous turning, with **Girar** (turn). The app sends it as rad/s × 400 steps/s.

## Elevator {#elevator}

The distance sensor sits above the elevator, so a **smaller** distance means **higher**. The controller takes the elevator as:

- **at the top** when the distance is at most **Distancia con el elevador arriba** (distance with the elevator up), 100 mm by default;
- **at the bottom** when the distance is at least **Distancia con el elevador abajo** (distance with the elevator down), 300 mm by default.

Once at an end, the elevator has to move 20 mm away before it counts as having left. The app accepts 50 to 120 mm for the top and 121 to 400 mm for the bottom. Both are sent together, with `SET_PROXIMITY:bottom,top`, so changing one also sends the other.

### Measure the end positions {#measure}

1. Switch to **Manual**, with the protections on and the grinder unplugged.
2. Open **Registro**. Every time the distance changes by more than 5 mm, the controller sends `PROX:distance,POS:position`, where the position is `UP`, `MID` or `DOWN`.
3. Hold **Bajar** (down) until the elevator is at its lowest working position. Note the distance.
4. Hold **Subir** (up) until it is at its highest working position, with a jar in place. Note the distance.
5. In **Configuración**, under **Elevador**, set **Distancia con el elevador arriba** a little above the top distance, and **Distancia con el elevador abajo** a little below the bottom distance. How much margin to leave is to confirm on the machine.

If the elevator stops before reaching a position in step 3 or 4, it reached the current limit or its time limit. Change the limit and repeat.

### Time limits {#time-limits}

**Tiempo máximo de subida** and **Tiempo máximo de bajada** (longest time up and down), 4000 ms by default, are how long the elevator may take. If it does not arrive in time, a batch stops with *El elevador no llegó arriba* or *abajo*. Time a full travel at the configured **Velocidad** and leave a margin.

### Check the elevator {#check-the-elevator}

1. In **Manual**, hold **Subir**. The elevator stops by itself at the top, and **Registro** shows `POS:UP`.
2. Hold **Bajar**. It stops by itself at the bottom, with `POS:DOWN`.
3. Run a batch with the grinder unplugged. It must reach **Molienda** (grind) and finish without an elevator error.

## After calibrating

- Run one batch with the grinder unplugged and check the report.
- Write down the values. The controller cannot report the calibration factor or the sensor distances, so a note is the only way to restore them on another computer.
