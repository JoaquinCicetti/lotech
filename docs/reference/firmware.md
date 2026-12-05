# Firmware

The firmware is in `controller/`. It is C++ for the Arduino Mega 2560, built with [PlatformIO](https://platformio.org/).

```bash
cd controller
pio run                    # build
pio run --target upload    # build and load
pio device monitor         # watch the serial output
```

`platformio.ini` sets the port to `/dev/cu.usbmodem*`, which suits macOS. On Windows or Linux, pass your own, for example `pio run --target upload --upload-port COM3` or `pio device monitor --port COM3`.

## Files

| File in `controller/src/` | Contents |
| --- | --- |
| `main.cpp` | Setup and main loop, buttons, periodic reports |
| `state_machine.cpp` | The stages of a batch and the moves between them |
| `commands.cpp` | Incoming commands |
| `hardware.cpp` | Motors, solenoids, sensors, display, LEDs, and most of their limits |
| `manual_mode.cpp` | Manual and auto modes, turning the safety checks on and off |
| `state_persistence.cpp` | Settings in EEPROM |
| `serial_protocol.cpp` | Heartbeat |
| `config.h` | Pins and default values |

`test_mode.cpp` is not used.

The main loop must stay fast, because the stepper motors move one step per pass. Avoid `delay()` and slow sensor reads.

## Try these changes on the machine

These fixes come from an audit of the code. They compile and the simulator follows them, but **they have not been tested on the machine**. Start with the grinder unplugged. Only the tests that mention pills need them.

Boards set up by older firmware may have saved the wrong number of slots, so first set **Compartimentos de la rueda** once.

- [ ] Press the emergency button during a batch. Everything stops. **Restablecer** works only after you release it, and the next batch runs normally.
- [ ] Pause a batch, cancel it and start another. It runs from the first pill.
- [ ] Set **Compartimentos de la rueda** to 2, so that one dose is a slow half turn. Pause while the wheel turns, then resume. It finishes the same half turn and does not start another. Set the slots back afterwards.
- [ ] Switch to **Manual** during a batch and back to **Auto**. It waits for **Reanudar** and repeats the stage.
- [ ] In **Manual**, with the elevator at the top, turn the grinder on. The elevator cannot be lowered. Within 30 seconds, move the sensor's target more than 20 mm past the top distance. The relay turns off and **Registro** shows `GRINDER_STOPPED_NOT_AT_TOP`, not `TIMEOUT_PROTECTION`.
- [ ] Run a full batch with pills, still with the grinder unplugged, and then with it. It must not end in *El elevador no estaba arriba*. If it does, look at the `PROX:` values while it grinds: dust may confuse the sensor.
- [ ] With the sensor unplugged before power-up, raise the elevator in **Manual** until its time limit, then lower it a little. The grinder does not start.
- [ ] With the relay on and the grinder unplugged, press **Poner en cero**. It is refused.
- [ ] Set the wheel to your number of slots, restart the Arduino and dose one pill. It turns one slot.
- [ ] On Windows, connect while the machine is on and see whether the Arduino restarts.

## Known issues

Also found by reading the code, and not fixed. Most need the machine to choose the right fix.

| Issue | Effect | Possible fix |
| --- | --- | --- |
| The emergency button is only an input | A broken wire or a firmware hang disables it | Make it cut the power, as [Hardware](./hardware#emergency-stop) describes. That needs a firmware change for the normally closed contact. |
| No watchdog, and the I²C and HX711 libraries can wait forever | If one hangs, outputs stay as they were and no stop works | Set an I²C timeout, limit the tare, then enable the watchdog |
| In `ERROR` and `RETIRO`, the emergency button also works as a reset | The error is cleared before anyone presses **Restablecer**. Nothing moves. | Read only the command there, not the pin |
| `RECOVER_STATE` changes the stage without stopping anything | The grinder can stay on until its time limit | Remove the command |
| The wheel has no maximum running time | It keeps turning if the connection fails while **Girar** is held | Stop it when no command repeats |
| A failed distance sensor keeps its last reading | The controller may believe the elevator is at the top | Treat old readings as unknown |
| `readRange()` starts a new measurement each time | The elevator may move in jerks, and can time out | Use `readRangeResult()` |
| In manual mode, an elevator that times out is assumed to have arrived | Without a sensor, that allows the grinder to start, in manual or in the next batch | Leave the position unknown |
| Nothing checks that a pill dropped | An empty slot counts as a pill | Compare the weight with a minimum |
| A 21-slot wheel loses about 4 steps per turn | It is half a slot off after roughly 10 turns | Carry the remainder from one dose to the next |
| The weight is rarely seen as stable | Each pill probably takes the full weighing time and sends a warning | Use the age of the last sample |
| Saving settings and taring block the loop | A stop can be late by up to about a second | Save when idle, and make the batch wait for a tare done one sample at a time |
| `RESET:SETTINGS` skips the longest running times and the calibration | They keep their values | Reset them too |
| White LEDs and full brightness are not restored after a restart | The lights change | Store whether a value was saved |
