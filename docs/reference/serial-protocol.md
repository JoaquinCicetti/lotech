<script setup>
import { withBase } from 'vitepress'
</script>

# Protocolo serie

Texto plano por USB a **115200 baudios**. Los comandos terminan en `\n`, y las líneas del controlador en `\r\n`. Los comandos se pueden escribir en la consola de la app (**Registro**), también en el <a :href="withBase('/simulator/')" target="_self">simulador</a>, que no tiene `RELAY_TEST`, `DOSING_STEPS` ni `RECOVER_STATE`. Durante un lote la consola solo acepta consultas, `PAUSE`, `STOP` y `EMERGENCY_STOP`.

## Un lote de una pastilla

```mermaid
sequenceDiagram
  participant App
  participant C as Controlador
  App->>C: STATUS
  C-->>App: STATUS:MODE:MANUAL,STATE:INICIO,PILLS:0,PAUSED:0,EMERGENCY:0
  App->>C: GET:DELAYS, GET:DOSING, GET:ELEVATOR, GET:TIMEOUTS
  C-->>App: La configuración actual
  App->>C: MODE:AUTO
  C-->>App: MODE:AUTO
  App->>C: SET_DOSING:42,1,800
  C-->>App: DOSING:UPDATED
  App->>C: START
  C-->>App: AUTO:STARTED
  C-->>App: STATE:ASCENSOR
  loop Una vez por pastilla
    C-->>App: STATE:DOSIF
    C-->>App: STATE:PESAJE
    C-->>App: WEIGHT:1.0020 g
    C-->>App: STATE:TRASPASO
    C-->>App: PILLS:1/1
  end
  C-->>App: STATE:MOLIENDA, DESCARGA, CIERRE, RETIRO
  C-->>App: CYCLE:COMPLETE
  App->>C: RESET
  C-->>App: SYSTEM:RESET_COMPLETE
```

Mientras tanto, el controlador envía `HB:` cada 5 segundos.

## Comandos

### Control del lote (modo auto)

| Comando | Efecto |
| --- | --- |
| `MODE:AUTO`, `MODE:MANUAL` | Cambia el modo, lo que detiene todo lo que se estuviera moviendo. Manual además pausa un lote en curso. Auto activa los controles de seguridad. |
| `START` | Inicia un lote |
| `PAUSE`, `RESUME` | Detiene el hardware, y luego vuelve a ejecutar la etapa actual desde el principio. Una dosis ya empezada solo se termina. Fuera de un lote, `PAUSE` no detiene nada, aunque responde `AUTO:PAUSED`. |
| `STOP` | Detiene todo, borra la cuenta y vuelve a `INICIO` |
| `EMERGENCY_STOP` | Detiene todo, borra la cuenta y vuelve a `INICIO`. Funciona en cualquier modo. |
| `RESET` | Borra errores, emergencias y pausas, y vuelve a `INICIO`. Funciona en cualquier modo. Se rechaza mientras el botón de emergencia está presionado. |
| `CLEAR_STATE` | Vuelve a `INICIO` sin borrar una emergencia |
| `RECOVER_STATE` | No usar. Está sin terminar: salta a `INICIO` sin detener lo que está funcionando ni borrar una pausa. |

### Mover partes

Durante una emergencia el controlador rechaza todos los comandos que mueven o alimentan algo, y `RESUME`.

Salvo donde se indica, estos comandos también funcionan en modo auto, la mayoría con un `WARNING:MANUAL_CMD_IN_AUTO`. No enviarlos durante un lote.

| Comando | Efecto |
| --- | --- |
| `ELEVATOR_UP`, `ELEVATOR_DOWN`, `ELEVATOR_STOP` | Elevador. No puede bajar mientras el molinillo funciona. |
| `HOME` | Baja el elevador |
| `DISPENSE_ONE` | Gira la rueda un compartimento (solo en modo manual) |
| `DOSING_STEPS:n` | Gira la rueda `n` pasos (solo en modo manual) |
| `DOSING_FWD`, `DOSING_BWD`, `DOSING_STOP` | Gira la rueda de forma continua |
| `TRANSFER_OPEN`, `TRANSFER_CLOSE` | Solenoide de traspaso |
| `CAP_PUSH`, `CAP_RETRACT` | Solenoide de la tapa |
| `GRINDER_ON`, `GRINDER_OFF` | Molinillo. `GRINDER_ON` se ignora en modo auto. |
| `RELAY_TEST` | Hace funcionar el molinillo 0,6 s para probar el relé (solo en modo manual, con los mismos controles que `GRINDER_ON`). Mientras tanto bloquea todo lo demás, **incluido el botón de emergencia**. |
| `LOADCELL_TEST`, `LOADCELL_TARE` | Lee o pone en cero la balanza. La puesta en cero se rechaza mientras el molinillo o un solenoide están encendidos. |
| `RESTRICTIONS:ON`, `RESTRICTIONS:OFF` | Controles de seguridad. No se pueden desactivar en modo auto. |

