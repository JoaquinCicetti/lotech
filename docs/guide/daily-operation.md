<script setup>
import AnnotatedScreen from '@theme/components/tour/AnnotatedScreen.vue'
import TourSteps from '@theme/components/tour/TourSteps.vue'

const connect = [
  { x: 67.5, y: 55.3, label: 'Puerto', text: 'El del Arduino. Suele quedar elegido solo.' },
  { x: 32.6, y: 59.8, label: 'Conectar automáticamente', text: 'Opcional: la próxima vez conecta sola.' },
  { x: 67.5, y: 65.1, label: 'Conectar', text: 'Abre el puerto y consulta a la máquina.' }
]

const check = [
  { x: 38.5, y: 9.8, label: 'Modo manual', text: 'Barra gris: protecciones activas. Si está en ámbar, están desactivadas.' },
  { x: 90, y: 38.3, label: 'Elevador', text: 'Comprobar que la posición en pantalla es la real.' },
  { x: 90, y: 56.6, label: 'Protecciones', text: 'Debe decir **Activas**.' },
  { x: 86.6, y: 26, label: 'Peso', text: 'Con la balanza vacía, cerca de 0.' },
  { x: 19.4, y: 72.2, label: 'Poner en cero', text: 'Si el peso no está en cero, con la balanza vacía.' },
  { x: 77.8, y: 6.2, label: 'Alarmas', text: 'Revisar si quedó alguna sin reconocer.' }
]

