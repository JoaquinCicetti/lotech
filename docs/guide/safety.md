# Seguridad

Lotech es un prototipo, no un equipo médico ni farmacéutico certificado. Leer esta página antes de operar la máquina, abrirla o cambiar su configuración.

::: danger El software no es un sistema de seguridad
Los controles del firmware y de la app reducen los errores. No reemplazan resguardos, fusibles, un procedimiento de bloqueo ni una parada de emergencia que corte la energía.
:::

## Peligros

| Parte | Peligro | Cuándo |
| --- | --- | --- |
| Molinillo | Cuchilla movida por un motor de red (CA). Cortes y atrapamiento. | En la etapa de **molienda**, o en **Manual** después de **Encender**. Sigue girando un momento después de apagarse. |
| Cableado de red | Descarga eléctrica. El molinillo funciona con tensión de red, conmutada por un relé. | Siempre que la máquina esté enchufada, aunque la app indique que el molinillo está apagado |
| Elevador | Aplastamiento y puntos de atrapamiento entre la plataforma, el frasco y la estructura | En las etapas de **ascensor** y **descarga**, y en **Manual** mientras se mantiene **Subir** o **Bajar** |
| Rueda dosificadora | Atrapamiento entre la rueda y su alojamiento | En cada etapa de **dosificación**, y al usar **Girar** o **1 pastilla** |
| Solenoides | Empuje brusco del empujador de pastilla y del de tapa | En **traspaso** y **cierre**, y en **Manual** |
| Fuente de 12 V y drivers | Partes calientes, cortocircuitos | Siempre que la máquina tenga alimentación |

Un lote mueve la máquina sin volver a preguntar: arranca apenas se confirma **Iniciar lote**, y **Reanudar** la mueve de inmediato. Elegir **Continuar lote** al pasar a **Auto** también puede ponerla en marcha. Ver [Las etapas de un lote](./how-it-works).

## Qué protege el software

Estos controles están en el firmware. [Las etapas de un lote](./how-it-works) los describe en detalle.

- El molinillo solo arranca con el elevador arriba, y se detiene si el elevador deja el tope superior.
- El elevador no puede bajar mientras el molinillo funciona.
- El elevador se detiene en ambos extremos de su recorrido, y un lote se detiene con error si no llega a tiempo.
- El molinillo y los dos solenoides se apagan al llegar a un tiempo máximo: 30 s para el molinillo y 10 s para cada solenoide, por defecto. Ver [Ajustes](../reference/settings).
- El botón de emergencia (pin 23) detiene todo, y nada vuelve a moverse hasta soltarlo y presionar **Restablecer**.
- El modo Auto siempre activa las protecciones. La app pide confirmación antes de desactivarlas en **Manual**.
- Antes de un lote, la app pide confirmar que hay un frasco vacío, pastillas en la rueda, y ni manos ni herramientas dentro.

## Qué NO protege

::: danger
- **Hoy el botón de emergencia es solo una entrada del software.** Si se corta su cable o el firmware se cuelga, no hace nada y el molinillo puede seguir funcionando. Debe cablearse para cortar la energía, ver [Cableado de la parada de emergencia](#emergency-stop-wiring).
- **PARAR TODO no es una parada de emergencia.** Es un mensaje por USB. Si falla el cable, la computadora o la app, no llega.
- **Desconectar la app no detiene la máquina.** El lote sigue solo.
- **Las protecciones confían en el sensor de distancia.** Si falla, el controlador puede quedarse con una posición vieja, por ejemplo "arriba".
- **Con las protecciones desactivadas, nada detiene los motores en los topes**, y el molinillo puede arrancar con la cuchilla al descubierto.
- **`RELAY_TEST` bloquea el botón de emergencia** mientras dura (0,6 s).
- **La rueda dosificadora no tiene tiempo máximo de funcionamiento.**
- **El código no tiene resguardos ni enclavamientos.** Nada detecta una cubierta abierta o una mano adentro.
:::

Las correcciones de firmware de la versión actual todavía no se probaron en la máquina. Ver [Firmware](../reference/firmware) para la lista de pruebas y los problemas conocidos.

## Cableado de la parada de emergencia {#emergency-stop-wiring}

::: danger Obligatorio antes de usarla en producción
Cablear el botón de emergencia para que corte la energía de todo lo que se mueve: la red del molinillo y los 12 V de los drivers de motor y los solenoides. Usar contactos normalmente cerrados, para que un cable cortado tenga el mismo efecto que presionar el botón.
:::

La página [Hardware](../reference/hardware) tiene el cableado recomendado, en la sección de la parada de emergencia, y el cambio de firmware que necesita un contacto normalmente cerrado. Encargar el trabajo y su revisión a una persona calificada.

## Antes del mantenimiento: bloqueo {#lockout}

Seguir estos pasos antes de abrir la máquina, destrabarla, limpiarla o ajustar cualquier parte mecánica.

1. Detener cualquier lote. Presionar **PARAR TODO** y luego el botón de emergencia.
2. Esperar a que todo esté quieto, incluida la cuchilla del molinillo.
3. Desenchufar la máquina de la red. Apagar el relé desde la app no alcanza.
4. Desconectar la fuente de 12 V, para que los motores y los solenoides no puedan moverse.
5. Guardar el enchufe consigo, o bloquearlo o señalizarlo, para que nadie lo vuelva a conectar durante el trabajo.
6. Verificar que nada se mueve: el molinillo no arranca y el elevador no se mueve al intentarlo desde la app.

Trabajar con la máquina energizada solo para ajustes que lo requieran, como la [calibración](../maintenance/calibration). En ese caso, usar **Manual**, mantener las protecciones activadas, mantener el molinillo desenchufado cuando no se lo necesite, y no poner las manos en el elevador ni en la rueda mientras se mantiene un botón.

## Primer encendido {#first-power-up}

Seguir la lista de verificación de [Hardware](../reference/hardware), y además:

1. Empezar con el molinillo desenchufado de la red y la balanza vacía. El controlador pone la balanza en cero al arrancar.
2. Verificar que nada se mueve cuando arranca el Arduino. El firmware arranca en **Manual** con las protecciones activadas.
3. Verificar que el relé queda apagado. Algunos módulos de relé se activan cuando su entrada está en bajo, y encenderían el molinillo.
4. Presionar el botón de emergencia y verificar que todo se detiene y que **Restablecer** se rechaza hasta soltarlo.
5. Mover cada parte en **Manual**: elevador, rueda, empujador de pastilla, empujador de tapa. Verificar que el elevador se detiene solo en ambos extremos.
6. Hacer un lote con el molinillo todavía desenchufado.
7. Recién entonces enchufar el molinillo y hacer las pruebas de [Firmware](../reference/firmware) que lo necesitan.

## Páginas relacionadas

- [Problemas frecuentes](./troubleshooting)
- [Limpieza y cuidado](../maintenance/cleaning)
- [Hardware](../reference/hardware)
