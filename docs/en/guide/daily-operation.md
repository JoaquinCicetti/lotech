<script setup>
import AnnotatedScreen from '@theme/components/tour/AnnotatedScreen.vue'
import TourSteps from '@theme/components/tour/TourSteps.vue'

const connect = [
  { x: 67.5, y: 55.3, label: 'Port', text: 'The Arduino\'s. It is usually picked for you.' },
  { x: 32.6, y: 59.8, label: 'Conectar automáticamente (connect automatically)', text: 'Optional: next time the app connects by itself.' },
  { x: 67.5, y: 65.1, label: 'Conectar (connect)', text: 'Opens the port and asks the machine for its state.' }
]

const check = [
  { x: 38.5, y: 9.8, label: 'Modo manual (manual mode)', text: 'Grey bar: protections on. Amber means they are off.' },
  { x: 90, y: 38.3, label: 'Elevador (elevator)', text: 'Check that the position on the screen is the real one.' },
  { x: 90, y: 56.6, label: 'Protecciones (protections)', text: 'Must say **Activas** (on).' },
  { x: 86.6, y: 26, label: 'Peso (weight)', text: 'With the scale empty, close to 0.' },
  { x: 19.4, y: 72.2, label: 'Poner en cero (zero)', text: 'If the weight is not zero, with the scale empty.' },
  { x: 77.8, y: 6.2, label: 'Alarmas (alarms)', text: 'Check that nothing is left unacknowledged.' }
]

const batch = [
  {
    title: 'Ready',
    src: '/tour/ready.webp',
    alt: 'Screen in Auto with the bar saying Lista para un lote.',
    items: [
      { x: 18.6, y: 3.1, label: 'Auto', text: 'Switch to Auto.' },
      { x: 47, y: 9.8, label: 'Lista para un lote (ready for a batch)', text: 'Only now is **Iniciar lote** enabled.' },
      { x: 10.3, y: 92.3, label: 'Iniciar lote (start batch)', text: 'Opens the batch dialog.' }
    ]
  },
  {
    title: 'Batch details',
    src: '/tour/lot-dialog.webp',
    alt: 'Iniciar lote dialog filled in.',
    items: [
      { x: 62.6, y: 39.8, label: 'Número de lote (batch number)', text: 'The batch being processed.' },
      { x: 62.6, y: 49.1, label: 'Cantidad de pastillas (number of pills)', text: 'From 1 to 64.' },
      { x: 34.4, y: 58.8, label: 'Revisé la máquina… (I checked the machine)', text: 'Tick it only after looking: an empty jar, pills in the wheel, nothing inside.' },
      { x: 64.6, y: 69.5, label: 'Iniciar lote', text: 'The machine moves when you press it.' }
    ]
  },
  {
    title: 'Running',
    src: '/tour/running.webp',
    alt: 'Batch running, weighing pill 4 of 10.',
    items: [
      { x: 33, y: 9.8, label: 'En marcha (running)', text: 'Which stage and which pill. Keep hands out of the machine.' },
      { x: 39.1, y: 85.5, label: 'Stages', text: 'Where the batch is.' },
      { x: 95.2, y: 20.5, label: 'Pills', text: 'Done, out of the batch size.' },
      { x: 86.6, y: 26, label: 'Peso (weight)', text: 'Of the pill on the scale.' }
    ]
  },
  {
    title: 'Finished',
    src: '/tour/complete.webp',
    alt: 'Batch finished, with Restablecer highlighted.',
    items: [
      { x: 36.8, y: 9.8, label: 'Lote terminado (batch finished)', text: 'Save the report when the app asks. Remove the jar.' },
      { x: 95.8, y: 62.1, label: 'Exportar lote … (export batch)', text: 'In case the report was not saved.' },
      { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'Goes back to **Inicio** (start) for the next batch.' }
    ]
  }
]

const paused = [
  { x: 38.8, y: 9.8, label: 'Lote en pausa (batch paused)', text: 'Everything still. Resuming repeats the current stage.' },
  { x: 27.3, y: 92.4, label: 'Reanudar (resume)', text: 'The machine moves at once.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote (cancel batch)', text: 'Ends the batch and offers to save the report.' }
]

const problems = [
  {
    title: 'Emergency',
    src: '/tour/emergency.webp',
    alt: 'Machine stopped with the emergency button pressed.',
    items: [
      { x: 48.6, y: 9.8, label: 'Máquina detenida (machine stopped)', text: 'Fix the cause and release the emergency button.' },
      { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'Enabled once the button is released.' }
    ]
  },
  {
    title: 'Fault',
    src: '/tour/fault.webp',
    alt: 'Fault: the elevator did not reach the bottom.',
    items: [
      { x: 40.8, y: 9.8, label: 'What happened and what to do', text: 'Follow what the bar says.' },
      { x: 4.6, y: 3.1, label: 'Manual', text: 'To move the parts by hand, if needed.' },
      { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'After checking the machine.' }
    ]
  },
  {
    title: 'No communication',
    src: '/tour/link-lost.webp',
    alt: 'No communication with the machine.',
    items: [
      { x: 61, y: 9.8, label: 'Sin comunicación (no communication)', text: 'The machine may still be moving. To stop it, use the emergency button.' },
      { x: 89.2, y: 9.7, label: 'Reconectar (reconnect)', text: 'After checking the USB cable and the power.' },
      { x: 95.5, y: 19.8, label: 'Readings', text: 'Dashes: there is no current data.' }
    ]
  }
]

