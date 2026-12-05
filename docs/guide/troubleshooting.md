# Troubleshooting

## The machine stopped

```mermaid
flowchart LR
  look{"What does<br/>the bar at the<br/>top say?"}
  look -->|"Sin comunicación con la máquina"| link["It may still be moving.<br/>To stop it, use the<br/>button on the machine.<br/>Check the USB cable,<br/>then press Reconectar."]
  look -->|"Parada sin confirmar"| unconfirmed["Use the button<br/>on the machine. Keep away<br/>until everything is still,<br/>then press PARAR TODO<br/>and look at the bar again."]
  look -->|"Máquina detenida"| stopped{"Is the emergency<br/>button pressed?"}
  stopped -->|yes| release["Fix the cause<br/>and release it"]
  stopped -->|no| reset
  release --> reset["Press Restablecer.<br/>The batch ends and nothing moves."]
  look -->|"An elevator fault"| fault["Look for something<br/>jammed. Check that the<br/>jar sits properly."]
  fault --> reset
  look -->|"Lote en pausa"| paused["Press Reanudar to go on,<br/>or Cancelar lote"]
  look -->|"Lote terminado"| done["Remove the jar"]
  done --> reset
```

## Common problems

| Problem | What to check |
| --- | --- |
| The Arduino is not in the port list | Try another USB cable, since some only carry power. Clone boards may need the CH340 driver. The list updates by itself. |
| Connected, but nothing arrives | The firmware uses 115200 baud. Close any other program using the port, such as a serial monitor. |
| **Iniciar lote** is disabled | Read the bar at the top. After a finished batch, a fault or a stop, press **Restablecer** first. |
| **Restablecer** is disabled after a stop | The emergency button on the machine is still pressed, so release it. Or the bar says *Parada sin confirmar*: once everything is still, press **PARAR TODO** again. |
| *Sin comunicación con la máquina* | The machine may still be moving. Use the button on the machine if you need to stop it, then check the USB cable and press **Reconectar**. Reconnecting can restart the Arduino, which loses the batch. |
| *El elevador no llegó arriba* or *abajo* | The elevator did not reach its end position in time. Look for something blocking it, then check the speed, the time limit and the sensor positions in **Configuración**, under **Elevador**. |
| The grinder will not start, or turns itself off | The elevator must be at the top, and stay there. The grinder also turns off at its maximum running time, 30 s by default. |
| *No se pudo pesar una pastilla* | The weight did not settle in time. The batch goes on. With the current firmware this [probably appears for every pill](../reference/firmware#known-issues). |
| *El controlador se reinició durante un lote* | The Arduino lost power or was reset, and the batch is lost. Check its power supply and the USB cable. |
| Weights are wrong, or all close to the target | See [Weights](#weights). |
| A motor does not turn | Check the 12 V supply, the driver wiring and the driver's current limit. |
| *La máquina no arrancó* after a pause or an emergency | Older firmware did not clear a pause on reset. Restart the Arduino, and [load the current firmware](../reference/firmware). |
| The wheel turns too far or too little | In **Configuración**, under **Rueda dosificadora**, set **Compartimentos de la rueda**. A board set up by older firmware may have lost it. |
| The simulator shows no 3D view | WebGL is off or unavailable in your browser. The controls still work. |

## Weights

The weight on the screen and in the CSV report is **not the raw measurement**. The app adjusts every reading:

```mermaid
flowchart TD
  cell["Load cell"] -->|"calibration factor,<br/>minimum change"| raw["Raw weight<br/>(in Registro)"]
  raw --> near{"Within tolerance<br/>of the target?"}
  near -->|yes| pull["Pulled towards<br/>the target"]
  near -->|no| snap["Replaced by 0<br/>or the target,<br/>whichever is closer"]
  pull --> out["Screen and CSV"]
  snap --> out
```

With the defaults, a target of 1 g ± 0.2 g, a broken pill of 0.6 g and a double of 2 g are both recorded as exactly 1 g. Do not use the report to find defective pills. Setting **Acercar al objetivo** to 1 stops the pull towards the target, but readings outside **Tolerancia** are still replaced.

To calibrate the scale, use the raw weight:

1. Make sure the controller uses the factor on the screen. In **Configuración**, under **Balanza**, change it to another value and back, which sends it.
2. With the scale empty, switch to **Manual** and press **Poner en cero**.
3. Put on something whose weight you know.
4. Open **Registro** and read the latest `WEIGHT:` line. Ignore the large number on the main screen.
5. Set the calibration factor to *current factor × raw weight ÷ real weight*.
6. Check that the raw `WEIGHT:` is now right.

For example, if the factor is 2280 and 20 g reads as 19 g, the new factor is 2280 × 19 ÷ 20 = 2166.

The controller has no command to read back the calibration or the sensor distances. Another computer may show different values. The calibration factor is sent together with the smallest change, and the two sensor distances are sent together, so changing one also overwrites its partner.

Still stuck? [Open an issue](https://github.com/JoaquinCicetti/lotech/issues) with the app version and the last lines from **Registro** (top right).
