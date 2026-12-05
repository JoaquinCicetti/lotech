# ADR-004: Estado de la app

**Estado:** aceptada. Reescrita para describir lo que se construyó. La primera versión era una propuesta, en `app/adr/`.

## Contexto

La app empezó con un único store grande que mezclaba la conexión, la máquina, la configuración y la interfaz. Era difícil distinguir lo que se sabía de la máquina de lo que el operador solo había pedido.

## Decisión

Usar un store pequeño de [Zustand](https://zustand.docs.pmnd.rs/) por tema, y mantener los comandos como funciones simples fuera de los stores.

| Store | Contenido | Se conserva al cerrar |
| --- | --- | --- |
| `connectionStore` | Puerto, salud de la conexión, líneas recientes | No |
| `controllerStateStore` | Lo que informó el controlador: etapa, pausa, fallas, sensores, partes | No |
| `settingsStore` | Configuración de la máquina y luces | Sí |
| `pillTrackingStore` | El lote actual y los últimos 10 | Sí |
| `alarmStore` | Las últimas 100 alarmas | Sí |
| `uiStore` | Modo y panel abierto | No |
| `cameraStore` | Cámara 3D | No |
| `coverStore` | La cubierta del simulador | No |

La acompañan tres reglas:

- El estado de la máquina solo cambia cuando lo informa el controlador. Una parada o un inicio enviados se guardan aparte, como pendientes.
- `getMachineStatus()` convierte ese estado en la frase que ve el operador, y `getPermissions()` en qué controles funcionan. Algunos componentes agregan una regla propia, como **Bajar** mientras funciona el molinillo.
- Después de conectar, no se supone nada hasta que el controlador responde a `STATUS`.

## Consecuencias

- Las reglas sobre qué está permitido están en un solo archivo, y se prueban sin pantalla.
- La configuración de la máquina existe dos veces: en la EEPROM del controlador y en la app. La app lee parte de ella al conectarse, pero no las distancias del sensor, la calibración ni las luces.
- El `appStore` original sigue existiendo. Solo lo lee la animación de la rueda y del elevador, y nada escribe los valores que lee, así que habría que quitarlo.
