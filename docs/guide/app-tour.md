---
outline: [2, 3]
---

<script setup>
import { withBase } from 'vitepress'
import AnnotatedScreen from '@theme/components/tour/AnnotatedScreen.vue'

const connect = [
  { x: 67.5, y: 55.3, label: 'Puerto', text: 'Lista de puertos serie. Se actualiza cada 3 s, así que el cable se puede enchufar con la app abierta. Si hay un puerto con un nombre conocido, como Arduino, usbserial o COM3, o hay uno solo, queda elegido solo. Sin puertos dice «Conecte la máquina por USB…».' },
  { x: 32.6, y: 59.8, label: 'Conectar automáticamente', text: 'Guarda el puerto elegido. La próxima vez que la app lo encuentre, se conecta sola, medio segundo después.' },
  { x: 67.5, y: 65.1, label: 'Conectar', text: 'Abre el puerto y consulta a la máquina su modo y su etapa. Está deshabilitado mientras no haya un puerto elegido. Si falla, el error aparece en rojo debajo.' },
  { x: 61, y: 70.4, label: 'Lotec', text: 'Enlace a quien diseñó y construyó la máquina.' }
]

const overview = [
  { x: 18.6, y: 3.1, label: 'Manual / Auto', text: 'Modo de la máquina. Muestra el modo que informó el controlador, no el último pedido. Ver «Cambiar de modo» más abajo.' },
  { x: 35.2, y: 3.1, label: 'Conectado a …', text: 'Puerto en uso. Cambia a **Sin comunicación** si la máquina deja de responder.' },
  { x: 77.8, y: 6.2, label: 'Alarmas', text: 'Abre el panel de alarmas. Una insignia cuenta las que nadie reconoció.' },
  { x: 86.6, y: 6.2, label: 'Configuración', text: 'Abre los ajustes, el tema y **Desconectar**.' },
  { x: 95.5, y: 6.2, label: 'Registro', text: 'Abre el registro técnico: los mensajes de la máquina y una línea para enviar comandos.' },
  { x: 47, y: 9.8, label: 'Barra de estado', text: 'Siempre visible. Dice qué hace la máquina y qué hacer después. El color y el ícono cambian con el estado.' },
  { x: 50, y: 42, label: 'Vista 3D', text: 'La máquina dibujada según lo que informa el controlador. Se gira con el ratón. Al costado del elevador muestra la distancia que mide su sensor, en mm.' },
  { x: 14.8, y: 81.6, label: 'Cámara', text: 'Vistas libre, isométrica, lateral, frontal y superior. También con las teclas 1 a 5, salvo mientras se escribe o hay un diálogo abierto.' },
  { x: 95.5, y: 16.5, label: 'Lote', text: 'Pastillas hechas de las que tiene el lote, con una barra de avance. Durante un lote muestra también el número de lote y la duración.' },
  { x: 95.5, y: 26, label: 'Último peso / Peso', text: 'En gramos. Dice **Peso** cuando la lectura es actual (en Manual o mientras pesa) y **Último peso**, en gris, el resto del tiempo.' },
  { x: 95.5, y: 34.9, label: 'Partes', text: 'Estado de elevador, rueda, empuja pastilla, molinillo y empuja tapa. Lo que se mueve aparece en negrita con un punto verde. **Protecciones** se marca en ámbar si están desactivadas.' },
  { x: 2.4, y: 86.5, label: 'Etapas del lote', text: 'Las nueve etapas, de **Inicio** a **Listo**. La actual está resaltada y su barra avanza según el tiempo que suele durar. Solo en Auto.' },
  { x: 10.3, y: 92.3, label: 'Iniciar lote, Pausar, Reanudar, Cancelar lote', text: 'Cada acción tiene un lugar fijo y se deshabilita cuando no corresponde, así un doble clic en **Pausar** no cae en **Reanudar**. Solo en Auto.' },
  { x: 50.4, y: 92.3, label: 'Restablecer', text: 'Limpia una parada, una falla o un lote terminado. No mueve nada y siempre termina el lote. Se resalta cuando está habilitado.' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO', text: 'Detiene todos los motores. Nunca se deshabilita y queda encima de cualquier diálogo.' }
]

const lotDialog = [
  { x: 62.6, y: 39.8, label: 'Número de lote', text: 'Obligatorio. Aparece en la lectura **Lote**, en el reporte y en el nombre del archivo.' },
  { x: 62.6, y: 49.1, label: 'Cantidad de pastillas', text: 'De 1 a 64. Empieza con el valor de **Pastillas por lote** de Configuración, y lo reemplaza.' },
  { x: 34.4, y: 58.8, label: 'Revisé la máquina…', text: 'La máquina no tiene sensores para el frasco, las pastillas o las manos, así que una persona tiene que mirar. Sin esta marca no se puede iniciar.' },
  { x: 49.4, y: 69.5, label: 'Volver', text: 'Cierra sin iniciar. El formulario empieza vacío cada vez.' },
  { x: 64.6, y: 69.5, label: 'Iniciar lote', text: 'Habilitado con un número, una cantidad válida y la marca. La máquina empieza a moverse al presionarlo.' },
  { x: 62, y: 28, label: 'Cerrar', text: 'Igual que **Volver**.' }
]

const running = [
  { x: 33, y: 9.8, label: 'En marcha: etapa', text: 'Borde verde. En dosificar, pesar y transferir dice qué pastilla va.' },
  { x: 89.5, y: 15.8, label: 'Lote L-2412 y duración', text: 'Número de lote y tiempo desde que empezó, en minutos y segundos.' },
  { x: 95.2, y: 20.5, label: 'Pastillas hechas', text: 'Cuenta al terminar de transferir cada pastilla.' },
  { x: 86.6, y: 26, label: 'Peso', text: 'Mientras pesa, la lectura es actual y dice **Peso**. En las otras etapas vuelve a **Último peso**.' },
  { x: 86.6, y: 34.9, label: 'Partes', text: 'La parte que se mueve se marca con un punto verde.' },
  { x: 95.8, y: 62.1, label: 'Exportar hasta ahora', text: 'Guarda el reporte CSV con lo pesado hasta el momento. El lote sigue.' },
  { x: 39.1, y: 85.5, label: 'Etapa actual', text: 'Su barra avanza según la duración esperada de la etapa.' },
  { x: 37.8, y: 45.8, label: 'Distancia del elevador', text: 'Lo que mide el sensor del elevador, en mm.' },
  { x: 17.8, y: 92.4, label: 'Pausar', text: 'Habilitado con el lote en marcha.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote', text: 'Habilitado en marcha o en pausa. Pide confirmación.' }
]

const paused = [
  { x: 38.8, y: 9.8, label: 'Lote en pausa', text: 'Ámbar. Al reanudar, la máquina se mueve de inmediato y repite la etapa actual.' },
  { x: 27.3, y: 92.4, label: 'Reanudar', text: 'Solo habilitado en pausa. No pide confirmación.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote', text: 'Termina el lote. Pide confirmación.' },
  { x: 17.8, y: 92.4, label: 'Pausar', text: 'Deshabilitado: ya está en pausa.' },
  { x: 50, y: 85.5, label: 'Etapa en la que se pausó', text: 'Queda resaltada. Es la que se repite al reanudar.' }
]

const cancelDialog = [
  { x: 32.2, y: 42.6, label: '¿Cancelar el lote?', text: 'Explica qué pasa: la máquina se detiene, el lote no se puede continuar, las pastillas quedan en el frasco y se guarda el reporte.' },
  { x: 50.4, y: 56.3, label: 'Volver', text: 'Tiene el foco al abrir, así un Enter suelto no confirma.' },
  { x: 66.6, y: 56.3, label: 'Cancelar el lote', text: 'Termina el lote, envía un restablecimiento y ofrece guardar el reporte.' }
]

const complete = [
  { x: 36.8, y: 9.8, label: 'Lote terminado', text: 'Azul: es el turno del operador. Retirar el frasco y presionar **Restablecer**.' },
  { x: 96.6, y: 20.5, label: '10 de 10 pastillas', text: 'El lote completo.' },
  { x: 95.8, y: 62.1, label: 'Exportar lote …', text: 'Vuelve a guardar el reporte del último lote terminado, todas las veces que haga falta, hasta que empiece otro.' },
  { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Resaltado. Vuelve a **Inicio** sin mover nada.' },
  { x: 93.7, y: 85.5, label: 'Listo', text: 'La última etapa: espera que alguien retire el frasco.' }
]

const emergency = [
  { x: 48.6, y: 9.8, label: 'Máquina detenida', text: 'Rojo. Mientras el botón de emergencia siga presionado lo dice, y pide resolver la causa y soltarlo.' },
  { x: 79.8, y: 6.2, label: 'Alarmas', text: 'La alarma «Se presionó el botón de emergencia» queda pendiente.' },
  { x: 28.1, y: 85.5, label: 'Etapa', text: 'La etapa en la que se detuvo. El lote detenido no se puede continuar.' },
  { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Deshabilitado mientras el botón esté presionado. Al soltarlo se habilita, y la barra pasa a «Compruebe que no haya peligro y presione Restablecer».' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO', text: 'Sigue disponible. Presionarlo dos veces no hace daño.' }
]

const fault = [
  { x: 40.8, y: 9.8, label: 'Falla', text: 'Rojo, con el título de la alarma y qué hacer. Aquí, el elevador no llegó abajo a tiempo.' },
  { x: 4.6, y: 3.1, label: 'Manual', text: 'Con una falla se puede pasar a Manual para mover las partes y despejarla. **Auto** queda deshabilitado hasta restablecer.' },
  { x: 71.8, y: 85.5, label: 'Etapa de la falla', text: 'Dónde se detuvo el lote.' },
  { x: 95.8, y: 62.1, label: 'Exportar hasta ahora', text: 'El registro del lote sigue disponible.' },
  { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Resaltado. Después de revisar la máquina, termina el lote y vuelve a **Inicio**.' }
]

const linkLost = [
  { x: 31, y: 3.1, label: 'Sin comunicación', text: 'La máquina no envió nada en 7 s. Envía un latido cada 5 s.' },
  { x: 61, y: 9.8, label: 'Sin comunicación con la máquina', text: 'Rojo. La máquina puede seguir en movimiento. Para detenerla, el botón de emergencia de la máquina.' },
  { x: 89.2, y: 9.7, label: 'Reconectar', text: 'Cierra el puerto y lo vuelve a abrir.' },
  { x: 31.2, y: 51.8, label: 'Última posición conocida', text: 'La vista 3D se pone en gris y muestra dónde estaba la máquina la última vez que respondió.' },
  { x: 95.5, y: 19.8, label: 'Lecturas', text: 'Se reemplazan por rayas, para no mostrar datos viejos como actuales.' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO', text: 'Se envía igual, pero puede no llegar. Si la máquina no confirma en 1,5 s, la app levanta la alarma **La máquina no confirmó la parada**.' }
]

const alarmStrip = [
  { x: 49.6, y: 16.3, label: 'Franja de alarma', text: 'La alarma más nueva sin reconocer: qué pasó y qué hacer. Queda hasta que alguien la reconozca. No aparece mientras la barra de estado está en rojo ni con el panel de alarmas abierto.' },
  { x: 90.2, y: 16.2, label: 'Reconocer', text: 'Marca la alarma como vista. Pasa al historial.' },
  { x: 80.2, y: 6.2, label: 'Insignia', text: 'Cuántas alarmas faltan reconocer. Con más de una, la franja ofrece **Ver N más**.' },
  { x: 95.8, y: 68, label: 'Exportar lote …', text: 'El lote detenido también se puede exportar.' }
]

const alarms = [
  { x: 77.8, y: 6.2, label: 'Alarmas', text: 'El botón queda marcado con el panel abierto. Otro clic lo cierra.' },
  { x: 60.8, y: 22.1, label: 'Sin reconocer', text: 'Cuántas faltan. Con más de una aparece **Reconocer todas**.' },
  { x: 76.6, y: 27.7, label: 'Alarma', text: 'Título y qué hacer. Rojo para gravedad alta, ámbar para media.' },
  { x: 49.2, y: 34.5, label: 'Gravedad y hora', text: '**Alta** o **Media**, fecha y hora, y cuántas veces se repitió.' },
  { x: 69.8, y: 34.6, label: 'Reconocer', text: 'La pasa al **Historial**, más abajo. Se guardan las últimas 100.' },
  { x: 75.6, y: 16.2, label: 'Cerrar', text: 'También con Escape, con el foco dentro del panel.' }
]

const manual = [
  { x: 4.6, y: 3.1, label: 'Manual', text: 'Marcado. Al entrar en Manual desaparecen las etapas y los botones del lote, y queda **Restablecer**.' },
  { x: 38.5, y: 9.8, label: 'Modo manual', text: 'Gris con las protecciones activas. Con las protecciones desactivadas pasa a ámbar.' },
  { x: 1.8, y: 31.6, label: 'Subir ●', text: 'Sube el elevador mientras se mantiene presionado. Deshabilitado arriba, si las protecciones están activas.' },
  { x: 19.4, y: 31.6, label: 'Bajar ●', text: 'Baja el elevador mientras se mantiene presionado. Deshabilitado abajo o con el molinillo encendido, si las protecciones están activas.' },
  { x: 1.8, y: 41.1, label: 'Girar ●', text: 'Gira la rueda dosificadora mientras se mantiene presionado.' },
  { x: 19.4, y: 41.1, label: '1 pastilla', text: 'Gira la rueda un compartimento.' },
  { x: 1.8, y: 50.7, label: 'Pastilla ●', text: 'Empuja la pastilla de la balanza al frasco mientras se mantiene presionado.' },
  { x: 19.4, y: 50.7, label: 'Tapa ●', text: 'Empuja la tapa mientras se mantiene presionado.' },
  { x: 1.8, y: 60.2, label: 'Encender', text: 'Enciende el molinillo. Deshabilitado si ya está encendido, o con el elevador fuera del tope superior y las protecciones activas.' },
  { x: 19.4, y: 60.2, label: 'Apagar', text: 'Apaga el molinillo. Nunca se deshabilita.' },
  { x: 19.4, y: 72.2, label: 'Poner en cero', text: 'Tara la balanza. Hacerlo con la balanza vacía.' },
  { x: 19.4, y: 84.2, label: 'Desactivar…', text: 'Desactiva las protecciones, después de confirmar. Con ellas desactivadas el botón pasa a **Activar protecciones**.' },
  { x: 86.6, y: 26, label: 'Peso', text: 'En Manual la lectura es siempre actual.' },
  { x: 11.8, y: 95.1, label: 'Restablecer', text: 'Habilitado tras una falla o una parada, como en Auto.' }
]

const settings = [
  { x: 75, y: 21.9, label: 'Elevador', text: 'Tiempos máximos de subida y bajada, distancias que mide el sensor arriba y abajo, y velocidad.' },
  { x: 75, y: 27.3, label: 'Rueda dosificadora', text: 'Pastillas por lote, compartimentos de la rueda, velocidad y espera después de dosificar.' },
  { x: 75, y: 32.8, label: 'Balanza', text: 'Tiempo máximo de pesaje, factor de calibración y cambio mínimo.' },
  { x: 75, y: 38.2, label: 'Empuja pastilla', text: 'Tiempo de empuje y tiempo máximo encendido.' },
  { x: 75, y: 43.7, label: 'Molinillo', text: 'Tiempo de molienda y tiempo máximo encendido.' },
  { x: 75, y: 49.1, label: 'Empuja tapa', text: 'Tiempo de empuje y tiempo máximo encendido.' },
  { x: 75, y: 54.6, label: 'Luces', text: 'Brillo y color de los 30 LED. Ver la figura siguiente.' },
  { x: 50.2, y: 61.6, label: 'Tema claro / Tema oscuro', text: 'Cambia los colores de la app. Siempre disponible.' },
  { x: 72.3, y: 61.6, label: 'Desconectar', text: 'Cierra el puerto. Si la máquina está en marcha, pide confirmación: desconectar no la detiene.' },
  { x: 75.6, y: 16.2, label: 'Cerrar', text: 'También con Escape, con el foco dentro del panel.' }
]

const leds = [
  { x: 75, y: 21.8, label: 'Luces', text: 'La sección abierta. Se cierra con otro clic. Se bloquea junto con los demás ajustes.' },
  { x: 55.2, y: 25.7, label: 'Brillo', text: 'De 0 a 255. Se envía al soltar el control.' },
  { x: 55.6, y: 31.2, label: 'Color', text: 'Elige un color para aplicar.' },
  { x: 77, y: 34.4, label: 'Aplicar a todos / Aplicar a N LEDs', text: 'Aplica el color elegido a los LED seleccionados, o a todos si no hay selección.' },
  { x: 61.7, y: 40.4, label: 'Colores rápidos', text: 'Cálido, Lotec, Menta, Violeta y Coral. Se aplican al tocarlos. No hay rojo, ámbar ni verde: en esta máquina significan parada, advertencia y en marcha.' },
  { x: 69.4, y: 48.2, label: 'Todos / Limpiar', text: 'Selecciona todos los LED, o quita la selección.' },
  { x: 64.6, y: 62.5, label: 'LEDs', text: 'Un cuadro por LED, con su color actual. Un clic lo selecciona o lo quita de la selección.' },
  { x: 59.2, y: 77.1, label: 'Selección rápida', text: 'Selecciona de a 10: 1-10, 11-20, 21-30.' },
  { x: 52, y: 84.4, label: 'Apagar todo', text: 'Apaga todos los LED y quita la selección.' }
]

const consoleItems = [
  { x: 74.5, y: 40, label: 'Mensajes', text: 'Cada línea con su hora. Los errores se resaltan en rojo y las advertencias en negrita. Las líneas que empiezan con `>` son los comandos enviados.' },
  { x: 60, y: 79.4, label: 'Comando', text: 'Un comando del protocolo serie. ↑ y ↓ recorren los enviados, Enter envía.' },
  { x: 77.5, y: 76, label: 'Enviar', text: 'Deshabilitado con la línea vacía o si el comando no está permitido ahora.' },
  { x: 63.6, y: 83.2, label: 'Ayuda', text: 'Cuando el comando no está permitido, dice que ahora solo se puede consultar o detener.' },
  { x: 74.2, y: 83.2, label: 'Seguir', text: 'Con la marca, la lista baja sola a la última línea.' },
  { x: 75.6, y: 16.2, label: 'Cerrar', text: 'También con Escape, con el foco dentro del panel.' }
]
</script>

# Recorrido por la app

Cada pantalla de la app, con sus botones e indicadores numerados. Al pasar el puntero o el foco del teclado por un número se resalta su explicación, y al revés. Un clic deja fijo el resaltado.

Las capturas salen del <a :href="withBase('/simulator/')" target="_self">simulador</a>, que es la misma app conectada a una máquina simulada. En la máquina real cambia el nombre del puerto: donde dice «Simulador Lotech» aparece algo como `COM3`. La app arranca en tema oscuro, y **Configuración** tiene **Tema claro**.

## Conexión

Es lo primero que se ve, sobre la vista 3D desenfocada.

<AnnotatedScreen src="/tour/connect.webp" alt="Pantalla de conexión: el logo de Lotec, la lista de puertos, la casilla Conectar automáticamente y el botón Conectar." :items="connect" />

Al conectar, la barra de estado dice **Consultando a la máquina…** hasta que el controlador responde. Mientras tanto los controles quedan deshabilitados. La máquina arranca en **Manual**.

::: warning No conectar durante un lote
Abrir el puerto puede reiniciar el Arduino, y eso pierde el lote. Ver [Primeros pasos](./getting-started).
:::

## La pantalla principal

Siempre con la misma forma: arriba la cabecera y la barra de estado, en el centro la vista 3D, a la derecha las lecturas y abajo los controles. Los paneles **Alarmas**, **Configuración** y **Registro** se abren sobre la vista 3D, uno por vez, así que el estado, las lecturas y los controles nunca se tapan.

<AnnotatedScreen src="/tour/ready.webp" alt="Pantalla principal en Auto, lista para un lote: cabecera, barra de estado, vista 3D, lecturas a la derecha, etapas y botones abajo." :items="overview" />

### La barra de estado

El color nunca es la única señal: cada estado tiene su ícono y su texto.

| Color | Estados | Qué significa |
| --- | --- | --- |
| Rojo | **Sin comunicación con la máquina**, **Parada sin confirmar**, **Deteniendo…**, **Máquina detenida**, una falla | Peligro o parada |
| Ámbar | **Lote en pausa**, **Modo manual, protecciones desactivadas** | Algo no es normal |
| Azul | **Lote terminado** | Turno del operador |
| Borde verde | **En marcha: …**, **Iniciando…** | La máquina se mueve |
| Borde gris | **Lista para un lote**, **Modo manual**, **Consultando a la máquina…** | En espera |

### Cambiar de modo

**Manual** y **Auto** se pueden cambiar en casi todos los estados. No se puede sin comunicación, mientras la app consulta a la máquina, mientras se detiene o inicia, ni con la máquina detenida. Con una falla, **Auto** queda deshabilitado: la falla se despeja en el modo en que ocurrió, o a mano en Manual.

- Pasar a **Manual** con un lote en curso pide confirmación: **¿Pasar a Manual con un lote en curso?** La máquina se detiene donde está.
- Volver a **Auto** con un lote sin terminar pregunta qué hacer: **Descartar lote** o **Continuar lote**. Si el lote estaba en marcha, continuarlo mueve la máquina de inmediato. Si estaba en pausa, vuelve a él y sigue en pausa hasta presionar **Reanudar**.

## Iniciar un lote

**Iniciar lote** abre este diálogo. Solo se habilita con la barra en **Lista para un lote**: en Auto, en la etapa Inicio, sin pausa, sin falla y sin parada.

<AnnotatedScreen src="/tour/lot-dialog.webp" alt="Diálogo Iniciar lote con número de lote, cantidad de pastillas, la casilla de revisión marcada y los botones Volver e Iniciar lote." :items="lotDialog" />

Al confirmar, la barra dice **Iniciando…**. Si la máquina no confirma el arranque en 3 s, la app retira el pedido, para que no arranque más tarde por sorpresa, y avisa con la alarma **La máquina no arrancó**.

## Lote en marcha

<AnnotatedScreen src="/tour/running.webp" alt="Lote L-2412 en marcha, pesando la pastilla 4 de 10. Las lecturas muestran el peso actual." :items="running" />

## Pausa y cancelación

<AnnotatedScreen src="/tour/paused.webp" alt="Lote en pausa en la etapa Transfiriendo, con Reanudar y Cancelar lote habilitados." :items="paused" />

**Cancelar lote** pide confirmación:

<AnnotatedScreen src="/tour/cancel-dialog.webp" alt="Diálogo ¿Cancelar el lote? con los botones Volver y Cancelar el lote." :items="cancelDialog" />

## Fin del lote

<AnnotatedScreen src="/tour/complete.webp" alt="Lote terminado: barra azul, 10 de 10 pastillas, Exportar lote L-2412 y Restablecer resaltado." :items="complete" />

Al terminar un lote, la app de escritorio pregunta dónde guardar el reporte CSV. En el simulador aparece un aviso **Lote completo** con **Descargar**. El formato está en [Formato del CSV](../reference/csv-format).

## Paradas, fallas y conexión

### Botón de emergencia

<AnnotatedScreen src="/tour/emergency.webp" alt="Máquina detenida con el botón de emergencia presionado. Restablecer está deshabilitado." :items="emergency" />

**PARAR TODO** lleva a la misma barra **Máquina detenida**, pasando antes por **Deteniendo…**. Depende de la computadora y del cable, así que no reemplaza al botón de emergencia de la máquina.

### Falla

<AnnotatedScreen src="/tour/fault.webp" alt="Falla: el elevador no llegó abajo. Restablecer resaltado." :items="fault" />

Las fallas posibles y qué hacer con cada una están en [Problemas frecuentes](./troubleshooting).

### Sin comunicación

<AnnotatedScreen src="/tour/link-lost.webp" alt="Sin comunicación con la máquina: barra roja con Reconectar, vista 3D en gris y lecturas reemplazadas por rayas." :items="linkLost" />

## Alarmas

Una alarma es un mensaje de la máquina que pide hacer algo. La más nueva queda en una franja bajo la barra de estado:

<AnnotatedScreen src="/tour/alarm-strip.webp" alt="Franja de alarma: Se presionó el botón de emergencia, con el botón Reconocer." :items="alarmStrip" />

El panel **Alarmas** tiene todas:

<AnnotatedScreen src="/tour/alarms.webp" alt="Panel de alarmas con una alarma sin reconocer, su gravedad, la hora y el botón Reconocer." :items="alarms" />

Sin alarmas, el panel dice **No hubo alarmas.** Los comandos que la máquina rechaza no son alarmas: aparecen como un aviso pasajero, por ejemplo **Suelte el botón de emergencia antes de restablecer**.

## Modo manual

Cada parte se mueve por separado. Los botones con ● mueven la parte solo mientras se mantienen presionados, con el ratón, el dedo o la barra espaciadora o Enter. La parte se detiene al soltar, y también si la ventana pierde el foco, se oculta, o el botón se deshabilita.

<AnnotatedScreen src="/tour/manual.webp" alt="Modo manual: panel Control manual a la izquierda con los grupos Elevador, Rueda dosificadora, Empujadores, Molinillo, Balanza y Protecciones." :items="manual" />

Todos los mandos manuales, salvo **Apagar** y **Activar protecciones**, se deshabilitan fuera de **Modo manual**: sin comunicación, mientras la app consulta a la máquina, con la máquina detenida, y en Auto. Con una falla ocurrida en Manual siguen habilitados, para poder despejarla.

**Desactivar…** pide confirmación: **¿Desactivar las protecciones?** Sin ellas, el elevador no se detiene en los topes y el molinillo puede arrancar con la cuchilla al descubierto. Es solo para mantenimiento. Se activan de nuevo al pasar a Auto. Ver [Seguridad](./safety).

## Configuración

<AnnotatedScreen src="/tour/settings.webp" alt="Panel Configuración con las secciones cerradas, y los botones Tema claro y Desconectar." :items="settings" />

Cada ajuste tiene un número y un control deslizante, con su unidad, su rango y una ayuda. Se envía a la máquina al soltar el control, al presionar Enter o al salir del número. Un valor fuera de rango se lleva al límite más cercano. Qué hace cada uno está en [Ajustes](../reference/settings).

Los ajustes se bloquean, con el aviso **Se puede cambiar cuando no haya un lote en curso y la máquina responda.**, durante un lote en Auto (en marcha o en pausa), sin comunicación, mientras la app consulta a la máquina, y mientras se detiene o inicia. **Tema claro** y **Desconectar** siguen disponibles.

### Luces

<AnnotatedScreen src="/tour/leds.webp" alt="Sección Luces abierta: brillo, color, colores rápidos, la grilla de 30 LED y la selección rápida." :items="leds" />

## Registro técnico

<AnnotatedScreen src="/tour/console.webp" alt="Panel Registro técnico con los mensajes de la máquina y la línea de comandos con STATUS escrito." :items="consoleItems" />

Cuando los ajustes y el cambio de modo están permitidos, se puede enviar cualquier comando. Si no, por ejemplo durante un lote, solo `STATUS`, los que empiezan con `GET:`, `PAUSE`, `STOP` y `EMERGENCY_STOP`. Los comandos están en [Protocolo serie](../reference/serial-protocol).

## Cuándo se habilita cada botón

| Botón | Habilitado cuando |
| --- | --- |
| **Iniciar lote** | La barra dice **Lista para un lote**. |
| **Pausar** | Lote en marcha. |
| **Reanudar** | Lote en pausa. |
| **Cancelar lote** | Lote en marcha o en pausa. |
| **Restablecer** | Hay una falla, el lote terminó, o la máquina está detenida y el botón de emergencia no está presionado. |
| **Manual** / **Auto** | Lista, en marcha, en pausa, lote terminado, en Manual, o con una falla. **Auto** no, con una falla. |
| Mandos manuales | En Manual, con o sin protecciones, o con una falla en Manual. Además, cada uno tiene sus propias condiciones, ver [Modo manual](#modo-manual). |
| Ajustes | Sin un lote en Auto, con comunicación, y sin estar consultando, deteniéndose ni iniciando. |
| **Enviar** (Registro) | Cualquier comando con los ajustes y el cambio de modo permitidos. Si no, solo los de consulta y parada. |
| **PARAR TODO**, **Apagar** (molinillo), **Activar protecciones**, **Tema claro**, **Desconectar** | Siempre. |