const batch = [
  {
    title: 'Lista',
    src: '/tour/ready.webp',
    alt: 'Pantalla en Auto con la barra Lista para un lote.',
    items: [
      { x: 18.6, y: 3.1, label: 'Auto', text: 'Pasar a Auto.' },
      { x: 47, y: 9.8, label: 'Lista para un lote', text: 'Recién entonces se habilita **Iniciar lote**.' },
      { x: 10.3, y: 92.3, label: 'Iniciar lote', text: 'Abre el diálogo del lote.' }
    ]
  },
  {
    title: 'Datos del lote',
    src: '/tour/lot-dialog.webp',
    alt: 'Diálogo Iniciar lote completo.',
    items: [
      { x: 62.6, y: 39.8, label: 'Número de lote', text: 'El del lote a procesar.' },
      { x: 62.6, y: 49.1, label: 'Cantidad de pastillas', text: 'De 1 a 64.' },
      { x: 34.4, y: 58.8, label: 'Revisé la máquina…', text: 'Marcar solo después de mirar: frasco vacío, pastillas en la rueda, nada dentro.' },
      { x: 64.6, y: 69.5, label: 'Iniciar lote', text: 'La máquina se mueve al presionarlo.' }
    ]
  },
  {
    title: 'En marcha',
    src: '/tour/running.webp',
    alt: 'Lote en marcha, pesando la pastilla 4 de 10.',
    items: [
      { x: 33, y: 9.8, label: 'En marcha', text: 'Qué etapa y qué pastilla. Manos fuera de la máquina.' },
      { x: 39.1, y: 85.5, label: 'Etapas', text: 'Dónde va el lote.' },
      { x: 95.2, y: 20.5, label: 'Pastillas', text: 'Hechas de las que tiene el lote.' },
      { x: 86.6, y: 26, label: 'Peso', text: 'El de la pastilla en la balanza.' }
    ]
  },
  {
    title: 'Terminado',
    src: '/tour/complete.webp',
    alt: 'Lote terminado, con Restablecer resaltado.',
    items: [
      { x: 36.8, y: 9.8, label: 'Lote terminado', text: 'Guardar el reporte cuando la app lo pida. Retirar el frasco.' },
      { x: 95.8, y: 62.1, label: 'Exportar lote …', text: 'Por si no se guardó el reporte.' },
      { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Vuelve a **Inicio** para el próximo lote.' }
    ]
  }
]

const paused = [
  { x: 38.8, y: 9.8, label: 'Lote en pausa', text: 'Todo quieto. Al reanudar se repite la etapa actual.' },
  { x: 27.3, y: 92.4, label: 'Reanudar', text: 'La máquina se mueve de inmediato.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote', text: 'Termina el lote y ofrece guardar el reporte.' }
]

const problems = [
  {
    title: 'Emergencia',
    src: '/tour/emergency.webp',
    alt: 'Máquina detenida con el botón de emergencia presionado.',
    items: [
      { x: 48.6, y: 9.8, label: 'Máquina detenida', text: 'Resolver la causa y soltar el botón de emergencia.' },
      { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Se habilita al soltar el botón.' }
    ]
  },
  {
    title: 'Falla',
    src: '/tour/fault.webp',
    alt: 'Falla: el elevador no llegó abajo.',
    items: [
      { x: 40.8, y: 9.8, label: 'Qué pasó y qué hacer', text: 'Seguir la indicación de la barra.' },
      { x: 4.6, y: 3.1, label: 'Manual', text: 'Para mover las partes a mano, si hace falta.' },
      { x: 49.1, y: 92.4, label: 'Restablecer', text: 'Después de revisar la máquina.' }
    ]
  },
  {
    title: 'Sin comunicación',
    src: '/tour/link-lost.webp',
    alt: 'Sin comunicación con la máquina.',
    items: [
      { x: 61, y: 9.8, label: 'Sin comunicación', text: 'La máquina puede seguir moviéndose. Para detenerla, el botón de emergencia.' },
      { x: 89.2, y: 9.7, label: 'Reconectar', text: 'Después de revisar el cable USB y la alimentación.' },
      { x: 95.5, y: 19.8, label: 'Lecturas', text: 'Rayas: no hay datos actuales.' }
    ]
  }
]

const exportItems = [
  { x: 95.8, y: 62.1, label: 'Exportar lote …', text: 'El último lote terminado o cancelado. **Exportar hasta ahora** durante un lote.' }
]

const disconnect = [
  { x: 72.3, y: 61.6, label: 'Desconectar', text: 'Cierra el puerto. No detiene la máquina.' }
]
</script>

# Uso diario

El procedimiento de un día normal, de encender la máquina a apagarla. Cada botón está explicado en el [Recorrido por la app](./app-tour). Antes de usar la máquina por primera vez, leer [Seguridad](./safety).

## 1. Encender

1. Comprobar que la balanza está vacía. El controlador pone la balanza en cero al arrancar, así que lo que haya encima queda como cero.
2. Encender la máquina. Arranca en **Manual** con las protecciones activas, y nada se mueve.
3. Conectar el cable USB a la computadora y abrir Lotech.

## 2. Conectar

<AnnotatedScreen src="/tour/connect.webp" alt="Pantalla de conexión." :items="connect" />

1. Elegir el puerto del Arduino, si no quedó elegido solo.
2. Presionar **Conectar**. La barra dice **Consultando a la máquina…** hasta que responde.

No conectar con un lote en curso: abrir el puerto puede reiniciar el Arduino y perder el lote.

Si al abrir la app aparece **Se recuperó el lote …**, la sesión anterior se cerró con un lote sin terminar. Su registro se puede exportar con **Exportar hasta ahora**. Iniciar un lote nuevo lo cierra como cancelado.

## 3. Comprobar

<AnnotatedScreen src="/tour/manual.webp" alt="Modo manual recién conectado, con las lecturas de las partes." :items="check" />

1. La barra dice **Modo manual** y **Protecciones** dice **Activas**.
2. La posición del **Elevador** en pantalla es la real. Las protecciones confían en su sensor: si deja de responder, el controlador conserva la última posición. Ver [Las etapas de un lote](./how-it-works#lo-que-no-cubren).
3. Con la balanza vacía, el **Peso** está cerca de 0. Si no, presionar **Poner en cero**.
4. En **Alarmas** no queda nada sin reconocer de la sesión anterior.

## 4. Procesar lotes

Para cada lote:

1. Cargar las pastillas en la rueda y poner un frasco vacío en el elevador.
2. Pasar a **Auto**. La barra dice **Lista para un lote**.
3. Presionar **Iniciar lote**, escribir el número de lote y la cantidad de pastillas, de 1 a 64.
4. Revisar la máquina, marcar **Revisé la máquina…** y presionar **Iniciar lote**. La máquina empieza a moverse.
5. Mantener las manos fuera mientras dice **En marcha**.
6. Al terminar, la barra dice **Lote terminado** y la app pide dónde guardar el reporte CSV.
7. Retirar el frasco y presionar **Restablecer**. La barra vuelve a **Lista para un lote**.

<TourSteps label="Un lote, paso a paso" :screens="batch" />

Si la máquina no confirma el arranque en 3 s, la app cancela el pedido y muestra la alarma **La máquina no arrancó**. Se puede iniciar de nuevo. Si se repite, apagar y encender el controlador.

## 5. Pausar o cancelar

<AnnotatedScreen src="/tour/paused.webp" alt="Lote en pausa." :items="paused" />

- **Pausar** detiene todo. **Reanudar** mueve la máquina de inmediato y repite la etapa actual desde el principio, salvo una dosificación ya empezada, que solo se termina.
- Si durante la pausa se movió el elevador, volver a ponerlo donde estaba antes de reanudar. Si se giró la rueda, cancelar el lote.
- **Cancelar lote** pide confirmación, termina el lote y ofrece guardar lo pesado. Las pastillas que ya están en el frasco quedan ahí.
- Pasar a **Manual** también detiene el lote. Al volver a **Auto** se elige **Descartar lote** o **Continuar lote**.

## 6. Si algo sale mal

<TourSteps label="Paradas y fallas" :screens="problems" />

- **Emergencia.** Presionar el botón de emergencia de la máquina. **PARAR TODO**, abajo a la derecha, también detiene todos los motores, pero depende de la computadora y del cable. Resolver la causa, soltar el botón y presionar **Restablecer**. El lote detenido no se puede continuar.
- **Falla.** La barra roja dice qué pasó y qué hacer. Si hay que mover una parte a mano, pasar a **Manual**. Después presionar **Restablecer**, que termina el lote.
- **Sin comunicación.** La máquina puede seguir en movimiento: para detenerla, el botón de emergencia. Revisar el cable USB y la alimentación, y presionar **Reconectar**.
- **Alarmas.** Leer cada una y presionar **Reconocer** cuando esté resuelta.

[Problemas frecuentes](./troubleshooting) tiene cada caso en detalle.

## 7. Exportar el reporte

<AnnotatedScreen src="/tour/complete.webp" alt="Lote terminado con el botón Exportar lote." :items="exportItems" />

- Al terminar un lote o cancelarlo, la app pide dónde guardar el reporte.
- Si no se guardó, **Exportar lote …**, en las lecturas, lo guarda después. Solo está el último lote: al iniciar otro, el anterior ya no se puede exportar desde la pantalla.
- Durante un lote, **Exportar hasta ahora** guarda lo pesado hasta el momento.

El contenido del archivo está en [Formato del CSV](../reference/csv-format).

## 8. Terminar el día

1. Terminar o cancelar el lote en curso, guardar su reporte, retirar el frasco y presionar **Restablecer**.
2. Abrir **Configuración** y presionar **Desconectar**. Desconectar no detiene la máquina: si está en marcha, la app lo advierte antes.

<AnnotatedScreen src="/tour/settings.webp" alt="Panel Configuración con el botón Desconectar." :items="disconnect" />

3. Cerrar la app y apagar la máquina.
4. Para limpiarla, seguir los [pasos de bloqueo](./safety#lockout) y [Limpieza y cuidado](../maintenance/cleaning).
