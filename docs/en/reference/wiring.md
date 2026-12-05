---
outline: [2, 3]
aside: false
pageClass: lw-wiring-page
---

<script setup>
import WiringDiagram from '@theme/components/boards/WiringDiagram.vue'
import PartDetail from '@theme/components/boards/PartDetail.vue'
import PinTable from '@theme/components/boards/PinTable.vue'
import PowerRails from '@theme/components/boards/PowerRails.vue'
</script>

# Boards and wiring

The Arduino Mega 2560 controls everything: two stepper motors, two solenoids, the grinder's relay, the scale, the distance sensor, the buttons, the display and the LED strip. This page draws them connected to their pins. For the parts, the emergency stop and the first power-up, see [Hardware](./hardware).

::: danger Drawn from the code, not from the machine
The pins come from the firmware (`controller/src/config.h`, `hardware.cpp`, `main.cpp`). What the firmware does not say, such as the supplies, the modules or how the solenoids are switched, comes from [Hardware](./hardware) or has no source: it is **dashed** and marked **to confirm**. Check against the real machine before you wire anything. The grinder and the supply use mains voltage: have them wired or checked by someone qualified, with the machine unplugged.
:::

## Overview

<WiringDiagram />

- **Colours:** each subsystem has its own. The buttons above show or hide each one.
- **Solid line:** the connection comes from the firmware. **Dashed:** to confirm.
- **Flags** on a pin: `12V` and `5V` go to that supply; the ground symbol goes to the common ground. This keeps supply wires out of the drawing; they are in [Power](#power).
- **Red hatched area:** mains voltage.
- Pins 6 to 9 are defined for the drivers' MS1 and MS2, but the firmware does not use them: they show as short strokes.

## Stepper motors

Both motors use a driver with STEP and DIR inputs. The firmware assumes 1600 steps per turn (1/8 stepping) and does not drive MS1, MS2 or EN, so the wiring sets the microstepping and the enable. See [Hardware](./hardware) for the current limit.

### Elevator

<PartDetail group="elevator" />

### Dosing wheel

<PartDetail group="dosing" />

## Solenoids

The pin at `HIGH` turns the solenoid on. Something that handles 12 V sits between the pin and the solenoid; [Hardware](./hardware) says it is a MOSFET, but the exact module is to confirm.

<PartDetail group="solenoids" />

## Grinder

::: danger Mains voltage
The relay separates the Arduino's 5 V from the mains. Everything left of the relay, inside the hatched area, carries mains voltage. If the relay module turns on when its input is `LOW`, the grinder would start by itself: test it with the grinder unplugged.
:::

<PartDetail group="grinder" />

## Scale

<PartDetail group="weighing" />

## Distance sensor

<PartDetail group="distance" />

## Buttons

Today the emergency button is only a firmware input. [Hardware](./hardware) explains how to wire it so that it also cuts the power.

<PartDetail group="buttons" />

## Reserved sensors

Pins 24 and 25 are set up as inputs, but the firmware does not read them: it uses the value the app sends. No sensors are connected.

<PartDetail group="sensors" />

## OLED display

<PartDetail group="oled" />

## LED strip

<PartDetail group="leds" />

## USB

<PartDetail group="usb" />

## Power

Nothing in this section comes from the firmware: it comes from [Hardware](./hardware) and from the comments in `config.h` about the LED strip.

<PartDetail group="power" :table="false" />

<PowerRails />

<PinTable group="power" />

## Every Arduino pin

<PinTable group="mega" />

## What is still to confirm

- The model of the drivers (TMC2208), the motors (NEMA 17) and the supply (12 V, 6 A, with an LM2596): only [Hardware](./hardware) says so.
- Whether pins 6 to 9 have wires, and how MS1, MS2 and EN are set on each driver.
- Where the drivers' logic supply (VIO) comes from.
- Which module switches the solenoids, and whether they have diodes.
- The mains voltage, the earth, and that the grinder uses the relay's normally open contact.
- The supply voltage and source of the relay, the VL53L0X and the display.
- The pin order of the VL53L0X and the display: it changes from board to board.
- The colours of the load cell's wires.
