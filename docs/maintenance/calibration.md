# Calibración

Cada máquina necesita ajustar tres cosas: la balanza, la rueda dosificadora y las posiciones extremas del elevador. Hacerlo después del armado, después de cambiar una pieza, y cada vez que los pesos o los movimientos parezcan incorrectos.

Todo se hace en modo **Manual** y en el panel **Configuración**. Los ajustes quedan bloqueados mientras corre un lote. Ver [Ajustes](../reference/settings) para cada valor y su rango.

::: warning
La calibración requiere la máquina energizada. Mantener el molinillo desenchufado de la red salvo que un paso lo necesite, mantener las protecciones activadas, y no poner las manos en el elevador ni en la rueda mientras se mantiene un botón. Ver [Seguridad](../guide/safety).
:::

## Balanza {#scale}

El peso es la señal de la celda de carga dividida por el **Factor de calibración**, después de restar el cero (tara). La app muestra el resultado tal como lo envía el controlador, sin modificarlo.

### Cero (tara) {#tare}

El controlador pone la balanza en cero:

- al arrancar, por eso hay que **encender la máquina con la balanza vacía**;
- después de cada pastilla de un lote, salvo la última;
- al presionar **Poner en cero**, en el grupo **Balanza** del modo **Manual**, que envía `LOADCELL_TARE`.

Para ponerla en cero a mano:

1. Pasar a **Manual**.
2. Verificar que la balanza esté vacía y quieta.
3. Presionar **Poner en cero**.
4. En **Registro**, verificar que aparezca `LOADCELL:TARED`.

| Mensaje en **Registro** | Significado |
| --- | --- |
| `LOADCELL:TARED` | Listo |
| `ERROR:TARE_BLOCKED_PARTS_ON` | Rechazado, porque el molinillo o un solenoide estaban encendidos. Apagarlos y repetir. |
| `LOADCELL:TARE_NOT_READY` | El amplificador (HX711) no respondió. Revisar su cableado. |
| `LOADCELL:TARE_TIMEOUT` | Tardó más de 2 s. Revisar su cableado. |

### Factor de calibración {#calibration-factor}

Se necesita un objeto de peso conocido, idealmente parecido al de las pastillas. Qué pesas de referencia usar está por confirmar con Lotec.

1. **Asegurar que el controlador use el factor que muestra la pantalla.** El controlador no puede informar su factor, así que la app puede mostrar otro. En **Configuración**, grupo **Balanza**, cambiar **Factor de calibración** a otro valor y volver al original. Cada cambio envía el factor y el **Cambio mínimo** con `SET_LOADCELL:factor,cambio`, y el controlador responde `LOADCELL:CALIBRATION_SET:` con el valor.
2. Pasar a **Manual**, vaciar la balanza y presionar **Poner en cero**.
3. Apoyar el objeto de referencia y esperar a que quede quieto.
4. Leer el peso en las lecturas de la derecha. En **Manual**, el controlador lo envía cada segundo. También se puede escribir `LOADCELL_TEST` en **Registro**, que responde `WEIGHT:` con dos decimales.
5. Calcular el nuevo factor:

   *factor nuevo = factor actual × peso leído ÷ peso real*

   Por ejemplo, si el factor es 2280 y una pesa de 20 g marca 19 g, el factor nuevo es 2280 × 19 ÷ 20 = 2166.
6. Ingresarlo en **Factor de calibración**. La app acepta de 100 a 10 000.
7. Retirar el objeto, presionar **Poner en cero** y repetir desde el paso 3 para verificar.

El factor por defecto es 2280, tanto en la app como en el firmware. Se guarda en la EEPROM del controlador y se recupera después de un reinicio.

::: tip Si el peso baja al apoyar algo
Los cables de señal de la celda de carga están invertidos. Ver [Hardware](../reference/hardware), sección de la celda de carga.
:::

### Cambio mínimo {#smallest-change}

**Cambio mínimo** hace que el controlador ignore los cambios menores que ese valor. El valor por defecto es 0,05 g, y la app acepta de 0,001 a 1 g. Un valor más alto da una lectura más estable pero oculta diferencias pequeñas. Para pastillas livianas, bajarlo.

## Rueda dosificadora {#wheel}

### Compartimentos {#wheel-slots}

En el grupo **Rueda dosificadora**, ajustar **Compartimentos de la rueda** a la cantidad de compartimentos de la rueda instalada. Contarlos. La app acepta de 1 a 64.

