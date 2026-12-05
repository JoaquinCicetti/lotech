# Firmware

El firmware está en `controller/`. Es C++ para el Arduino Mega 2560, compilado con [PlatformIO](https://platformio.org/).

```bash
cd controller
pio run                    # compilar
pio run --target upload    # compilar y cargar
pio device monitor         # ver la salida serie
```

`platformio.ini` fija el puerto en `/dev/cu.usbmodem*`, que sirve para macOS. En Windows o Linux, pasar el propio, por ejemplo `pio run --target upload --upload-port COM3` o `pio device monitor --port COM3`.

## Archivos

| Archivo en `controller/src/` | Contenido |
| --- | --- |
| `main.cpp` | Configuración inicial y bucle principal, botones, informes periódicos |
| `state_machine.cpp` | Las etapas de un lote y los pasos entre ellas |
| `commands.cpp` | Comandos entrantes |
| `hardware.cpp` | Motores, solenoides, sensores, pantalla, LED, y la mayoría de sus límites |
| `manual_mode.cpp` | Modos manual y auto, activar y desactivar los controles de seguridad |
| `state_persistence.cpp` | Configuración en la EEPROM |
| `serial_protocol.cpp` | Latido |
| `config.h` | Pines y valores por defecto |

`test_mode.cpp` no se usa.

El bucle principal tiene que ser rápido, porque los motores paso a paso avanzan un paso por pasada. Evitar `delay()` y las lecturas de sensores lentas.

## Probar estos cambios en la máquina

Estas correcciones vienen de una auditoría del código. Compilan y el simulador las sigue, pero **no se probaron en la máquina**. Empezar con el molinillo desenchufado. Solo las pruebas que mencionan pastillas las necesitan.

Las placas configuradas con un firmware anterior pueden haber guardado una cantidad de compartimentos incorrecta, así que primero hay que fijar **Compartimentos de la rueda** una vez.

- [ ] Presionar el botón de emergencia durante un lote. Todo se detiene. **Restablecer** funciona solo después de soltarlo, y el lote siguiente corre con normalidad.
- [ ] Pausar un lote, cancelarlo e iniciar otro. Arranca desde la primera pastilla.
- [ ] Fijar **Compartimentos de la rueda** en 2, para que una dosis sea media vuelta lenta. Pausar mientras gira la rueda, y luego reanudar. Termina la misma media vuelta y no empieza otra. Después, volver a poner los compartimentos.
- [ ] Pasar a **Manual** durante un lote y volver a **Auto**. Espera a **Reanudar** y repite la etapa.
- [ ] En **Manual**, con el elevador arriba, encender el molinillo. El elevador no se puede bajar. Dentro de los 30 segundos, mover el objetivo del sensor más de 20 mm más allá de la distancia de arriba. El relé se apaga y **Registro** muestra `GRINDER_STOPPED_NOT_AT_TOP`, no `TIMEOUT_PROTECTION`.
- [ ] Correr un lote completo con pastillas, primero con el molinillo desenchufado y después enchufado. No tiene que terminar en *El elevador no estaba arriba*. Si termina así, mirar los valores de `PROX:` mientras muele: el polvo puede confundir al sensor.
- [ ] Con el sensor desenchufado antes de encender, subir el elevador en **Manual** hasta su tiempo límite, y luego bajarlo un poco. El molinillo no arranca.
- [ ] Con el relé encendido y el molinillo desenchufado, presionar **Poner en cero**. Se rechaza.
- [ ] Fijar la rueda en la cantidad de compartimentos real, reiniciar el Arduino y dosificar una pastilla. Gira un compartimento.
- [ ] En Windows, conectar con la máquina encendida y ver si el Arduino se reinicia.

## Problemas conocidos

También encontrados al leer el código, y sin corregir. La mayoría necesita la máquina para elegir la corrección adecuada.

| Problema | Efecto | Posible corrección |
| --- | --- | --- |
| El botón de emergencia es solo una entrada | Un cable cortado o un firmware colgado lo anulan | Hacer que corte la alimentación, como se describe en [Hardware](./hardware#parada-de-emergencia). Eso necesita un cambio en el firmware para el contacto normalmente cerrado. |
| No hay watchdog, y las bibliotecas de I²C y del HX711 pueden esperar para siempre | Si una se cuelga, las salidas quedan como estaban y ninguna parada funciona | Fijar un tiempo límite de I²C, limitar la tara y luego activar el watchdog |
| En `ERROR` y `RETIRO`, el botón de emergencia también funciona como restablecimiento | El error se borra antes de que alguien presione **Restablecer**. Nada se mueve. | Leer solo el comando ahí, no el pin |
| `RECOVER_STATE` cambia la etapa sin detener nada | El molinillo puede quedar encendido hasta su tiempo límite | Quitar el comando |
| La rueda no tiene tiempo máximo de funcionamiento | Sigue girando si la conexión falla mientras se mantiene presionado **Girar** | Detenerla cuando no se repite ningún comando |
| Un sensor de distancia que falla conserva su última lectura | El controlador puede creer que el elevador está arriba | Tratar las lecturas viejas como desconocidas |
| `readRange()` inicia una medición nueva cada vez | El elevador puede moverse a tirones, y puede agotar su tiempo | Usar `readRangeResult()` |
| En modo manual, se supone que un elevador que agota su tiempo llegó | Sin sensor, eso permite que arranque el molinillo, en manual o en el lote siguiente | Dejar la posición como desconocida |
| Nada verifica que haya caído una pastilla | Un compartimento vacío cuenta como pastilla | Comparar el peso con un mínimo |
| Una rueda de 21 compartimentos pierde unos 4 pasos por vuelta | Queda medio compartimento desfasada después de unas 10 vueltas | Arrastrar el resto de una dosis a la siguiente |
| El peso rara vez se considera estable | Cada pastilla probablemente usa todo el tiempo de pesaje y envía una advertencia | Usar la antigüedad de la última muestra |
| Guardar la configuración y tarar bloquean el bucle | Una parada puede demorarse hasta alrededor de un segundo | Guardar en reposo, y hacer que el lote espere una tara hecha de a una muestra por vez |
| `RESET:SETTINGS` omite los tiempos máximos de funcionamiento y la calibración | Conservan sus valores | Restablecerlos también |
| Los LED blancos y el brillo máximo no se restauran después de un reinicio | Las luces cambian | Registrar si se guardó un valor |
