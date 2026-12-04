# Firmware

The firmware is in `controller/`. It is C++ for the Arduino Mega 2560, built with [PlatformIO](https://platformio.org/).

```bash
cd controller
pio run                    # build
pio run --target upload    # build and load
pio device monitor         # watch the serial output
```

`platformio.ini` sets the port to `/dev/cu.usbmodem*`, which suits macOS. On Windows or Linux, pass your own, for example `pio run --target upload --upload-port COM3`.

## Files

| File in `controller/src/` | Contents |
| --- | --- |
| `main.cpp` | Setup and main loop, buttons, periodic reports |
| `state_machine.cpp` | The stages of a batch and the moves between them |
| `commands.cpp` | Incoming commands |
| `hardware.cpp` | Motors, solenoids, sensors, display, LEDs |
| `manual_mode.cpp` | Manual and auto modes, safety checks |
| `state_persistence.cpp` | Settings in EEPROM |
| `config.h` | Pins and default values |

The main loop must stay fast, because the stepper motors move one step per pass. Avoid `delay()` and slow sensor reads.

## Known issues

These come from reading the code while building the simulator. They have not been confirmed on the machine.

- **A reset does not clear a pause.** `RESET` leaves `isPaused` set in the state machine. If a batch is paused, or stopped with the physical emergency button, a later batch may start and never move. Restarting the Arduino clears it. The simulator behaves as if this were fixed.
- **An unconfigured wheel turns too far.** The default of 21 divisions is not doubled the way the app does it, so each dose turns about 34° instead of 17°. Setting the number of slots in the app corrects it.
