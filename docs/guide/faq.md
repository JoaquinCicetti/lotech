<script setup>
import { withBase } from 'vitepress'
</script>

# Preguntas frecuentes

## Pesos {#weights}

### ¿Por qué los pesos varían de una pastilla a otra?

Una parte se debe a las pastillas mismas. El resto viene de la balanza:

- La app muestra y guarda la lectura de la balanza tal como la envía el controlador. No la filtra ni la ajusta.
- Para cada pastilla, el reporte guarda el promedio de las lecturas tomadas durante la etapa de **pesaje**. Con más de 10 lecturas, primero descarta el décimo más alto y el más bajo.
- El controlador ignora los cambios menores que **Cambio mínimo**, 0,05 g por defecto. Bajarlo para pastillas livianas.
- La balanza se pone en cero después de cada pastilla, salvo la última. Las vibraciones, una pastilla que todavía rueda o el polvo sobre la balanza aparecen en la lectura.
- Con el firmware actual, el peso casi nunca se detecta como estable, así que probablemente cada pastilla usa todo el tiempo de pesaje, 2 s por defecto. Ver los problemas conocidos en [Firmware](../reference/firmware).

Si todos los pesos se desvían en la misma proporción, [calibrar la balanza](../maintenance/calibration).

### Una pastilla aparece con unos 0 g. ¿Qué pasó?

Probablemente su compartimento estaba vacío. Nada verifica que haya caído una pastilla, así que un compartimento vacío cuenta igual como pastilla, y el reporte muestra un peso de unos 0 g. Dos pastillas juntas aparecen con el doble del peso, aproximadamente. Revisar el CSV después de cada lote.

### ¿Por qué el CSV dice mg y la pantalla dice g?

La pantalla muestra gramos, como los envía el controlador. El reporte multiplica por 1000 y guarda miligramos. Ver [Formato del CSV](../reference/csv-format).

## Lotes

### ¿Cuántas pastillas puede tener un lote?

De 1 a 64 en la app. El firmware acepta hasta 200, pero la app no permite pedir más de 64.

### ¿Se puede usar la máquina sin el sensor de distancia?

No está soportado. El sensor es la única forma en que el controlador sabe dónde está el elevador. Sin él, el controlador recurre a los tiempos máximos del elevador, y el control de seguridad del molinillo (elevador arriba) pierde sentido. Si el sensor no arranca, el **Registro** muestra `PROX:INIT_FAIL` al iniciar el Arduino. Reparar el sensor antes de hacer lotes. Ver los problemas conocidos en [Firmware](../reference/firmware).

### ¿Qué pasa si se desconecta el cable USB durante un lote?

El controlador no se entera: el lote sigue solo y **PARAR TODO** no le llega. Después de 7 segundos sin datos, la app muestra *Sin comunicación con la máquina* y genera una alarma.

1. Si hace falta detener la máquina, usar el botón de emergencia de la máquina.
2. Revisar el cable y presionar **Reconectar**.
3. Abrir el puerto puede reiniciar el Arduino, y en ese caso el lote se pierde. La app muestra entonces *El controlador se reinició durante un lote*. Retirar el frasco antes del próximo lote.

Las pastillas ya pesadas quedan en la app y se pueden exportar, ver la pregunta siguiente.

### ¿Dónde queda el reporte CSV?

Al terminar un lote, la app pregunta dónde guardarlo. El nombre sugerido es `lotech_<lote>_<fecha y hora>.csv`. Si se cancela, se puede exportar después desde las lecturas de la derecha: **Exportar hasta ahora** durante un lote, o **Exportar lote …** para el último. Después de **Cancelar lote**, la app también ofrece guardar lo registrado. Ver [Formato del CSV](../reference/csv-format).

### ¿Por qué no se puede presionar **Iniciar lote** o **Restablecer**?

La barra superior indica el motivo. Ver [Problemas frecuentes](./troubleshooting).

## Configuración

### ¿Los ajustes se conservan después de un reinicio?

El controlador guarda sus ajustes en la EEPROM, así que se conservan después de un reinicio, siempre que los datos guardados sean válidos. Normalmente también se conservan al cargar el firmware, pero conviene revisarlos después (por confirmar en la máquina). La app guarda su propia copia y, al conectarse, le pide al controlador la mayoría de los valores. No puede pedirle el factor de calibración, el cambio mínimo ni las distancias del sensor, así que otra computadora puede mostrar valores distintos. Ver [Ajustes](../reference/settings).

### ¿Se pueden cambiar ajustes durante un lote?

No. **Configuración** queda bloqueada mientras corre un lote y mientras la máquina no responde.

## Software

### ¿El simulador necesita la máquina?

No. El <a :href="withBase('/simulator/')" target="_self">simulador</a> funciona en el navegador con un modelo del controlador. Ver [El simulador](./simulator).

### ¿En qué computadoras funciona la app?

Las versiones publicadas traen solo un instalador para Windows. Para macOS o Linux, compilar la app desde el código, ver [Primeros pasos](./getting-started).

### ¿Cómo se actualiza la app?

Descargar el último instalador desde [Releases](https://github.com/JoaquinCicetti/lotech/releases) y ejecutarlo. Ver [Cambios](../reference/changelog) para saber qué cambió.

### ¿Cómo se actualiza el firmware?

Con PlatformIO, desde la carpeta `controller/`: `pio run --target upload`. Cerrar antes la app, porque solo un programa puede usar el puerto. Los pasos están en [Armado y piezas](../maintenance/assembly#firmware-upload).

### ¿Qué versión de firmware tiene la placa?

El firmware no informa una versión. Al arrancar siempre imprime `LOTECH Controller v1.0`. Anotar el commit que se cargó.

### ¿Lotech es un equipo certificado?

No. Es un prototipo. Ver [Seguridad](./safety).
