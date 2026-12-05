---
outline: [2, 3]
aside: false
pageClass: lw-wiring-page
---

<script setup>
import WiringDiagram from '@theme/components/boards/WiringDiagram.vue'
import PartDetail from '@theme/components/boards/PartDetail.vue'
import PinTable from '@theme/components/boards/PinTable.vue'
import PowerRails from '@theme/components/boards/PowerRails.vue'
</script>

# Placas y cableado

El Arduino Mega 2560 controla todo: dos motores paso a paso, dos solenoides, el relé del molinillo, la balanza, el sensor de distancia, los botones, la pantalla y la tira de LED. Esta página los dibuja conectados a sus pines. Para las piezas, la parada de emergencia y la puesta en marcha, ver [Hardware](./hardware).

::: danger Dibujado a partir del código, no de la máquina
Los pines salen del firmware (`controller/src/config.h`, `hardware.cpp`, `main.cpp`). Lo que el firmware no dice, como las fuentes, los módulos o cómo se conmutan los solenoides, sale de [Hardware](./hardware) o no tiene fuente: está **punteado** y dice **por confirmar**. Antes de cablear algo, comparar con la máquina real. El molinillo y la fuente usan tensión de red: que lo cablee o revise una persona calificada, con la máquina desenchufada.
:::

## Vista general

<WiringDiagram />

- **Colores:** cada sistema tiene el suyo. Los botones de arriba muestran u ocultan cada uno.
- **Línea llena:** la conexión sale del firmware. **Punteada:** está por confirmar.
- **Banderas** en un pin: `12V` y `5V` van a esa fuente; el símbolo de tierra va a la masa común. Así el dibujo no se llena de cables de alimentación; están en [Alimentación](#alimentacion).
- **Zona rayada en rojo:** tensión de red.
- Los pines 6 a 9 están definidos para MS1 y MS2 de los drivers, pero el firmware no los usa: se ven como trazos cortos.

## Motores paso a paso

Los dos motores usan un driver con entradas STEP y DIR. El firmware supone 1600 pasos por vuelta (1/8 de paso) y no maneja MS1, MS2 ni EN, así que el micropaso y la habilitación los fija el cableado. Ver [Hardware](./hardware) para el límite de corriente.

### Elevador

<PartDetail group="elevator" />

### Rueda dosificadora

<PartDetail group="dosing" />

## Solenoides

El pin en `HIGH` enciende el solenoide. Entre el pin y el solenoide hace falta algo que maneje 12 V; [Hardware](./hardware) dice que es un MOSFET, pero el módulo exacto está por confirmar.

<PartDetail group="solenoids" />

## Molinillo

::: danger Tensión de red
El relé separa los 5 V del Arduino de la red. Todo lo que está a la izquierda del relé, dentro de la zona rayada, lleva tensión de red. Si el módulo de relé se activa con `LOW`, el molinillo arrancaría solo: probarlo con el molinillo desenchufado.
:::

<PartDetail group="grinder" />

## Balanza

<PartDetail group="weighing" />

## Sensor de distancia

<PartDetail group="distance" />

## Botones

El botón de emergencia hoy es solo una entrada del firmware. [Hardware](./hardware) explica cómo cablearlo para que además corte la potencia.

<PartDetail group="buttons" />

## Sensores reservados

Los pines 24 y 25 se configuran como entradas, pero el firmware no los lee: usa el valor que manda la app. No hay sensores conectados.

<PartDetail group="sensors" />

## Pantalla OLED

<PartDetail group="oled" />

## Tira de LED

<PartDetail group="leds" />

## USB

<PartDetail group="usb" />

## Alimentación

Nada de esta sección sale del firmware: viene de [Hardware](./hardware) y de los comentarios de `config.h` sobre la tira de LED.

<PartDetail group="power" :table="false" />

<PowerRails />

<PinTable group="power" />

## Todos los pines del Arduino

<PinTable group="mega" />

## Qué falta confirmar

- El modelo de los drivers (TMC2208), los motores (NEMA 17) y la fuente (12 V, 6 A, con un LM2596): solo lo dice [Hardware](./hardware).
- Si los pines 6 a 9 tienen cable, y cómo están MS1, MS2 y EN en cada driver.
- De dónde sale la alimentación lógica (VIO) de los drivers.
- Qué módulo conmuta los solenoides, y si tienen diodo.
- La tensión de red, la tierra, y que el molinillo use el contacto normalmente abierto del relé.
- La tensión y el origen de la alimentación del relé, el VL53L0X y la pantalla.
- El orden de los pines del VL53L0X y de la pantalla: cambia de una placa a otra.
- Los colores de los cables de la celda de carga.
