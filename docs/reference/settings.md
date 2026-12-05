# Ajustes

Cada ajuste, dónde se cambia y dónde se guarda. Los valores salen de `app/src/renderer/src/constants/settings.ts`, `components/panels/SettingsPanel.tsx`, `controller/src/config.h` y `controller/src/state_persistence.cpp`.

## Dónde se guardan

- **El controlador** guarda sus ajustes en la EEPROM. Cada comando `SET_…` los guarda en el momento, así que se conservan después de un reinicio. Al arrancar, solo los recupera si su suma de verificación es correcta; si no, usa los valores por defecto e imprime `SETTINGS:USING_DEFAULTS`. Un valor fuera de rango al leerlo se reemplaza por el valor por defecto.
- **La app** guarda su propia copia en su almacenamiento local (`lotech-settings`). Al conectarse, le pide al controlador los tiempos, la rueda, la velocidad del elevador y los tiempos máximos (`GET:DELAYS`, `GET:DOSING`, `GET:ELEVATOR`, `GET:TIMEOUTS`) y muestra esos valores. **No puede pedirle el factor de calibración, el cambio mínimo, las distancias del sensor ni las luces**, así que para esos muestra el último valor enviado desde esta computadora.
- Los ajustes quedan bloqueados mientras corre un lote y mientras la máquina no responde.
- La app mantiene cada valor dentro de su rango: si se escribe un número fuera de él, usa el extremo más cercano.

## Elevador

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Tiempo máximo de subida** | 4000 | ms | 1000–20 000 | `SET_DELAYS:elevUp:…` | Si el elevador no llega arriba en este tiempo, el lote se detiene con error. En **Manual** detiene el motor. |
| **Tiempo máximo de bajada** | 4000 | ms | 1000–20 000 | `SET_DELAYS:elevDown:…` | Lo mismo, abajo |
| **Distancia con el elevador arriba** | 100 | mm | 50–120 | `SET_PROXIMITY:abajo,arriba` (segundo valor) | Con esta distancia o menos, el elevador está arriba |
| **Distancia con el elevador abajo** | 300 | mm | 121–400 | `SET_PROXIMITY:abajo,arriba` (primer valor) | Con esta distancia o más, el elevador está abajo |
| **Velocidad** | 800 | pasos/s | 100–2000 | `SET_ELEVATOR:speed:…` | Velocidad del motor del elevador |

