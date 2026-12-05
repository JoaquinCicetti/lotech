# ADR-002: Tecnología de escritorio

**Estado:** aceptada. Corregida para describir lo que se construyó.

## Contexto

La app tiene que funcionar en Windows y macOS, usar un puerto serie, mostrar datos en vivo y ser cómoda para operadores sin formación técnica.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **Electron + React** | Madura, bien documentada, biblioteca `serialport` probada | Descarga grande, más memoria |
| Tauri + React | Pequeña y rápida | Más nueva, necesita Rust, menos documentación sobre puerto serie |
| Next.js + Capacitor | Conocida | Pensada para móviles, soporte serie limitado |

## Decisión

Electron y React con TypeScript, compilada con electron-vite. La interfaz usa Tailwind CSS y componentes de shadcn/ui, Zustand para el estado y React Three Fiber para la vista 3D.

La configuración y el lote en curso se guardan en el almacenamiento local del navegador, y los lotes terminados se exportan como CSV. El registro original mencionaba una base de datos SQLite y un protocolo JSON. Ninguno de los dos se construyó.

## Consecuencias

- El desarrollo fue rápido y la comunicación serie ha sido confiable.
- El instalador pesa unos 100 MB, lo que es aceptable en una computadora dedicada.
- La interfaz es una página web común, así que más adelante se pudo publicar como simulador en línea.
