<script setup>
import { withBase } from 'vitepress'
</script>

# CSV format

The app saves one CSV report per batch. It is built in `app/src/renderer/src/store/pillTrackingStore.ts` (`exportCycleData`) and saved by `machine/actions.ts` (`saveReport`).

## When it is saved

- **When a batch finishes**, the app asks where to save it.
- **After Cancelar lote** (cancel batch), it asks too, with what was recorded so far.
- **At any time**, from the readings on the right: **Exportar hasta ahora** (export so far) during a batch, or **Exportar lote …** (export batch) for the last one.

The app keeps the current batch and the last 10 finished ones, but only the current or the last one can be exported from the screen. In the <a :href="withBase('/simulator/')" target="_self">simulator</a>, the report is a download.

## File name

`lotech_<batch>_<date>T<time>.csv`, for example `lotech_L-0412_2026-12-05T17-03-22.csv`.

- `<batch>` is the **Número de lote** (batch number) as typed.
- The date and time are when the file is saved, in **UTC**, not local time, with `-` instead of `:`.

## Contents

The file has a summary, an empty line, and one row per pill.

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

The weights in this example are made up.

### Summary

| Row | Contents |
| --- | --- |
| `Número de Lote:` | Batch number |
| `Hora de Inicio:` | When **Iniciar lote** was confirmed, local time |
| `Hora de Fin:` | When the batch ended, or `En Progreso` (in progress) for an export during a batch |
| `Resultado:` | `Completo` (finished), `Cancelado por el operador` (cancelled by the operator), `Interrumpido por parada` (interrupted by a stop), `Interrumpido por error` (interrupted by a fault), or `En Progreso` |
| `Total de Píldoras:` | Pills recorded. It can be less than the batch size if the batch did not finish. |
| `Peso Promedio (mg):` | Mean weight, 2 decimals, or `N/D` with no pills |
| `Peso Mínimo (mg):`, `Peso Máximo (mg):` | Lightest and heaviest pill |
| `Desviación Estándar:` | Standard deviation in mg, over all the pills (divided by *n*, not *n* − 1) |

### Pill rows

| Column | Contents |
| --- | --- |
| `Píldora #` | 1, 2, 3… in the order recorded |
| `Peso (mg)` | Weight in **milligrams**, 4 decimals |
| `Marca de Tiempo` | When the pill was counted, after it was pushed off the scale, local time |

Each weight is the average of the readings the controller sent during the **Pesaje** (weigh) stage for that pill. With more than 10 readings, the highest and lowest tenth are left out first. The readings are the scale's, as the controller sends them, converted from grams to milligrams. The app does not adjust them. An empty slot shows as about 0 mg, and two pills at once as about twice the weight. See [FAQ](../guide/faq#weights).

## Format details

| | |
| --- | --- |
| Separator | Comma (`,`) |
| Decimal mark | Point (`.`), whatever the computer's language |
| Quotes | None |
| Line ends | `\n` |
| Encoding | UTF-8. The desktop app writes no BOM. The simulator's download has one. |
| Dates and times | In the computer's regional format, written with `toLocaleString()` |

::: warning Two things that break columns
- The date and time usually contain a comma, as in `5/12/2026, 14:03:22`. Since nothing is quoted, they end up in **two columns**: the date, then the time.
- A comma in the batch number also splits it. Avoid commas in **Número de lote**.
:::

## Opening it with a Spanish locale

A spreadsheet set to Spanish expects `;` between columns and `,` as the decimal mark, which is the opposite of this file. Opening it with a double click usually puts everything in one column, or reads `1001.8000` as a much larger number. Import it instead.

### LibreOffice Calc

1. **Archivo › Abrir** and choose the file. The **Importar texto** dialog opens.
2. **Juego de caracteres:** Unicode (UTF-8).
3. **Idioma:** Inglés (EE. UU.). This makes the point the decimal mark.
4. **Opciones de separador:** *Separado por*, with only **Coma** ticked.
5. **Aceptar**.

### Excel (Microsoft 365)

1. **Datos › Obtener datos › Desde archivo › Desde texto/CSV**, and choose the file.
2. **Origen del archivo:** 65001: Unicode (UTF-8). Without it, accents show as `Ã­`.
3. **Delimitador:** Coma.
4. **Detección de tipo de datos:** No detectar tipos de datos.
5. **Transformar datos**. Select the `Peso (mg)` column, then **Cambiar tipo › Usar configuración regional…**, **Número decimal**, **Inglés (Estados Unidos)**.
6. **Cerrar y cargar**.

The menu names depend on the Excel version. With the older **Asistente para importar texto**, choose UTF-8, *Delimitados*, *Coma*, and in **Avanzadas** set the decimal separator to `.`.

Either way, the date splits into two columns, so the summary rows have two or three columns and the pill rows four. Put the summary in another sheet if you want a clean table.