### Configuración

La configuración se guarda en la EEPROM, salvo los colores de LED fijados por índice o rango, que necesitan `SET_LED:SAVE`.

| Comando | Valores |
| --- | --- |
| `SET_DELAYS:settle:1500,weight:2000,…` | Milisegundos. Claves: `settle`, `weight`, `transfer`, `grind`, `cap`, `elevUp`, `elevDown`. Se puede enviar solo algunas. |
| `SET_DOSING:42,10,800` | Divisiones de la rueda (1 a 128), tamaño del lote (1 a 200) y velocidad del motor en pasos/s (opcional). La velocidad solo afecta al giro continuo. |
| `SET_PROXIMITY:300,100` | Distancia del sensor en mm con el elevador **abajo**, y luego **arriba** |
| `SET_ELEVATOR:speed:800` | Pasos/s, de 100 a 2000 |
| `SET_TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` | Tiempos máximos de funcionamiento en milisegundos. 0 quita el límite, así que no enviarlo. |
| `SET_LOADCELL:2280,0.05` | Factor de calibración, y luego el cambio mínimo a informar en gramos |
| `SET_LED:ALL,r,g,b` | También `SET_LED:index,r,g,b`, `RANGE,start,end,r,g,b`, `BRIGHTNESS,value`, `CLEAR` y `SAVE` |
| `RESET:SETTINGS` | Restaura los valores por defecto, salvo los tiempos máximos de funcionamiento y la configuración de la balanza |

::: tip Divisiones de la rueda
El controlador espera el **doble** de la cantidad de compartimentos de la rueda, así que una rueda de 21 compartimentos es `42`. La app hace esta conversión automáticamente.
:::

### Consultas

| Comando | Respuesta |
| --- | --- |
| `STATUS` | `STATUS:MODE:AUTO,STATE:INICIO,PILLS:0,PAUSED:0,EMERGENCY:0`. Los firmwares anteriores no envían los dos últimos. |
| `GET:DELAYS` | `DELAYS:settle:1500,weight:2000,…` |
| `GET:DOSING` | `DOSING:divisions:42,lot_size:10,motor_speed:800` |
| `GET:ELEVATOR` | `ELEVATOR:speed:800,min_speed:100,max_speed:2000` |
| `GET:TIMEOUTS` | `TIMEOUTS:transfer_max:10000,cap_max:10000,grinder_max:30000` |

No hay consulta para las distancias del sensor, la balanza ni las luces.

## Mensajes del controlador

| Mensaje | Significado |
| --- | --- |
| `STATE:PESAJE` | Cambió la [etapa](../guide/how-it-works) |
| `PROGRESS:PESAJE,2000` | Duración esperada de la etapa en milisegundos |
| `PILLS:3/10` | Pastillas hechas y tamaño del lote |
| `WEIGHT:1.0020 g` | Peso. Se envía cada 200 ms durante el pesaje y cada segundo en modo manual. Durante el pesaje también hay una forma más larga, `WEIGHT:1.0020g STABLE:NO …`. |
| `PROX:103,POS:UP` | Distancia al elevador en mm, y `UP`, `MID` o `DOWN`. Se envía cuando cambia. |
| `DOSING:FWD`, `DOSING:STOPPED` | Movimiento de la rueda |
| `GRINDER:ON`, `TRANSFER:OPEN`, `CAP:PUSHED` | Estado de los actuadores. Los opuestos son `OFF`, `CLOSED` y `RETRACTED`. |
| `MODE:MANUAL`, `RESTRICTIONS:ENABLED` | Cambió el modo o los controles de seguridad. Los opuestos son `AUTO` y `DISABLED`. |
| `PAUSED:1`, `PAUSED:0` | El lote se pausó o se reanudó |
| `HB:INICIO,15100,R:ON` | Latido cada 5 s: etapa, tiempo encendido en milisegundos, controles de seguridad |
| `CYCLE:COMPLETE` | El lote terminó |
| `EMERGENCY:BUTTON_PRESSED`, `EMERGENCY:BUTTON_RELEASED` | El botón de emergencia. Soltarlo no termina la emergencia, aunque a continuación llega `EMERGENCY:DEACTIVATED`. |
| `EMERGENCY:STOPPED` | Respuesta a `EMERGENCY_STOP` |
| `SYSTEM:RESET_COMPLETE` | Respuesta a `RESET` |
| `LOTECH Controller v1.0` | El controlador arrancó. Si había un lote, se perdió. |
| `ERROR:…`, `WARNING:…` | Se muestran al operador, con algunas excepciones |
| `DEBUG:…`, `ENTRY:…` | Diagnóstico. Se pueden ignorar. |

Se pueden agregar mensajes nuevos, así que conviene ignorar cualquier línea que no se reconozca.
