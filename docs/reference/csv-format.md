<script setup>
import { withBase } from 'vitepress'
</script>

# Formato del CSV

La app guarda un reporte CSV por lote. Se arma en `app/src/renderer/src/store/pillTrackingStore.ts` (`exportCycleData`) y se guarda desde `machine/actions.ts` (`saveReport`).

## Cuándo se guarda

- **Al terminar un lote**, la app pregunta dónde guardarlo.
- **Después de Cancelar lote**, también pregunta, con lo registrado hasta ese momento.
- **En cualquier momento**, desde las lecturas de la derecha: **Exportar hasta ahora** durante un lote, o **Exportar lote …** para el último.

La app conserva el lote en curso y los últimos 10 terminados, pero desde la pantalla solo se puede exportar el actual o el último. En el <a :href="withBase('/simulator/')" target="_self">simulador</a>, el reporte se descarga.

## Nombre del archivo

`lotech_<lote>_<fecha>T<hora>.csv`, por ejemplo `lotech_L-0412_2026-12-05T17-03-22.csv`.

- `<lote>` es el **Número de lote** tal como se escribió.
- La fecha y la hora son las del momento de guardar, en **UTC** y no en hora local, con `-` en lugar de `:`.

## Contenido

El archivo tiene un resumen, una línea vacía y una fila por pastilla.

```text
Reporte de Procesamiento de Píldoras - Lotech
Número de Lote:,L-0412
Hora de Inicio:,5/12/2026, 14:03:22
Hora de Fin:,5/12/2026, 14:05:10
Resultado:,Completo
Total de Píldoras:,3
Peso Promedio (mg):,1001.37
Peso Mínimo (mg):,998.20
Peso Máximo (mg):,1004.10
Desviación Estándar:,2.43

Píldora #,Peso (mg),Marca de Tiempo
1,1001.8000,5/12/2026, 14:03:31
2,998.2000,5/12/2026, 14:03:36
3,1004.1000,5/12/2026, 14:03:41
```

Los pesos de este ejemplo son inventados.

### Resumen

| Fila | Contenido |
| --- | --- |
| `Número de Lote:` | Número de lote |
| `Hora de Inicio:` | Cuándo se confirmó **Iniciar lote**, en hora local |
| `Hora de Fin:` | Cuándo terminó el lote, o `En Progreso` si se exportó durante el lote |
| `Resultado:` | `Completo`, `Cancelado por el operador`, `Interrumpido por parada`, `Interrumpido por error` o `En Progreso` |
| `Total de Píldoras:` | Pastillas registradas. Puede ser menor que el tamaño del lote si no terminó. |
| `Peso Promedio (mg):` | Peso medio, con 2 decimales, o `N/D` sin pastillas |
| `Peso Mínimo (mg):`, `Peso Máximo (mg):` | La pastilla más liviana y la más pesada |
| `Desviación Estándar:` | Desviación estándar en mg, sobre todas las pastillas (dividida por *n*, no por *n* − 1) |

### Filas de pastillas

| Columna | Contenido |
| --- | --- |
| `Píldora #` | 1, 2, 3… en el orden en que se registraron |
| `Peso (mg)` | Peso en **miligramos**, con 4 decimales |
| `Marca de Tiempo` | Cuándo se contó la pastilla, después de empujarla fuera de la balanza, en hora local |

Cada peso es el promedio de las lecturas que el controlador envió durante la etapa de **pesaje** de esa pastilla. Con más de 10 lecturas, primero se descartan el décimo más alto y el más bajo. Las lecturas son las de la balanza, tal como las envía el controlador, convertidas de gramos a miligramos. La app no las ajusta. Un compartimento vacío aparece con unos 0 mg, y dos pastillas juntas con el doble del peso, aproximadamente. Ver [Preguntas frecuentes](../guide/faq#weights).

## Detalles del formato

| | |
| --- | --- |
| Separador | Coma (`,`) |
| Separador decimal | Punto (`.`), sea cual sea el idioma de la computadora |
| Comillas | Ninguna |
| Fin de línea | `\n` |
| Codificación | UTF-8. La app de escritorio no escribe BOM. La descarga del simulador sí lo tiene. |
| Fechas y horas | En el formato regional de la computadora, escritas con `toLocaleString()` |

::: warning Dos cosas que desarman las columnas
- La fecha y la hora suelen llevar una coma, como en `5/12/2026, 14:03:22`. Como nada va entre comillas, quedan en **dos columnas**: la fecha y luego la hora.
- Una coma en el número de lote también lo divide. Evitar comas en **Número de lote**.
:::

## Abrirlo con configuración regional en español

Una planilla configurada en español espera `;` entre columnas y `,` como separador decimal, lo contrario de este archivo. Abrirlo con doble clic suele poner todo en una sola columna, o leer `1001.8000` como un número mucho mayor. Conviene importarlo.

### LibreOffice Calc

1. **Archivo › Abrir** y elegir el archivo. Se abre el diálogo **Importar texto**.
2. **Juego de caracteres:** Unicode (UTF-8).
3. **Idioma:** Inglés (EE. UU.). Así el punto se toma como separador decimal.
4. **Opciones de separador:** *Separado por*, con solo **Coma** marcada.
5. **Aceptar**.

### Excel (Microsoft 365)

1. **Datos › Obtener datos › Desde archivo › Desde texto/CSV**, y elegir el archivo.
2. **Origen del archivo:** 65001: Unicode (UTF-8). Sin esto, los acentos aparecen como `Ã­`.
3. **Delimitador:** Coma.
4. **Detección de tipo de datos:** No detectar tipos de datos.
5. **Transformar datos**. Seleccionar la columna `Peso (mg)`, luego **Cambiar tipo › Usar configuración regional…**, **Número decimal**, **Inglés (Estados Unidos)**.
6. **Cerrar y cargar**.

Los nombres de los menús dependen de la versión de Excel. Con el **Asistente para importar texto** anterior, elegir UTF-8, *Delimitados*, *Coma*, y en **Avanzadas** poner `.` como separador decimal.

En cualquier caso, la fecha se divide en dos columnas, así que las filas del resumen tienen dos o tres columnas y las de pastillas, cuatro.