La app envía el doble de ese número al controlador (`SET_DOSING:divisiones,lote,velocidad`). El controlador gira la rueda esta cantidad de pasos por pastilla:

*pasos por compartimento = 1600 ÷ compartimentos*, redondeado hacia abajo

1600 pasos es una vuelta del motor con micropasos de 1/8, que debe elegir el cableado del driver. Ver [Hardware](../reference/hardware), sección de los motores.

| Compartimentos | Pasos por compartimento | Pasos perdidos por vuelta |
| --- | --- | --- |
| 10 | 160 | 0 |
| 16 | 100 | 0 |
| 20 | 80 | 0 |
| 21 | 76 | 4 |
| 32 | 50 | 0 |

Cuando 1600 no se divide en partes exactas, la rueda se atrasa un poco en cada vuelta. Es un problema conocido, ver [Firmware](../reference/firmware).

::: warning Ajustarlo una vez después de actualizar el firmware
Las placas configuradas con un firmware anterior pueden haber guardado una cantidad incorrecta de compartimentos. Ajustar **Compartimentos de la rueda** una vez después de cargar el firmware actual.
:::

### Verificar la rueda {#check-the-wheel}

1. Pasar a **Manual**.
2. Alinear un compartimento con el punto de caída. En **Registro** se puede escribir `DOSING_STEPS:n` para girar la rueda `n` pasos, con signo negativo para volver.
3. Presionar **1 pastilla**. **Registro** muestra `DOSING:STEPS:` con los pasos usados.
4. El compartimento siguiente debe detenerse en el mismo lugar. Presionar tantas veces como compartimentos haya, y verificar que la rueda dio exactamente una vuelta.

**Velocidad**, en **Rueda dosificadora**, solo afecta el giro continuo con **Girar**. La app la envía como rad/s × 400 pasos/s.

## Elevador {#elevator}

El sensor de distancia está encima del elevador, así que una distancia **menor** significa **más arriba**. El controlador considera que el elevador está:

- **arriba** cuando la distancia es como máximo **Distancia con el elevador arriba**, 100 mm por defecto;
- **abajo** cuando la distancia es como mínimo **Distancia con el elevador abajo**, 300 mm por defecto.

Una vez en un extremo, el elevador tiene que alejarse 20 mm para dejar de estar en él. La app acepta de 50 a 120 mm para arriba y de 121 a 400 mm para abajo. Las dos se envían juntas, con `SET_PROXIMITY:abajo,arriba`, así que cambiar una también envía la otra.

### Medir las posiciones extremas {#measure}

1. Pasar a **Manual**, con las protecciones activadas y el molinillo desenchufado.
2. Abrir **Registro**. Cada vez que la distancia cambia más de 5 mm, el controlador envía `PROX:distancia,POS:posición`, donde la posición es `UP`, `MID` o `DOWN`.
3. Mantener **Bajar** hasta que el elevador llegue a su posición de trabajo más baja. Anotar la distancia.
4. Mantener **Subir** hasta que llegue a su posición de trabajo más alta, con un frasco puesto. Anotar la distancia.
5. En **Configuración**, grupo **Elevador**, ajustar **Distancia con el elevador arriba** un poco por encima de la distancia medida arriba, y **Distancia con el elevador abajo** un poco por debajo de la medida abajo. El margen a dejar está por confirmar en la máquina.

Si en el paso 3 o 4 el elevador se detiene antes de llegar, alcanzó el límite actual o su tiempo máximo. Cambiar el límite y repetir.

### Tiempos máximos {#time-limits}

**Tiempo máximo de subida** y **Tiempo máximo de bajada**, 4000 ms por defecto, son lo que el elevador puede tardar. Si no llega a tiempo, el lote se detiene con *El elevador no llegó arriba* o *abajo*. Cronometrar un recorrido completo con la **Velocidad** configurada y dejar un margen.

### Verificar el elevador {#check-the-elevator}

1. En **Manual**, mantener **Subir**. El elevador se detiene solo arriba, y **Registro** muestra `POS:UP`.
2. Mantener **Bajar**. Se detiene solo abajo, con `POS:DOWN`.
3. Hacer un lote con el molinillo desenchufado. Debe llegar a la **molienda** y terminar sin error del elevador.

## Después de calibrar

- Hacer un lote con el molinillo desenchufado y revisar el reporte.
- Anotar los valores. El controlador no puede informar el factor de calibración ni las distancias del sensor, así que una nota es la única forma de recuperarlos en otra computadora.
