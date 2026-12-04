# Hardware and wiring

The machine was designed and built by [Lotec](https://www.instagram.com/lotec.t4/). The design is their intellectual property, so please ask them before you copy or build it.

::: danger
The grinder uses mains voltage. Have that part wired or checked by someone qualified, and unplug the machine before opening it.
:::

## Main parts

| Part | Used for |
| --- | --- |
| Arduino Mega 2560 | Controller |
| 2 NEMA 17 stepper motors with TMC2208 drivers | Elevator and dosing wheel |
| AC motor and relay module | Grinder |
| 2 solenoids (12 V) with MOSFETs | Moving the pill and pressing the cap |
| Load cell with HX711 amplifier | Weighing |
| VL53L0X distance sensor | Elevator position. It is mounted above, so a *smaller* distance means higher. |
| 0.96" OLED, 128×64, SPI | Status display |
| WS2812B strip, 30 LEDs | Lighting |
| 12 V 6 A supply and LM2596 converter | Power |

## Pins

Pins are defined in [`controller/src/config.h`](https://github.com/JoaquinCicetti/lotech/blob/main/controller/src/config.h), except the I²C and SPI pins, which are fixed by the board.

| Pin | Connects to |
| --- | --- |
| 3, 2 | Elevator driver STEP, DIR |
| 7, 6 | Elevator driver MS1, MS2 |
| 5, 4 | Dosing driver STEP, DIR |
| 9, 8 | Dosing driver MS1, MS2 |
| 10 | Transfer solenoid |
| 11 | Cap solenoid |
| 12 | Grinder relay |
| A0, A1 | HX711 DATA, SCK |
| 20, 21 | VL53L0X SDA, SCL |
| 22 | Start button. It is reported to the app but does not start a batch. |
| 23 | Emergency button |
| 24, 25 | Reserved for jar and pill sensors |
| 30, 31, 32 | OLED DC, CS, RESET |
| 51, 52 | OLED MOSI, SCK |
| 40 | LED strip data |

Buttons connect the pin to ground when pressed.

::: warning I²C pins
A comment in `config.h` mentions A4 and A5 for the distance sensor. Those are the I²C pins of an Arduino Uno. On the Mega 2560 they are 20 and 21.
:::

## Power

```
Mains ── 12 V supply ──┬── motor drivers
                       ├── solenoids
                       └── LM2596 (5 V) ── Arduino 5V pin, LED strip
```

- Join all the grounds.
- Connect regulated 5 V to the Arduino's **5V** pin. VIN has its own regulator and needs 7 V or more.
- The LED strip can draw 2 A, so size the 5 V supply for it or use a separate one.
- Put a flyback diode across each solenoid.
- For the LED strip, add a 330 Ω resistor in the data line and a 1000 µF capacitor across its power.

## Motors

The firmware counts 1600 steps per turn, which is 1/8 microstepping. Set MS1 and MS2 to match, and set each driver's current limit for your motor. Watterott has guides to the TMC2208's [pins](https://learn.watterott.com/silentstepstick/pinconfig/) and [current limit](https://learn.watterott.com/silentstepstick/faq/#how-to-set-the-stepper-motor-current).

## Load cell

![Load cell wired to an HX711 amplifier](/load-cell.png)

## Before the first power-up

- [ ] The pins match the table above
- [ ] All grounds are joined
- [ ] The converter's output measures 5 V *before* it is connected to the Arduino
- [ ] The driver current limits are set
- [ ] The solenoids have diodes
- [ ] The emergency button works in manual mode with the grinder unplugged