Las dos distancias siempre se envían juntas. Ver [Calibración](../maintenance/calibration#elevator).

## Rueda dosificadora

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Pastillas por lote** | 10 | pastillas | 1–64 | `SET_DOSING:divisiones,lote,velocidad` (segundo valor) | Valor por defecto del próximo lote. También se pide al iniciar cada lote. El firmware acepta 1–200. |
| **Compartimentos de la rueda** | App 20, firmware 21 | compartimentos | 1–64 | `SET_DOSING` (primer valor, el **doble** de los compartimentos) | Pasos por pastilla: 1600 ÷ compartimentos. El firmware acepta 1–128 divisiones. |
| **Velocidad** | 2 (800 pasos/s) | rad/s | 0,1–4 | `SET_DOSING` (tercer valor, × 400 pasos/s) | Solo el giro continuo, con **Girar** |
| **Espera después de dosificar** | 1500 | ms | 100–10 000 | `SET_DELAYS:settle:…` | Pausa después de que la rueda se detiene, para que la pastilla quede quieta en la balanza |

Los dos valores por defecto de los compartimentos son distintos: el de la app solo vale hasta que el controlador responde por primera vez e informa el suyo. La app envía los tres valores de la rueda juntos, y otra vez al iniciar cada lote. Ver [Calibración](../maintenance/calibration#wheel).

## Balanza

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Tiempo máximo de pesaje** | 2000 | ms | 100–10 000 | `SET_DELAYS:weight:…` | Si el peso no se estabiliza en ese tiempo, el lote sigue y avisa |
| **Factor de calibración** | 2280 | – | 100–10 000 | `SET_LOADCELL:factor,cambio` | Convierte la señal de la celda de carga a gramos. El firmware acepta cualquier valor mayor que 0. |
| **Cambio mínimo** | 0,05 | g | 0,001–1 | `SET_LOADCELL:factor,cambio` | Se ignoran los cambios menores. Al recuperarlo, el firmware acepta 0–10 g. |

El factor y el cambio mínimo siempre se envían juntos. `config.h` también define `CALIBRATION_FACTOR_DEFAULT 420`, pero el firmware no lo usa: la balanza arranca con 2280. Ver [Calibración](../maintenance/calibration#scale).

## Empuja pastilla

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de empuje** | 1200 | ms | 100–10 000 | `SET_DELAYS:transfer:…` | Cuánto tiempo mantiene encendido el solenoide la etapa de **traspaso** |
| **Tiempo máximo encendido** | 10 000 | ms | 1000–30 000 | `SET_TIMEOUTS:transfer_max:…` | El solenoide se apaga después de este tiempo, salvo con las protecciones desactivadas |

## Molinillo

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de molienda** | 5000 | ms | 100–20 000 | `SET_DELAYS:grind:…` | Duración de la etapa de **molienda** |
| **Tiempo máximo encendido** | 30 000 | ms | 1000–120 000 | `SET_TIMEOUTS:grinder_max:…` | El molinillo se apaga después de este tiempo, salvo con las protecciones desactivadas |

## Empuja tapa

| En la app | Por defecto | Unidad | Rango en la app | Comando | Afecta |
| --- | --- | --- | --- | --- | --- |
| **Tiempo de empuje** | 2500 | ms | 100–10 000 | `SET_DELAYS:cap:…` | Duración de la etapa de **cierre** |
| **Tiempo máximo encendido** | 10 000 | ms | 1000–30 000 | `SET_TIMEOUTS:cap_max:…` | El solenoide se apaga después de este tiempo, salvo con las protecciones desactivadas |

La app envía los siete tiempos en un solo `SET_DELAYS` y los tres tiempos máximos en un solo `SET_TIMEOUTS`.

::: danger No enviar 0 como tiempo máximo
`SET_TIMEOUTS` con 0 elimina el límite. La app no lo permite, pero la consola sí.
:::

## Luces

| En la app | Por defecto | Rango | Comando | Se guarda |
| --- | --- | --- | --- | --- |
| **Brillo** | 128 | 0–255 | `SET_LED:BRIGHTNESS,valor` | EEPROM, en cada cambio |
| **Color** de todos los LED | Apagados | RGB 0–255 | `SET_LED:ALL,r,g,b` | EEPROM |
| **Color** de algunos LED | Apagados | RGB 0–255 | `SET_LED:índice,r,g,b` y `SET_LED:RANGE,inicio,fin,r,g,b`, luego `SET_LED:SAVE` | EEPROM, después de `SAVE` |

La tira tiene 30 LED, numerados del 0 al 29.

## Solo en la app

| Ajuste | Dónde | Se guarda |
| --- | --- | --- |
| **Tema claro** / **Tema oscuro** | **Configuración** | App (`theme`) |
| Último puerto, para reconectar | Pantalla de conexión | App (`lotech_autoconnect_port`). **Desconectar** lo borra. |

La app también guarda el lote en curso y los últimos 10 terminados (`pill-tracking-storage`), y el historial de alarmas (`lotech-alarms`).

## Comandos sin ajuste en la app

| Comando | Por defecto | Efecto | Se guarda |
| --- | --- | --- | --- |
| `MODE:AUTO`, `MODE:MANUAL` | Manual en cada arranque | El modo | No |
| `RESTRICTIONS:ON`, `RESTRICTIONS:OFF` | Activadas | Las protecciones. **Desactivar…** en **Manual** envía `OFF`. Auto las activa. | No |
| `RESET:SETTINGS` | – | Restablece los valores por defecto de los tiempos, la rueda, el tamaño del lote, las velocidades, las distancias del sensor y las luces. No los tiempos máximos ni la balanza. | EEPROM |

Ver [Protocolo serie](./serial-protocol) para todos los comandos.

## Fijos en el firmware

Están en `controller/src/config.h` y solo cambian editándolo y [cargando el firmware](../maintenance/assembly#firmware-upload).

| Constante | Valor | Significado |
| --- | --- | --- |
| `STEPS_PER_REVOLUTION` | 1600 | Pasos por vuelta del motor, 200 × micropasos de 1/8 |
| `ELEVATOR_ACCELERATION` | 500 | pasos/s² (definida, pero el elevador se mueve a velocidad constante) |
| `DOSING_ACCELERATION` | 800 | pasos/s² de la rueda |
| `DOSING_MAX_SPEED` | 2000 | pasos/s, velocidad máxima de la rueda al dosificar |
| `ELEVATOR_MIN_SPEED`, `ELEVATOR_MAX_SPEED` | 100, 2000 | pasos/s |
| `WHEEL_DIVISIONS_MAX` | 128 | 64 compartimentos |
| `LOT_SIZE_MAX` | 200 | Pastillas por lote en el firmware |
| `LED_STRIP_COUNT` | 30 | LED |
| `HEARTBEAT_INTERVAL` | 5000 | ms entre mensajes `HB:` |
| Histéresis del elevador | 20 mm | En `hardware.cpp`. Lo que el elevador debe alejarse de un extremo para dejarlo. |
| Tiempo máximo de la tara | 2000 ms | En `hardware.h` |
