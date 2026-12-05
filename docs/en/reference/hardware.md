# Hardware and wiring

::: tip Interactive drawing
[Boards and wiring](./wiring) shows every board and every wire. Hover a wire to see which signal it carries and what the firmware does with it.
:::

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
| 7, 6 | Reserved for the elevator driver's MS1, MS2. Not used, see [Motors](#motors). |
| 5, 4 | Dosing driver STEP, DIR |
| 9, 8 | Reserved for the dosing driver's MS1, MS2. Not used. |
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

Buttons connect the pin to ground when pressed. The relay and both solenoids are on when their pin is `HIGH`.

```mermaid
flowchart LR
  subgraph inputs["Inputs"]
    hx["HX711 and load cell"]
    tof["VL53L0X distance sensor"]
    start["Start button"]
    stop["Emergency button"]
  end
  mega["Arduino<br/>Mega 2560"]
  subgraph outputs["Outputs"]
    elev["TMC2208 → elevator motor"]
    dose["TMC2208 → dosing motor"]
    transfer["MOSFET → transfer solenoid"]
    cap["MOSFET → cap solenoid"]
    relay["Relay → grinder"]
    oled["OLED"]
    leds["LED strip"]
  end
  hx -->|"A0 data, A1 clock"| mega
  tof -->|"20 SDA, 21 SCL"| mega
  start -->|22| mega
  stop -->|23| mega
  mega -->|"3 STEP, 2 DIR"| elev
  mega -->|"5 STEP, 4 DIR"| dose
  mega -->|10| transfer
  mega -->|11| cap
  mega -->|12| relay
  mega -->|"30, 31, 32, 51, 52"| oled
  mega -->|40| leds
```

This diagram comes from the firmware's pin definitions. Check it against the machine before you rely on it.

::: danger Check the relay module
Some relay modules turn on when their input is `LOW`. With one of those, the grinder would start a few seconds after power-up, and every stop would turn it on instead of off. Test it with the grinder unplugged.
:::

## Emergency stop

::: danger Required
The emergency button must cut the power to everything that moves. Today the firmware only reads it as an input, so a broken wire, a loose connector or a hung program would make it do nothing, while the grinder keeps running.
:::

Wire it like this. It is a recommendation from reading the code, not a description of the machine as built. Have it checked by someone qualified.

- Use a latching mushroom button with **two normally closed contacts**, so that a broken wire has the same effect as pressing it.
- **First contact:** in series with the coil of a contactor or safety relay. That relay switches the grinder's mains and the 12 V to the motor drivers and solenoids. Pressing the button drops it, and it should only close again when someone presses a separate start button.
- **Second contact:** to pin 23, so that the firmware knows and the app shows it. Leave the Arduino powered, so that the app can still say what happened.
- After releasing the button, the machine must not move by itself. The firmware already waits for **Restablecer**.

::: warning Firmware change needed
The firmware takes pin 23 as pressed when it is connected to ground, which suits a normally open contact. A normally closed contact needs that reading inverted in `main.cpp`, `hardware.cpp` and `commands.cpp`.
:::

## Power

```mermaid
flowchart LR
  mains["Mains"] --> psu["12 V supply"]
  mains -->|"switched by the relay"| grinder["Grinder motor"]
  psu -->|"12 V"| drivers["Motor drivers"]
  psu -->|"12 V"| solenoids["Solenoids"]
  psu -->|"12 V"| lm["LM2596 converter"]
  lm -->|"5 V"| arduino["Arduino 5V pin"]
  lm -->|"5 V"| strip["LED strip"]
```

- Join all the grounds.
- Connect regulated 5 V to the Arduino's **5V** pin. VIN has its own regulator and needs 7 V or more. The app also needs the USB cable, which brings its own 5 V, so ask someone qualified how to avoid joining the two supplies.
- The LED strip can draw 2 A, so size the 5 V supply for it or use a separate one.
- Put a flyback diode across each solenoid.
- For the LED strip, add a 330 Ω resistor in the data line and a 1000 µF capacitor across its power.

## Motors

The firmware counts 1600 steps per turn, which is 1/8 microstepping. The firmware never sets the MS1 and MS2 pins, so the wiring has to choose it. On a TMC2208, 1/8 is MS1 and MS2 both low. It does not control the driver's enable pin either, which has to be low for the motor to run. Set each driver's current limit for your motor. Watterott has guides to the TMC2208's [pins](https://learn.watterott.com/silentstepstick/pinconfig/) and [current limit](https://learn.watterott.com/silentstepstick/faq/#how-to-set-the-stepper-motor-current).

## Load cell

| HX711 pin | Connects to |
| --- | --- |
| VCC, GND | 5 V and ground |
| DT (data) | A0 |
| SCK (clock) | A1 |
| E+, E− | The load cell's supply wires, usually red and black |
| A+, A− | The load cell's signal wires, often green and white. If weights go down when you add a pill, swap them. |

Most examples online use an Arduino Uno with pins 2 and 3. On this machine those pins drive the elevator.

The controller sets the scale to zero when it starts, so **switch the machine on with the scale empty**.

## Before the first power-up

- [ ] The pins match the table above
- [ ] All grounds are joined
- [ ] The converter's output measures 5 V *before* it is connected to the Arduino
- [ ] The driver current limits are set
- [ ] The solenoids have diodes
- [ ] With the grinder unplugged, the relay is still off 10 seconds after the Arduino starts, and only turns on with **Encender**
- [ ] The scale is empty
- [ ] The emergency button cuts the grinder's mains and the 12 V to the drivers and solenoids, checked with the grinder unplugged
- [ ] Disconnecting the button's wires has the same effect as pressing it