const exportItems = [
  { x: 95.8, y: 62.1, label: 'Exportar lote … (export batch)', text: 'The last finished or cancelled batch. During a batch it is **Exportar hasta ahora** (export so far).' }
]

const disconnect = [
  { x: 72.3, y: 61.6, label: 'Desconectar (disconnect)', text: 'Closes the port. It does not stop the machine.' }
]
</script>

# Daily operation

A normal day, from switching the machine on to switching it off. Every button is explained in the [App tour](./app-tour). Before using the machine for the first time, read [Safety](./safety).

The app is in Spanish. Labels are given in bold with an English gloss the first time.

## 1. Power up

1. Check that the scale is empty. The controller zeroes the scale when it starts, so anything left on it becomes the zero.
2. Switch the machine on. It starts in **Manual** with the protections on, and nothing moves.
3. Plug the USB cable into the computer and open Lotech.

## 2. Connect

<AnnotatedScreen src="/tour/connect.webp" alt="Connection screen." :items="connect" />

1. Choose the Arduino's port, if it was not picked for you.
2. Press **Conectar** (connect). The bar says **Consultando a la máquina…** (asking the machine) until it answers.

Do not connect while a batch is running: opening the port can restart the Arduino and lose the batch.

If **Se recuperó el lote …** (batch recovered) appears when the app opens, the last session closed with a batch unfinished. Its record can be exported with **Exportar hasta ahora** (export so far). Starting a new batch closes it as cancelled.

## 3. Check

<AnnotatedScreen src="/tour/manual.webp" alt="Manual mode just after connecting, with the part readings." :items="check" />

1. The bar says **Modo manual** (manual mode) and **Protecciones** (protections) says **Activas** (on).
2. The **Elevador** (elevator) position on the screen is the real one. The protections trust its sensor: if it stops answering, the controller keeps the last position. See [The stages of a batch](./how-it-works#what-they-do-not-cover).
3. With the scale empty, **Peso** (weight) is close to 0. If not, press **Poner en cero** (zero).
4. **Alarmas** (alarms) has nothing left unacknowledged from the last session.

## 4. Run batches

For each batch:

1. Load pills into the wheel and put an empty jar on the elevator.
2. Switch to **Auto**. The bar says **Lista para un lote** (ready for a batch).
3. Press **Iniciar lote** (start batch), and type the batch number and the number of pills, from 1 to 64.
4. Check the machine, tick **Revisé la máquina…** (I checked the machine) and press **Iniciar lote**. The machine starts moving.
5. Keep your hands out while it says **En marcha** (running).
6. When it finishes, the bar says **Lote terminado** (batch finished) and the app asks where to save the CSV report.
7. Remove the jar and press **Restablecer** (reset). The bar goes back to **Lista para un lote**.

<TourSteps label="A batch, step by step" :screens="batch" />

If the machine does not confirm the start within 3 s, the app withdraws the request and shows the alarm **La máquina no arrancó** (the machine did not start). You can start again. If it happens again, switch the controller off and on.

## 5. Pause or cancel

<AnnotatedScreen src="/tour/paused.webp" alt="Batch paused." :items="paused" />

- **Pausar** (pause) stops everything. **Reanudar** (resume) moves the machine at once and repeats the current stage from its beginning, except that a dose already started is only finished.
- If you moved the elevator during the pause, put it back where it was before resuming. If you turned the wheel, cancel the batch instead.
- **Cancelar lote** (cancel batch) asks first, ends the batch and offers to save what was weighed. Pills already in the jar stay there.
- Switching to **Manual** also stops the batch. When you go back to **Auto**, choose **Descartar lote** (discard batch) or **Continuar lote** (continue batch).

## 6. If something goes wrong

<TourSteps label="Stops and faults" :screens="problems" />

- **Emergency.** Press the emergency button on the machine. **PARAR TODO** (stop everything), at the bottom right, also stops every motor, but it depends on the computer and the cable. Fix the cause, release the button and press **Restablecer**. A stopped batch cannot be continued.
- **Fault.** The red bar says what happened and what to do. If a part has to be moved by hand, switch to **Manual**. Then press **Restablecer**, which ends the batch.
- **No communication.** The machine may still be moving: to stop it, use the emergency button. Check the USB cable and the power, and press **Reconectar** (reconnect).
- **Alarms.** Read each one, and press **Reconocer** (acknowledge) once it is dealt with.

[Troubleshooting](./troubleshooting) covers each case in detail.

## 7. Export the report

<AnnotatedScreen src="/tour/complete.webp" alt="Batch finished, with the Exportar lote button." :items="exportItems" />

- When a batch finishes or is cancelled, the app asks where to save the report.
- If it was not saved, **Exportar lote …** (export batch), in the readings, saves it later. Only the last batch is there: once another one starts, the previous one can no longer be exported from the screen.
- During a batch, **Exportar hasta ahora** saves what has been weighed so far.

The file's contents are described in [CSV format](../reference/csv-format).

## 8. End of the day

1. Finish or cancel the current batch, save its report, remove the jar and press **Restablecer**.
2. Open **Configuración** (settings) and press **Desconectar** (disconnect). Disconnecting does not stop the machine: if it is running, the app warns you first.

<AnnotatedScreen src="/tour/settings.webp" alt="Configuración panel with the Desconectar button." :items="disconnect" />

3. Close the app and switch the machine off.
4. To clean it, follow the [lockout steps](./safety#lockout) and [Cleaning and care](../maintenance/cleaning).
