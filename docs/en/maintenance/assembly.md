# Assembly and parts

The machine was designed and built by [Lotec](https://www.instagram.com/lotec.t4/). The design is their intellectual property, so please ask them before you copy or build it.

This page lists the parts that the code and its libraries need, and how to load the firmware. For where each part connects, see [Boards and wiring](../reference/wiring) and [Hardware](../reference/hardware).

::: danger
The grinder uses mains voltage, and the emergency button must cut power to everything that moves. Have the power wiring done or checked by someone qualified. See [Safety](../guide/safety).
:::

## Parts list {#parts}

**Source** says where each fact comes from: the firmware (`controller/src/config.h` and the code), its libraries (`controller/platformio.ini`), or the [Hardware](../reference/hardware) page. Anything else is marked *to confirm*.

### Electronics

| Part | Qty | Source | Notes |
| --- | --- | --- | --- |
| Arduino Mega 2560 | 1 | `platformio.ini` (`megaatmega2560`) | Plus its USB cable to the computer |
| Stepper motor driver, STEP/DIR | 2 | Code (AccelStepper in driver mode) | TMC2208, per Hardware. One for the elevator, one for the dosing wheel. |
| Stepper motor | 2 | Code | NEMA 17, per Hardware. The firmware assumes 200 steps per turn with 1/8 microstepping (1600 steps). |
| Relay module | 1 | Code (pin 12) | Switches the grinder. Must be on when its input is `HIGH`. Rating to confirm. |
| Grinder (AC motor and blade) | 1 | Hardware | Model and power to confirm |
| Solenoid, 12 V | 2 | Code (pins 10 and 11) | Pill pusher and cap pusher. Stroke and force to confirm. |
| MOSFET driver for each solenoid | 2 | Hardware | Model to confirm |
| Flyback diode, one per solenoid | 2 | Hardware | Model to confirm |
| Load cell | 1 | Code | Capacity to confirm |
| HX711 load cell amplifier | 1 | `bogde/HX711` | |
| VL53L0X distance sensor | 1 | `adafruit/Adafruit_VL53L0X` | I²C, mounted above the elevator |
| OLED display, 0.96", 128×64, SPI, SSD1306 | 1 | `adafruit/Adafruit SSD1306`, `config.h` | |
| WS2812B LED strip, 30 LEDs | 1 | `fastled/FastLED`, `config.h` | |
| 330 Ω resistor (LED data line) | 1 | `config.h` comment | |
| 1000 µF capacitor (across the LED supply) | 1 | `config.h` comment | Voltage rating to confirm |
| Start button, normally open | 1 | Code (pin 22) | Reported to the app, but does not start a batch |
| Emergency button | 1 | Code (pin 23), Hardware | A latching mushroom button with two normally closed contacts is recommended, see [Hardware](../reference/hardware#emergency-stop) |
| Contactor or safety relay for the emergency stop | 1 | Hardware (recommendation) | Not in the code. Model to confirm. |
| 12 V supply, 6 A | 1 | Hardware | |
| LM2596 converter to 5 V | 1 | Hardware | |
| 5 V supply for the LEDs, 2 A or more | 1 | `config.h` comment | Or size the converter for it |
| Jar sensor and pill sensor | 0 | Code (pins 24 and 25, reserved) | Not used by the firmware |

### Mechanical parts and supplies

None of these are in the code. All to confirm with Lotec.

| Part | Qty | Notes |
| --- | --- | --- |
| Frame and cover | to confirm | The simulator draws the cover from a photo of Lotec's QC \| 20. Its measurements are approximate. |
| Dosing wheel and hopper | to confirm | Its number of slots goes in **Compartimentos de la rueda**, see [Calibration](./calibration#wheel-slots) |
| Elevator mechanism | to confirm | |
| Scale plate and transfer path | to confirm | |
| Jars and caps | to confirm | |
| Fuses, mains cable, switch, terminals | to confirm | |
| Wiring, connectors, screws | to confirm | |

## Firmware libraries

PlatformIO downloads these when it builds. Versions are the minimums in `platformio.ini`.

| Library | Version | Used for |
| --- | --- | --- |
| `waspinator/AccelStepper` | ^1.64 | Both stepper motors |
| `bogde/HX711` | ^0.7.5 | Scale |
| `adafruit/Adafruit SSD1306` | ^2.5.7 | Display |
| `adafruit/Adafruit GFX Library` | ^1.11.9 | Display |
| `adafruit/Adafruit_VL53L0X` | ^1.2.4 | Distance sensor |
| `fastled/FastLED` | ^3.10.3 | LED strip |

## Load the firmware {#firmware-upload}

You need [PlatformIO](https://platformio.org/): either PlatformIO Core on the command line, or the PlatformIO extension for VS Code. You also need a copy of the repository.

1. Close the Lotech app, or press **Desconectar** (disconnect). Only one program can use the port.
2. Connect the Arduino by USB.
3. Build and upload:

   ```bash
   git clone https://github.com/JoaquinCicetti/lotech.git
   cd lotech/controller
   pio run                    # build
   pio run --target upload    # build and upload
   ```

   `platformio.ini` sets the port to `/dev/cu.usbmodem*`, which suits macOS. On Windows or Linux, give your own port, for example `pio run --target upload --upload-port COM3`. `pio device list` shows the ports.

4. Watch the controller start:

   ```bash
   pio device monitor --baud 115200
   ```

   On Windows or Linux, add `--port COM3` or your port. Look for:

   | Line | Meaning |
   | --- | --- |
   | `PROX:INIT_OK` | The distance sensor answered. `PROX:INIT_FAIL` means it did not. |
   | `LOADCELL:INIT_OK` | The scale's amplifier answered. Then `LOADCELL:TARED`. |
   | `SETTINGS:RESTORED` | The saved settings were loaded. `SETTINGS:USING_DEFAULTS` means there were none, or they were not valid. |
   | `LOTECH Controller v1.0` | Setup is done. The firmware always prints this version. |
   | `EMERGENCY:INITIAL_STATE:NOT_PRESSED` | The emergency button is released |

5. Close the monitor, open the app and connect.
6. In **Configuración**, set **Compartimentos de la rueda** once, and check the other settings. See [Settings](../reference/settings).
7. Run the tests in [Firmware](../reference/firmware) with the grinder unplugged.

The firmware always starts in **Manual**, with the protections on.

::: warning
The firmware fixes in the current release have not been tested on the machine yet. Follow the test list in [Firmware](../reference/firmware) before using it in production.
:::

## Before the first power-up

Follow the checklist in [Hardware](../reference/hardware#before-the-first-power-up) and the [first power-up steps](../guide/safety#first-power-up) in Safety.
