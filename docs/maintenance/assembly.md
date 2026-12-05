# Armado y piezas

La máquina fue diseñada y construida por [Lotec](https://www.instagram.com/lotec.t4/). El diseño es su propiedad intelectual, así que consultarles antes de copiarla o construirla.

Esta página lista las piezas que necesitan el código y sus bibliotecas, y cómo cargar el firmware. Para saber dónde se conecta cada pieza, ver [Placas y cableado](../reference/wiring) y [Hardware](../reference/hardware).

::: danger
El molinillo usa tensión de red, y el botón de emergencia debe cortar la energía de todo lo que se mueve. Encargar el cableado de potencia, o su revisión, a una persona calificada. Ver [Seguridad](../guide/safety).
:::

## Lista de piezas {#parts}

**Fuente** indica de dónde sale cada dato: el firmware (`controller/src/config.h` y el código), sus bibliotecas (`controller/platformio.ini`) o la página [Hardware](../reference/hardware). Lo demás figura *por confirmar*.

### Electrónica

| Pieza | Cant. | Fuente | Notas |
| --- | --- | --- | --- |
| Arduino Mega 2560 | 1 | `platformio.ini` (`megaatmega2560`) | Más su cable USB a la computadora |
| Driver de motor paso a paso, STEP/DIR | 2 | Código (AccelStepper en modo driver) | TMC2208, según Hardware. Uno para el elevador y otro para la rueda dosificadora. |
| Motor paso a paso | 2 | Código | NEMA 17, según Hardware. El firmware supone 200 pasos por vuelta con micropasos de 1/8 (1600 pasos). |
| Módulo de relé | 1 | Código (pin 12) | Conmuta el molinillo. Debe activarse cuando su entrada está en `HIGH`. Capacidad por confirmar. |
| Molinillo (motor de CA y cuchilla) | 1 | Hardware | Modelo y potencia por confirmar |
| Solenoide de 12 V | 2 | Código (pines 10 y 11) | Empuja pastilla y empuja tapa. Carrera y fuerza por confirmar. |
| Driver MOSFET para cada solenoide | 2 | Hardware | Modelo por confirmar |
| Diodo de rueda libre, uno por solenoide | 2 | Hardware | Modelo por confirmar |
| Celda de carga | 1 | Código | Capacidad por confirmar |
| Amplificador HX711 | 1 | `bogde/HX711` | |
| Sensor de distancia VL53L0X | 1 | `adafruit/Adafruit_VL53L0X` | I²C, montado sobre el elevador |
| Pantalla OLED de 0,96", 128×64, SPI, SSD1306 | 1 | `adafruit/Adafruit SSD1306`, `config.h` | |
| Tira de LED WS2812B, 30 LED | 1 | `fastled/FastLED`, `config.h` | |
| Resistencia de 330 Ω (línea de datos de los LED) | 1 | Comentario de `config.h` | |
| Capacitor de 1000 µF (en la alimentación de los LED) | 1 | Comentario de `config.h` | Tensión por confirmar |
| Botón de inicio, normalmente abierto | 1 | Código (pin 22) | Se informa a la app, pero no inicia un lote |
| Botón de emergencia | 1 | Código (pin 23), Hardware | Se recomienda un pulsador tipo hongo con enclavamiento y dos contactos normalmente cerrados, ver [Hardware](../reference/hardware) |
| Contactor o relé de seguridad para la parada de emergencia | 1 | Hardware (recomendación) | No figura en el código. Modelo por confirmar. |
| Fuente de 12 V, 6 A | 1 | Hardware | |
| Conversor LM2596 a 5 V | 1 | Hardware | |
| Fuente de 5 V para los LED, 2 A o más | 1 | Comentario de `config.h` | O dimensionar el conversor para ellos |
| Sensor de frasco y sensor de pastillas | 0 | Código (pines 24 y 25, reservados) | El firmware no los usa |

### Piezas mecánicas e insumos

Nada de esto figura en el código. Todo por confirmar con Lotec.

| Pieza | Cant. | Notas |
| --- | --- | --- |
| Estructura y cubierta | por confirmar | El simulador dibuja la cubierta a partir de una foto del QC \| 20 de Lotec. Sus medidas son aproximadas. |
| Rueda dosificadora y tolva | por confirmar | Su cantidad de compartimentos va en **Compartimentos de la rueda**, ver [Calibración](./calibration#wheel-slots) |
| Mecanismo del elevador | por confirmar | |
| Plato de la balanza y recorrido del traspaso | por confirmar | |
| Frascos y tapas | por confirmar | |
| Fusibles, cable de red, interruptor, borneras | por confirmar | |
| Cables, conectores, tornillería | por confirmar | |

## Bibliotecas del firmware

PlatformIO las descarga al compilar. Las versiones son las mínimas de `platformio.ini`.

| Biblioteca | Versión | Uso |
| --- | --- | --- |
| `waspinator/AccelStepper` | ^1.64 | Los dos motores paso a paso |
| `bogde/HX711` | ^0.7.5 | Balanza |
| `adafruit/Adafruit SSD1306` | ^2.5.7 | Pantalla |
| `adafruit/Adafruit GFX Library` | ^1.11.9 | Pantalla |
| `adafruit/Adafruit_VL53L0X` | ^1.2.4 | Sensor de distancia |
| `fastled/FastLED` | ^3.10.3 | Tira de LED |

## Cargar el firmware {#firmware-upload}

Se necesita [PlatformIO](https://platformio.org/): PlatformIO Core en la línea de comandos, o la extensión de PlatformIO para VS Code. También una copia del repositorio.

1. Cerrar la app Lotech, o presionar **Desconectar**. Solo un programa puede usar el puerto.
2. Conectar el Arduino por USB.
3. Compilar y cargar:

   ```bash
   git clone https://github.com/JoaquinCicetti/lotech.git
   cd lotech/controller
   pio run                    # compilar
   pio run --target upload    # compilar y cargar
   ```

   `platformio.ini` fija el puerto en `/dev/cu.usbmodem*`, que sirve en macOS. En Windows o Linux, indicar el puerto, por ejemplo `pio run --target upload --upload-port COM3`. `pio device list` muestra los puertos.

4. Observar el arranque del controlador:

   ```bash
   pio device monitor --baud 115200
   ```

   En Windows o Linux, agregar `--port COM3` o el puerto que corresponda. Buscar:

   | Línea | Significado |
   | --- | --- |
   | `PROX:INIT_OK` | El sensor de distancia respondió. `PROX:INIT_FAIL` indica que no. |
   | `LOADCELL:INIT_OK` | El amplificador de la balanza respondió. Luego aparece `LOADCELL:TARED`. |
   | `SETTINGS:RESTORED` | Se cargaron los ajustes guardados. `SETTINGS:USING_DEFAULTS` indica que no había, o que no eran válidos. |
   | `LOTECH Controller v1.0` | Terminó el arranque. El firmware siempre imprime esta versión. |
   | `EMERGENCY:INITIAL_STATE:NOT_PRESSED` | El botón de emergencia está suelto |

5. Cerrar el monitor, abrir la app y conectar.
6. En **Configuración**, ajustar una vez **Compartimentos de la rueda** y revisar los demás ajustes. Ver [Ajustes](../reference/settings).
7. Hacer las pruebas de [Firmware](../reference/firmware) con el molinillo desenchufado.

El firmware siempre arranca en **Manual**, con las protecciones activadas.

::: warning
Las correcciones de firmware de la versión actual todavía no se probaron en la máquina. Seguir la lista de pruebas de [Firmware](../reference/firmware) antes de usarla en producción.
:::

## Antes del primer encendido

Seguir la lista de verificación de [Hardware](../reference/hardware) y los [pasos del primer encendido](../guide/safety#first-power-up) en Seguridad.
