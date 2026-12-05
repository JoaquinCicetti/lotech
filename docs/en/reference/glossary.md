# Glossary

The app and the firmware use Spanish words. Stage names in `CAPITALS` are what the controller sends in `STATE:` messages. In the app's progress bar, the stages are shown as *Inicio*, *Elevando*, *Dosificando*, *Pesando*, *Transfiriendo*, *Moliendo*, *Descargando*, *Cerrando* and *Listo*.

## The machine and the process

| Spanish | English | Meaning |
| --- | --- | --- |
| lote | batch | One run of the machine: a number of pills dosed, weighed and transferred into one jar, then ground and capped |
| número de lote | batch number | Free text typed when starting a batch. It names the CSV report. |
| pastilla, píldora | pill | The app's controls say *pastilla*. The CSV report says *píldora*. |
| frasco | jar | The container on the elevator that receives the pills |
| tapa | cap | The jar's lid, pressed on in the `CIERRE` stage |
| rueda dosificadora | dosing wheel | A wheel with slots that drops one pill per turn of one slot |
| compartimento | slot | One pocket of the dosing wheel |
| elevador, ascensor | elevator | Raises the jar to the grinder and lowers it. The firmware calls the lift stage `ASCENSOR`. |
| balanza | scale | Where each pill is weighed |
| celda de carga | load cell | The scale's sensor. Its signal goes through an HX711 amplifier. |
| molinillo | grinder | Mains motor with a blade that grinds the pills in the jar |
| empuja pastilla | pill pusher | Solenoid that pushes the pill from the scale into the jar |
| empuja tapa | cap pusher | Solenoid that presses the cap on |
| solenoide | solenoid | Electromagnet that pushes a plunger |
| relé | relay | Switch that turns the grinder's mains on and off |
| sensor de distancia | distance sensor | VL53L0X above the elevator. A smaller distance means higher. |
| botón de emergencia | emergency button | Button on the machine that stops everything. See [Safety](../guide/safety). |
| protecciones | protections, safety checks | The firmware's limits: elevator ends, grinder only at the top, longest running times. `RESTRICTIONS` in commands. |
| controlador | controller | The Arduino Mega and its firmware |

## Stages of a batch

| Spanish | English | Meaning |
| --- | --- | --- |
| `INICIO` | start | Waiting for a batch |
| `ASCENSOR` | lift | The elevator raises the jar |
| `DOSIF`, dosificación | dose, dosing | The wheel drops one pill on the scale |
| `PESAJE` | weighing | The scale weighs the pill |
| `TRASPASO` | transfer | The pill is pushed into the jar |
| `MOLIENDA` | grinding | The grinder runs |
| `DESCARGA` | lowering | The elevator lowers the jar |
| `CIERRE` | capping | The cap is pressed on |
| `RETIRO` | removal | Waiting for someone to take the jar and reset |
| `ERROR` | fault | Stopped by a problem, waiting for a reset |

See [The stages of a batch](../guide/how-it-works).

## Scale

| Spanish | English | Meaning |
| --- | --- | --- |
| tara, tarar | tare | Setting the scale to zero with nothing on it |
| poner en cero | set to zero | The app's button for the tare |
| factor de calibración | calibration factor | Number that turns the load cell's signal into grams |
| cambio mínimo | smallest change, deadband | Changes in weight smaller than this are ignored |
| peso | weight | |
| estable | stable | The weight stopped changing |

See [Calibration](../maintenance/calibration).

## The app

| Spanish | English | Meaning |
| --- | --- | --- |
| Auto, Manual | auto, manual mode | Auto runs batches. Manual moves parts by hand. |
| Iniciar lote | start batch | Opens the batch dialog. Confirming it starts the machine. |
| Pausar, Reanudar | pause, resume | Stop the batch, and continue it from the start of the current stage |
| Cancelar lote | cancel batch | Ends the batch and offers to save the report |
| Restablecer | reset | Clears a stop, a fault or a finished batch. Nothing moves. `RESET` in commands. |
| PARAR TODO | stop everything | Sends `EMERGENCY_STOP` over USB. Not an emergency stop. |
| Reconectar | reconnect | Opens the port again after the connection was lost |
| Desconectar | disconnect | Closes the port. The machine keeps running. |
| Configuración | settings | Panel with all the settings. See [Settings](./settings). |
| Registro | log | Every line sent and received. Commands can be typed here. |
| Alarmas | alarms | Alarm history |
| Reconocer | acknowledge | Confirms that you have seen the newest alarm, which then leaves the top of the screen |
| Exportar | export | Saves the CSV report. See [CSV format](./csv-format). |
| Subir, Bajar | raise, lower | Elevator buttons in **Manual** |
| Girar | turn | Turns the wheel while held |
| Encender, Apagar | turn on, turn off | Grinder buttons in **Manual** |
| Tiempo máximo encendido | longest time on | A part turns off after this time |
| Sin comunicación | no communication | The app has heard nothing from the controller for 7 s |
| Simulador | simulator | The app running against a model of the controller in the browser |
| Cubierta | cover | The machine's case, shown in the simulator |
