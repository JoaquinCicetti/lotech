# Troubleshooting

| Problem | What to check |
| --- | --- |
| The Arduino is not in the port list | Try another USB cable, since some only carry power. Clone boards may need the CH340 driver. The list updates by itself. |
| Connected, but nothing arrives | The firmware uses 115200 baud. Close any other program using the port, such as a serial monitor. |
| **Iniciar lote** is disabled | Read the bar at the top. After a finished batch, a fault or a stop, press **Restablecer** first. |
| **Restablecer** is disabled after a stop | The emergency button on the machine is still pressed. Release it. |
| *Sin comunicación con la máquina* | The machine may still be moving. Use the button on the machine if you need to stop it, then check the USB cable and press **Reconectar**. |
| *El elevador no llegó arriba* or *abajo* | The elevator did not reach its end position in time. Look for something blocking it, then check the speed, the time limit and the sensor positions under **Elevador**. |
| The grinder will not start | The elevator must be at the top. |
| Weights are wrong | Tare with the scale empty, then weigh something you know and adjust the calibration factor under **Balanza**. |
| Every weight is close to the target | The app pulls readings towards the target weight. Set **Acercar al objetivo** to 1 to turn that off. |
| A weight shows exactly 0 or exactly the target | Readings outside the tolerance are snapped to whichever is closer. Adjust **Peso objetivo** and **Tolerancia**. |
| A motor does not turn | Check the 12 V supply, the driver wiring and the driver's current limit. |
| A batch starts but does not move after a pause or an emergency | This is a [known firmware issue](../reference/firmware#known-issues). Restart the Arduino. |
| The simulator shows no 3D view | WebGL is off or unavailable in your browser. The controls still work. |

Still stuck? [Open an issue](https://github.com/JoaquinCicetti/lotech/issues) with the app version and the last lines from **Registro** (top right).
