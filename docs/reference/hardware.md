# Hardware y cableado

::: tip Dibujo interactivo
[Placas y cableado](./wiring) muestra cada placa y cada cable. Al pasar el cursor por un cable se ve qué señal lleva y qué hace el firmware con ella.
:::

La máquina fue diseñada y construida por [Lotec](https://www.instagram.com/lotec.t4/). El diseño es propiedad intelectual de ellos, así que hay que consultarles antes de copiarla o construirla.

::: danger
El molinillo usa tensión de red. Esa parte la tiene que cablear o revisar una persona calificada, y hay que desenchufar la máquina antes de abrirla.
:::

## Partes principales

| Parte | Uso |
| --- | --- |
| Arduino Mega 2560 | Controlador |
| 2 motores paso a paso NEMA 17 con drivers TMC2208 | Elevador y rueda dosificadora |
| Motor de CA y módulo de relé | Molinillo |
| 2 solenoides (12 V) con MOSFET | Mover la pastilla y presionar la tapa |
| Celda de carga con amplificador HX711 | Pesaje |
| Sensor de distancia VL53L0X | Posición del elevador. Está montado arriba, así que una distancia *menor* significa más alto. |
| OLED de 0,96", 128×64, SPI | Pantalla de estado |
| Tira WS2812B, 30 LED | Iluminación |
| Fuente de 12 V 6 A y convertidor LM2596 | Alimentación |

## Pines

Los pines están definidos en [`controller/src/config.h`](https://github.com/JoaquinCicetti/lotech/blob/main/controller/src/config.h), salvo los de I²C y SPI, que los fija la placa.

| Pin | Se conecta a |
| --- | --- |
| 3, 2 | STEP, DIR del driver del elevador |
| 7, 6 | Reservados para MS1, MS2 del driver del elevador. No se usan, ver [Motores](#motores). |
| 5, 4 | STEP, DIR del driver de dosificación |
| 9, 8 | Reservados para MS1, MS2 del driver de dosificación. No se usan. |
| 10 | Solenoide de traspaso |
| 11 | Solenoide de la tapa |
| 12 | Relé del molinillo |
| A0, A1 | DATA, SCK del HX711 |
| 20, 21 | SDA, SCL del VL53L0X |
| 22 | Botón de inicio. Se informa a la app pero no inicia un lote. |
| 23 | Botón de emergencia |
| 24, 25 | Reservados para sensores de frasco y de pastilla |
| 30, 31, 32 | DC, CS, RESET del OLED |
| 51, 52 | MOSI, SCK del OLED |
| 40 | Datos de la tira LED |

Los botones conectan el pin a masa al presionarlos. El relé y los dos solenoides se encienden cuando su pin está en `HIGH`.

```mermaid
flowchart LR
  subgraph inputs["Entradas"]
    hx["HX711 y celda de carga"]
    tof["Sensor de distancia VL53L0X"]
    start["Botón de inicio"]
    stop["Botón de emergencia"]
  end
  mega["Arduino<br/>Mega 2560"]
  subgraph outputs["Salidas"]
    elev["TMC2208 → motor del elevador"]
    dose["TMC2208 → motor de dosificación"]
    transfer["MOSFET → solenoide de traspaso"]
    cap["MOSFET → solenoide de la tapa"]
    relay["Relé → molinillo"]
    oled["OLED"]
    leds["Tira LED"]
  end
  hx -->|"A0 datos, A1 reloj"| mega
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

Este diagrama sale de las definiciones de pines del firmware. Hay que compararlo con la máquina antes de confiar en él.

::: danger Revisar el módulo de relé
Algunos módulos de relé se activan cuando su entrada está en `LOW`. Con uno de esos, el molinillo arrancaría unos segundos después de encender, y cada parada lo encendería en vez de apagarlo. Probarlo con el molinillo desenchufado.
:::

## Parada de emergencia

::: danger Obligatorio
El botón de emergencia tiene que cortar la alimentación de todo lo que se mueve. Hoy el firmware solo lo lee como una entrada, así que un cable cortado, un conector flojo o un programa colgado harían que no hiciera nada, mientras el molinillo sigue funcionando.
:::

Cablearlo así. Es una recomendación surgida de leer el código, no una descripción de la máquina tal como está construida. Que lo revise una persona calificada.

- Usar un pulsador hongo con enclavamiento y **dos contactos normalmente cerrados**, para que un cable cortado tenga el mismo efecto que presionarlo.
- **Primer contacto:** en serie con la bobina de un contactor o relé de seguridad. Ese relé conmuta la red del molinillo y los 12 V de los drivers de motor y los solenoides. Presionar el botón lo hace caer, y solo debería volver a cerrar cuando alguien presione un botón de arranque separado.
- **Segundo contacto:** al pin 23, para que el firmware se entere y la app lo muestre. Dejar el Arduino alimentado, para que la app pueda seguir diciendo qué pasó.
- Después de soltar el botón, la máquina no tiene que moverse sola. El firmware ya espera a **Restablecer**.

::: warning Hace falta un cambio en el firmware
El firmware toma el pin 23 como presionado cuando está conectado a masa, lo que corresponde a un contacto normalmente abierto. Un contacto normalmente cerrado necesita invertir esa lectura en `main.cpp`, `hardware.cpp` y `commands.cpp`.
:::

## Alimentación

```mermaid
flowchart LR
  mains["Red eléctrica"] --> psu["Fuente de 12 V"]
  mains -->|"conmutada por el relé"| grinder["Motor del molinillo"]
  psu -->|"12 V"| drivers["Drivers de motor"]
  psu -->|"12 V"| solenoids["Solenoides"]
  psu -->|"12 V"| lm["Convertidor LM2596"]
  lm -->|"5 V"| arduino["Pin 5V del Arduino"]
  lm -->|"5 V"| strip["Tira LED"]
```

- Unir todas las masas.
- Conectar 5 V regulados al pin **5V** del Arduino. VIN tiene su propio regulador y necesita 7 V o más. La app también necesita el cable USB, que trae sus propios 5 V, así que conviene consultar a una persona calificada cómo evitar unir las dos fuentes.
- La tira LED puede consumir 2 A, así que hay que dimensionar la fuente de 5 V para eso o usar una aparte.
- Poner un diodo de rueda libre en paralelo con cada solenoide.
- Para la tira LED, agregar una resistencia de 330 Ω en la línea de datos y un capacitor de 1000 µF en su alimentación.

## Motores

El firmware cuenta 1600 pasos por vuelta, que es micropaso de 1/8. El firmware nunca fija los pines MS1 y MS2, así que lo tiene que elegir el cableado. En un TMC2208, 1/8 es MS1 y MS2 ambos en bajo. Tampoco controla el pin de habilitación del driver, que tiene que estar en bajo para que el motor funcione. Ajustar el límite de corriente de cada driver para el motor usado. Watterott tiene guías sobre los [pines](https://learn.watterott.com/silentstepstick/pinconfig/) y el [límite de corriente](https://learn.watterott.com/silentstepstick/faq/#how-to-set-the-stepper-motor-current) del TMC2208.

## Celda de carga

| Pin del HX711 | Se conecta a |
| --- | --- |
| VCC, GND | 5 V y masa |
| DT (datos) | A0 |
| SCK (reloj) | A1 |
| E+, E− | Los cables de alimentación de la celda de carga, normalmente rojo y negro |
| A+, A− | Los cables de señal de la celda de carga, a menudo verde y blanco. Si el peso baja al agregar una pastilla, intercambiarlos. |

La mayoría de los ejemplos en internet usan un Arduino Uno con los pines 2 y 3. En esta máquina esos pines manejan el elevador.

El controlador pone la balanza en cero al arrancar, así que hay que **encender la máquina con la balanza vacía**.

## Antes del primer encendido

- [ ] Los pines coinciden con la tabla de arriba
- [ ] Todas las masas están unidas
- [ ] La salida del convertidor mide 5 V *antes* de conectarla al Arduino
- [ ] Los límites de corriente de los drivers están ajustados
- [ ] Los solenoides tienen diodos
- [ ] Con el molinillo desenchufado, el relé sigue apagado 10 segundos después de que arranca el Arduino, y solo se enciende con **Encender**
- [ ] La balanza está vacía
- [ ] El botón de emergencia corta la red del molinillo y los 12 V de los drivers y los solenoides, comprobado con el molinillo desenchufado
- [ ] Desconectar los cables del botón tiene el mismo efecto que presionarlo
