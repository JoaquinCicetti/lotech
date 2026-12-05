# Arquitectura

```mermaid
flowchart TD
  ui["Interfaz React y vista 3D<br/>iguales en las dos versiones"]
  subgraph desktop["App de escritorio"]
    preload["Preload<br/>window.serial, window.file"]
    main["Proceso principal de Electron<br/>serialport"]
    preload <-->|IPC| main
  end
  subgraph web["Simulador en el navegador"]
    browser["BrowserSerial"]
    virtual["VirtualController<br/>firmware simulado"]
    browser <--> virtual
  end
  subgraph machine["Máquina"]
    mega["Arduino Mega<br/>controller/"]
    parts["Motores, solenoides,<br/>molinillo, sensores"]
    mega <--> parts
  end
  ui <--> preload
  ui <--> browser
  main <-->|"USB, 115200 baudios"| mega
```

El **firmware** es dueño de la máquina. Ejecuta la máquina de estados, lee los sensores y aplica los controles de seguridad. La **app** envía comandos y muestra lo que informa el firmware.

## La costura entre los dos

La interfaz nunca toca un puerto serie. Usa dos objetos:

- `window.serial`: listar, abrir, escribir, cerrar y suscribirse a las líneas entrantes
- `window.file`: guardar un informe

En el escritorio, los provee el script de preload de Electron y el proceso principal hace el trabajo con la biblioteca `serialport`. En el navegador, `main.web.tsx` provee versiones respaldadas por el simulador. Todo lo que está por encima de esa línea es el mismo código.

## La app

| Ruta en `app/src/` | Contenido |
| --- | --- |
| `main/` | Proceso principal de Electron: puerto serie, diálogo de guardado, ventana |
| `preload/` | Expone `window.serial` y `window.file` |
| `renderer/src/serial/` | Interpreta las líneas entrantes y arma los comandos |
| `renderer/src/machine/` | Qué está haciendo la máquina, qué controles se permiten, alarmas y acciones de varios pasos |
| `renderer/src/store/` | [Stores de Zustand](../adr/004-app-state): conexión, estado de la máquina, configuración, registros de pastillas, alarmas, interfaz |
| `renderer/src/components/` | Paneles y controles |
| `renderer/src/components/3d/` | La escena 3D y su animación, con React Three Fiber |
| `renderer/src/simulator/` | El controlador simulado, usado solo por la versión web |

### De la máquina a la pantalla y de vuelta

```mermaid
flowchart TD
  port["Puerto serie"] -->|"serial:data, una línea"| hook["useSerialConnection"]
  hook --> reports["machineReports.ts<br/>modo, etapa, paradas, alarmas"]
  hook --> parser["parser.ts<br/>sensores, partes, configuración"]
  reports --> stores[("Stores")]
  parser --> stores
  stores --> status["status.ts<br/>estado y permisos"]
  stores --> scene["Escena 3D"]
  status --> panels["Paneles y botones"]
  panels -->|clic| commands["actions.ts<br/>serialCommands.ts"]
  commands -->|"serial:write"| port
```

Un clic no cambia lo que la pantalla dice sobre la máquina. Envía un comando, y la pantalla cambia cuando el controlador responde. Las excepciones son una parada y un inicio, que se muestran como pendientes y generan una alarma si el controlador no los confirma dentro de 1,5 y 3 segundos. La configuración es distinta: el panel muestra un valor nuevo de inmediato, aunque el controlador no lo haya recibido.

Si no llega nada durante 7 segundos, la app da la conexión por perdida. El controlador envía un latido cada 5.

### Canales IPC

| Canal | Dirección | Propósito |
| --- | --- | --- |
| `serial:list` | UI → main | Lista los puertos |
| `serial:open` | UI → main | Abre un puerto, cerrándolo antes si estaba abierto. Falla si no se puede abrir. |
| `serial:write` | UI → main | Envía un comando. Falla si no se puede escribir. |
| `serial:close` | UI → main | Cierra un puerto |
| `file:saveDialog` | UI → main | Pregunta dónde guardar un informe, y lo guarda |
| `serial:data` | main → UI | Una línea del controlador |
| `serial:error` | main → UI | Un error del puerto, o un cable desconectado |

## El simulador

`VirtualController` es una versión en TypeScript del comportamiento visible del firmware. Recibe líneas de comando y devuelve líneas, y no tiene reloj propio. `BrowserSerial` hace avanzar su tiempo, y así funciona el control de velocidad y por eso las pruebas corren lotes completos en milisegundos.

Las pruebas pasan su salida por el intérprete real de la app. **Si se cambian los mensajes o las etapas del firmware, hay que cambiar también `VirtualController`.** Nada lo compara automáticamente con el código C++.
