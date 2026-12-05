# Cambios

Un resumen de cada versión, a partir del historial de commits de `main` y de las [versiones publicadas en GitHub](https://github.com/JoaquinCicetti/lotech/releases). Las fechas son las de publicación, en UTC.

## Sobre los números de versión

- Cada versión es un instalador de la app para Windows, `Lotech-<versión>-setup-x64.exe`. Se publica una versión cuando cambia la app.
- La versión es `1.0.<n>`, donde `<n>` es la cantidad de commits del repositorio al compilarla. Se saltean números cuando un commit no cambió la app.
- El firmware no tiene versión propia. Está en el mismo repositorio y siempre imprime `LOTECH Controller v1.0`. Cargar el firmware del mismo commit que la app, ver [Armado y piezas](../maintenance/assembly#firmware-upload).
- Las versiones no tienen notas. Todo lo que sigue sale de los mensajes de los commits.

## 1.0.87 — 2026-12-05

**La app ahora muestra y guarda la lectura de la balanza tal como la envía el controlador**, sin ajustarla. Se quitó el filtro de peso agregado en 1.0.35.

Correcciones del firmware, encontradas leyendo el código. **No se probaron en la máquina.** Ver la lista de pruebas en [Firmware](./firmware).

- Una emergencia bloquea todo, y restablecer borra una pausa.
- El molinillo se detiene cuando el elevador deja el tope superior.
- Los ajustes de la rueda se conservan después de un reinicio, y los ajustes se guardan con menos frecuencia.
- `PROGRESS` se envía una vez por etapa, y `STATUS` informa la pausa y la emergencia.
- Pausar un lote o pasar a manual ya no lo corrompe.
- La tara solo se informa cuando ocurrió.
- Ya no se confía en una sola lectura de distancia ni en una posición vieja del elevador.

Correcciones de la app:

- Un solo acceso por puerto, se informan las escrituras fallidas, y los puertos se abren de a uno.
- La app sigue las nuevas reglas de seguridad del firmware, detecta cuando el controlador se reinicia, y vuelve a pedir los ajustes después de un reinicio.
- Se quitaron archivos y dependencias sin uso.

Además: el simulador ya no parece reiniciarse cuando la app se conecta, y se corrigieron las páginas de seguridad, cableado y protocolo después de una revisión.

## 1.0.72 — 2026-12-05

La página de inicio y el simulador:

- La página de inicio explica cómo funciona la máquina con su modelo 3D, y abre con la máquina cubierta.
- El simulador suma la cubierta, el tapado a mano y las 30 luces. Las luces quedan dentro de la cubierta.
- La cubierta se redibuja a partir de la carcasa real de la máquina, con un visor, un módulo de control con pantalla en vivo y botones que funcionan.

## 1.0.64 — 2026-12-04

- La documentación reconoce a Lotec por la máquina y pide respetar su propiedad intelectual.

## 1.0.62 — 2026-12-04

- El sitio y la app se ajustan al logo.

## 1.0.61 — 2026-12-04

La primera versión después de un año sin publicar.

- **Nueva pantalla del operador**, organizada en torno al estado de la máquina, las alarmas y controles seguros.
- **Simulador en línea**: la app funciona en el navegador contra un controlador virtual.
- **Sitio de documentación**, README en inglés y en español, y licencia MIT.
- Se puede restablecer después de un lote, un error o una emergencia, y se corrigen los valores por defecto del elevador.
- El elevador 3D sigue la lectura del sensor, los vástagos de los solenoides se mueven, el frasco recibe su tapa en la última etapa, un banco de trabajo propio reemplaza el modelo del escritorio, y un laboratorio modelado reemplaza la foto de fondo.
- El panel del simulador está en español, como el resto de la app.
- El sitio se publica en GitHub Pages, y el instalador de Windows solo se compila cuando cambia la app.

## 1.0.46 — 2025-11-28

- Se corrigen los estilos de la barra lateral.

## 1.0.45 — 2025-11-15

- Mayor tiempo máximo de molienda.

## 1.0.33 a 1.0.44 — 2025-11-08 a 2025-11-13

- **1.0.33** (2025-11-08): se guardan todos los ajustes, se rehace la interfaz con un tema claro, y funcionan los LED.
- **1.0.34** (2025-11-10): los nombres de etapa coinciden entre la app y el controlador.
- **1.0.35**: filtro de peso configurable en la app. Se quitó en 1.0.87.
- **1.0.36**: vistas de cámara en la escena 3D.
- **1.0.37**: compresión de errores y funciones auxiliares.
- **1.0.38**: se corrigen las divisiones de la rueda.
- **1.0.39**: se corrigen la superposición del diálogo del lote y las cámaras.
- **1.0.40**, **1.0.41**: escena mejorada y un fondo.
- **1.0.42**, **1.0.43** (2025-11-13): escena más natural y mejor iluminación.
- **1.0.44** (2025-11-13): se corrigen las posiciones de cámara y la conexión automática.

## 1.0.22 a 1.0.29 — 2025-09-25 a 2025-10-21

- **1.0.22** (2025-09-25): la primera versión numerada, compilada por un nuevo flujo que publica el instalador.
- **1.0.23** (2025-09-25): documentación actualizada.
- **1.0.24** (2025-10-09): valores máximos más altos en los controles deslizantes de los ajustes.
- **1.0.25** (2025-10-09): menor velocidad mínima de dosificación en la app.
- **1.0.26** (2025-10-17): funciona la celda de carga, con filtro y zona muerta.
- **1.0.28** (2025-10-18): un nuevo sensor de distancia para el elevador.
- **1.0.29** (2025-10-21): botones externos, y el lote se registra en un archivo.

## Antes de la primera versión — 2025-09-07 a 2025-09-24

- Un primer prototipo completo funcionando en modo simulación, con modelo 3D y animaciones.
- Ajustes, restablecimiento completo y un modo de prueba.
- Mejor rendimiento del controlador, una reorganización de la interfaz y el modo manual.
- La pantalla, y tiempos máximos de funcionamiento para el hardware.
- El flujo de compilación de la app para Windows.

El 2025-09-25 también se publicó una versión con la etiqueta `v`, sin número.
