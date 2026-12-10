---
outline: [2, 3]
---

<script setup>
import { withBase } from 'vitepress'
import AnnotatedScreen from '@theme/components/tour/AnnotatedScreen.vue'

const connect = [
  { x: 67.5, y: 55.3, label: 'Port', text: 'The serial ports. The list refreshes every 3 s, so you can plug the cable in with the app open. A port with a known name, such as Arduino, usbserial or COM3, is picked for you, and so is the only port. With no ports it says «Conecte la máquina por USB…» (connect the machine by USB).' },
  { x: 32.6, y: 59.8, label: 'Conectar automáticamente (connect automatically)', text: 'Remembers the chosen port. The next time the app finds it, it connects by itself half a second later.' },
  { x: 67.5, y: 65.1, label: 'Conectar (connect)', text: 'Opens the port and asks the machine for its mode and stage. Disabled until a port is chosen. If it fails, the error appears in red below.' },
  { x: 61, y: 70.4, label: 'Lotec', text: 'Link to the people who designed and built the machine.' }
]

const overview = [
  { x: 18.6, y: 3.1, label: 'Manual / Auto', text: 'The machine\'s mode. It shows the mode the controller reported, not the one you last asked for. See «Change mode» below.' },
  { x: 35.2, y: 3.1, label: 'Conectado a … (connected to)', text: 'The port in use. It changes to **Sin comunicación** (no communication) when the machine stops answering.' },
  { x: 77.8, y: 6.2, label: 'Alarmas (alarms)', text: 'Opens the alarm panel. A badge counts the alarms nobody has acknowledged.' },
  { x: 86.6, y: 6.2, label: 'Configuración (settings)', text: 'Opens the settings, the theme and **Desconectar** (disconnect).' },
  { x: 95.5, y: 6.2, label: 'Registro (log)', text: 'Opens the technical log: the machine\'s messages and a line to send commands.' },
  { x: 47, y: 9.8, label: 'Status bar', text: 'Always visible. Says what the machine is doing and what to do next. Its colour and icon change with the state.' },
  { x: 50, y: 42, label: '3D view', text: 'The machine, drawn from what the controller reports. Drag to turn it. Next to the elevator it shows the distance its sensor measures, in mm.' },
  { x: 14.8, y: 81.6, label: 'Camera', text: 'Free, isometric, side, front and top views. Keys 1 to 5 also work, except while typing or with a dialog open.' },
  { x: 95.5, y: 16.5, label: 'Lote (batch)', text: 'Pills done out of the batch size, with a progress bar. During a batch it also shows the batch number and how long it has run.' },
  { x: 95.5, y: 26, label: 'Último peso / Peso (last weight / weight)', text: 'In grams. It says **Peso** when the reading is live (in Manual, or while weighing) and **Último peso**, in grey, the rest of the time.' },
  { x: 95.5, y: 34.9, label: 'Partes (parts)', text: 'State of the elevator, wheel, pill pusher, grinder and cap pusher. A moving part is bold, with a green dot. **Protecciones** (protections) turns amber when they are off.' },
  { x: 2.4, y: 86.5, label: 'Batch stages', text: 'The nine stages, from **Inicio** (start) to **Listo** (done). The current one is highlighted, and its bar fills over the time the stage usually takes. Auto only.' },
  { x: 10.3, y: 92.3, label: 'Iniciar lote, Pausar, Reanudar, Cancelar lote', text: 'Start batch, pause, resume, cancel batch. Each keeps its place and is disabled when it does not apply, so a double click on **Pausar** never lands on **Reanudar**. Auto only.' },
  { x: 50.4, y: 92.3, label: 'Restablecer (reset)', text: 'Clears a stop, a fault or a finished batch. It moves nothing and always ends the batch. Highlighted when enabled.' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO (stop everything)', text: 'Stops every motor. Never disabled, and stays above any dialog.' }
]

const lotDialog = [
  { x: 62.6, y: 39.8, label: 'Número de lote (batch number)', text: 'Required. It appears in the **Lote** reading, in the report and in its file name.' },
  { x: 62.6, y: 49.1, label: 'Cantidad de pastillas (number of pills)', text: 'From 1 to 64. Starts at **Pastillas por lote** (pills per batch) from the settings, and replaces it.' },
  { x: 34.4, y: 58.8, label: 'Revisé la máquina… (I checked the machine)', text: 'The machine has no sensor for the jar, the pills or hands, so a person has to look. You cannot start without ticking it.' },
  { x: 49.4, y: 69.5, label: 'Volver (back)', text: 'Closes without starting. The form is empty every time it opens.' },
  { x: 64.6, y: 69.5, label: 'Iniciar lote (start batch)', text: 'Enabled with a number, a valid size and the tick. The machine starts moving when you press it.' },
  { x: 62, y: 28, label: 'Close', text: 'Same as **Volver**.' }
]

const running = [
  { x: 33, y: 9.8, label: 'En marcha: stage (running)', text: 'Green edge. While dosing, weighing and transferring it says which pill is in progress.' },
  { x: 89.5, y: 15.8, label: 'Batch L-2412 and time', text: 'Batch number, and minutes and seconds since it started.' },
  { x: 95.2, y: 20.5, label: 'Pills done', text: 'Counts up when each pill has been transferred.' },
  { x: 86.6, y: 26, label: 'Peso (weight)', text: 'While weighing the reading is live and says **Peso**. In the other stages it goes back to **Último peso**.' },
  { x: 86.6, y: 34.9, label: 'Partes (parts)', text: 'The moving part has a green dot.' },
  { x: 95.8, y: 62.1, label: 'Exportar hasta ahora (export so far)', text: 'Saves the CSV report with what has been weighed so far. The batch carries on.' },
  { x: 39.1, y: 85.5, label: 'Current stage', text: 'Its bar fills over the stage\'s expected duration.' },
  { x: 37.8, y: 45.8, label: 'Elevator distance', text: 'What the elevator\'s sensor measures, in mm.' },
  { x: 17.8, y: 92.4, label: 'Pausar (pause)', text: 'Enabled while the batch runs.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote (cancel batch)', text: 'Enabled while running or paused. Asks for confirmation.' }
]

const paused = [
  { x: 38.8, y: 9.8, label: 'Lote en pausa (batch paused)', text: 'Amber. On resuming, the machine moves at once and repeats the current stage.' },
  { x: 27.3, y: 92.4, label: 'Reanudar (resume)', text: 'Only enabled while paused. It does not ask for confirmation.' },
  { x: 38.5, y: 92.4, label: 'Cancelar lote (cancel batch)', text: 'Ends the batch. Asks for confirmation.' },
  { x: 17.8, y: 92.4, label: 'Pausar (pause)', text: 'Disabled: it is already paused.' },
  { x: 50, y: 85.5, label: 'Stage where it paused', text: 'Stays highlighted. This is the stage that is repeated on resuming.' }
]

const cancelDialog = [
  { x: 32.2, y: 42.6, label: '¿Cancelar el lote? (cancel the batch?)', text: 'Says what happens: the machine stops, the batch cannot be continued, the pills stay in the jar, and the report is saved.' },
  { x: 50.4, y: 56.3, label: 'Volver (back)', text: 'Has the focus when the dialog opens, so a stray Enter never confirms.' },
  { x: 66.6, y: 56.3, label: 'Cancelar el lote (cancel the batch)', text: 'Ends the batch, sends a reset and offers to save the report.' }
]

const complete = [
  { x: 36.8, y: 9.8, label: 'Lote terminado (batch finished)', text: 'Blue: your turn. Remove the jar and press **Restablecer**.' },
  { x: 96.6, y: 20.5, label: '10 de 10 pastillas', text: 'The full batch.' },
  { x: 95.8, y: 62.1, label: 'Exportar lote … (export batch)', text: 'Saves the last finished batch\'s report again, as often as needed, until another batch starts.' },
  { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'Highlighted. Goes back to **Inicio** without moving anything.' },
  { x: 93.7, y: 85.5, label: 'Listo (done)', text: 'The last stage: waits for someone to remove the jar.' }
]

const emergency = [
  { x: 48.6, y: 9.8, label: 'Máquina detenida (machine stopped)', text: 'Red. While the emergency button is still pressed it says so, and asks you to fix the cause and release it.' },
  { x: 79.8, y: 6.2, label: 'Alarmas (alarms)', text: 'The alarm «Se presionó el botón de emergencia» (the emergency button was pressed) is waiting.' },
  { x: 28.1, y: 85.5, label: 'Stage', text: 'Where it stopped. A stopped batch cannot be continued.' },
  { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'Disabled while the button is pressed. Once released it is enabled, and the bar changes to «Compruebe que no haya peligro y presione Restablecer» (check that it is safe and press reset).' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO', text: 'Still available. Pressing it twice does no harm.' }
]

const fault = [
  { x: 40.8, y: 9.8, label: 'Fault', text: 'Red, with the alarm\'s title and what to do. Here the elevator did not reach the bottom in time.' },
  { x: 4.6, y: 3.1, label: 'Manual', text: 'With a fault you can switch to Manual to move the parts and clear it. **Auto** stays disabled until a reset.' },
  { x: 71.8, y: 85.5, label: 'Stage of the fault', text: 'Where the batch stopped.' },
  { x: 95.8, y: 62.1, label: 'Exportar hasta ahora (export so far)', text: 'The batch\'s record is still available.' },
  { x: 49.1, y: 92.4, label: 'Restablecer (reset)', text: 'Highlighted. After checking the machine, it ends the batch and goes back to **Inicio**.' }
]

const linkLost = [
  { x: 31, y: 3.1, label: 'Sin comunicación (no communication)', text: 'Nothing has come from the machine for 7 s. It sends a heartbeat every 5 s.' },
  { x: 61, y: 9.8, label: 'Sin comunicación con la máquina', text: 'Red. The machine may still be moving. To stop it, use the emergency button on the machine.' },
  { x: 89.2, y: 9.7, label: 'Reconectar (reconnect)', text: 'Closes the port and opens it again.' },
  { x: 31.2, y: 51.8, label: 'Última posición conocida (last known position)', text: 'The 3D view turns grey and shows where the machine was when it last answered.' },
  { x: 95.5, y: 19.8, label: 'Readings', text: 'Replaced by dashes, so old values are never shown as current.' },
  { x: 84.6, y: 91.8, label: 'PARAR TODO', text: 'Still sent, but it may not arrive. If the machine does not confirm within 1.5 s, the app raises the alarm **La máquina no confirmó la parada** (the machine did not confirm the stop).' }
]

const alarmStrip = [
  { x: 49.6, y: 16.3, label: 'Alarm strip', text: 'The newest alarm nobody has acknowledged: what happened and what to do. It stays until someone acknowledges it. It is hidden while the status bar is red, and while the alarm panel is open.' },
  { x: 90.2, y: 16.2, label: 'Reconocer (acknowledge)', text: 'Marks the alarm as seen. It moves to the history.' },
  { x: 80.2, y: 6.2, label: 'Badge', text: 'How many alarms are waiting. With more than one, the strip offers **Ver N más** (see N more).' },
  { x: 95.8, y: 68, label: 'Exportar lote … (export batch)', text: 'A stopped batch can be exported too.' }
]

const alarms = [
  { x: 77.8, y: 6.2, label: 'Alarmas (alarms)', text: 'The button stays marked while the panel is open. Click it again to close it.' },
  { x: 60.8, y: 22.1, label: 'Sin reconocer (not acknowledged)', text: 'How many are waiting. With more than one, **Reconocer todas** (acknowledge all) appears.' },
  { x: 76.6, y: 27.7, label: 'Alarm', text: 'Title and what to do. Red for high severity, amber for medium.' },
  { x: 49.2, y: 34.5, label: 'Severity and time', text: '**Alta** (high) or **Media** (medium), date and time, and how many times it repeated.' },
  { x: 69.8, y: 34.6, label: 'Reconocer (acknowledge)', text: 'Moves it to **Historial** (history), below. The last 100 are kept.' },
  { x: 75.6, y: 16.2, label: 'Close', text: 'Escape also works, with the focus inside the panel.' }
]

const manual = [
  { x: 4.6, y: 3.1, label: 'Manual', text: 'Selected. In Manual the batch stages and buttons fold away, and **Restablecer** stays.' },
  { x: 38.5, y: 9.8, label: 'Modo manual (manual mode)', text: 'Grey with the protections on. Amber with them off.' },
  { x: 1.8, y: 31.6, label: 'Subir ● (up)', text: 'Raises the elevator while held. Disabled at the top, with the protections on.' },
  { x: 19.4, y: 31.6, label: 'Bajar ● (down)', text: 'Lowers the elevator while held. Disabled at the bottom or with the grinder on, with the protections on.' },
  { x: 1.8, y: 41.1, label: 'Girar ● (turn)', text: 'Turns the dosing wheel while held.' },
  { x: 19.4, y: 41.1, label: '1 pastilla (1 pill)', text: 'Turns the wheel by one slot.' },
  { x: 1.8, y: 50.7, label: 'Pastilla ● (pill)', text: 'Pushes the pill from the scale into the jar while held.' },
  { x: 19.4, y: 50.7, label: 'Tapa ● (cap)', text: 'Pushes the cap while held.' },
  { x: 1.8, y: 60.2, label: 'Encender (on)', text: 'Starts the grinder. Disabled if it is already on, or with the elevator away from the top and the protections on.' },
  { x: 19.4, y: 60.2, label: 'Apagar (off)', text: 'Stops the grinder. Never disabled.' },
  { x: 19.4, y: 72.2, label: 'Poner en cero (zero)', text: 'Tares the scale. Do it with the scale empty.' },
  { x: 19.4, y: 84.2, label: 'Desactivar… (turn off)', text: 'Turns the protections off, after a confirmation. While they are off, the button becomes **Activar protecciones** (turn protections on).' },
  { x: 86.6, y: 26, label: 'Peso (weight)', text: 'Always live in Manual.' },
  { x: 11.8, y: 95.1, label: 'Restablecer (reset)', text: 'Enabled after a fault or a stop, as in Auto.' }
]

const settings = [
  { x: 75, y: 21.9, label: 'Elevador (elevator)', text: 'Maximum up and down times, the distances the sensor reads at the top and the bottom, and speed.' },
  { x: 75, y: 27.3, label: 'Rueda dosificadora (dosing wheel)', text: 'Pills per batch, slots in the wheel, speed, and the wait after dosing.' },
  { x: 75, y: 32.8, label: 'Balanza (scale)', text: 'Maximum weighing time, calibration factor and smallest change.' },
  { x: 75, y: 38.2, label: 'Empuja pastilla (pill pusher)', text: 'Push time and maximum on time.' },
  { x: 75, y: 43.7, label: 'Molinillo (grinder)', text: 'Grinding time and maximum on time.' },
  { x: 75, y: 49.1, label: 'Empuja tapa (cap pusher)', text: 'Push time and maximum on time.' },
  { x: 75, y: 54.6, label: 'Luces (lights)', text: 'Brightness and colour of the 30 LEDs. See the next figure.' },
  { x: 50.2, y: 61.6, label: 'Tema claro / Tema oscuro (light / dark theme)', text: 'Changes the app\'s colours. Always available.' },
  { x: 72.3, y: 61.6, label: 'Desconectar (disconnect)', text: 'Closes the port. If the machine is running it asks first: disconnecting does not stop it.' },
  { x: 75.6, y: 16.2, label: 'Close', text: 'Escape also works, with the focus inside the panel.' }
]

const leds = [
  { x: 75, y: 21.8, label: 'Luces (lights)', text: 'The open section. Click again to close it. It is locked together with the other settings.' },
  { x: 55.2, y: 25.7, label: 'Brillo (brightness)', text: 'From 0 to 255. Sent when you let go of the slider.' },
  { x: 55.6, y: 31.2, label: 'Color', text: 'Picks a colour to apply.' },
  { x: 77, y: 34.4, label: 'Aplicar a todos / Aplicar a N LEDs (apply to all / to N LEDs)', text: 'Applies the picked colour to the selected LEDs, or to all of them if none are selected.' },
  { x: 61.7, y: 40.4, label: 'Quick colours', text: 'Cálido, Lotec, Menta, Violeta and Coral (warm, Lotec blue, mint, violet, coral). Applied on a click. There is no red, amber or green: on this machine they mean stop, warning and running.' },
  { x: 69.4, y: 48.2, label: 'Todos / Limpiar (all / clear)', text: 'Selects every LED, or clears the selection.' },
  { x: 64.6, y: 62.5, label: 'LEDs', text: 'One square per LED, in its current colour. A click adds it to the selection or removes it.' },
  { x: 59.2, y: 77.1, label: 'Selección rápida (quick selection)', text: 'Selects ten at a time: 1-10, 11-20, 21-30.' },
  { x: 52, y: 84.4, label: 'Apagar todo (all off)', text: 'Turns every LED off and clears the selection.' }
]

const consoleItems = [
  { x: 74.5, y: 40, label: 'Messages', text: 'Each line with its time. Errors are highlighted in red and warnings in bold. Lines starting with `>` are the commands sent.' },
  { x: 60, y: 79.4, label: 'Comando (command)', text: 'A command from the serial protocol. ↑ and ↓ go through the ones sent, Enter sends.' },
  { x: 77.5, y: 76, label: 'Enviar (send)', text: 'Disabled with an empty line, or when the command is not allowed right now.' },
  { x: 63.6, y: 83.2, label: 'Hint', text: 'When the command is not allowed, it says that only asking and stopping are possible now.' },
  { x: 74.2, y: 83.2, label: 'Seguir (follow)', text: 'When ticked, the list scrolls to the newest line by itself.' },
  { x: 75.6, y: 16.2, label: 'Close', text: 'Escape also works, with the focus inside the panel.' }
]
</script>

# App tour

Every screen of the app, with its buttons and indicators numbered. Point at a number, or move the keyboard focus to it, to highlight what it does, and the other way round. A click keeps the highlight.

The app is in Spanish. Each label is given in bold with an English gloss the first time, for example **Registro** (log).

The pictures come from the <a :href="withBase('/simulator/')" target="_self">simulator</a>, which is the same app connected to a simulated machine. On the real machine the port name changes: where it says «Simulador Lotech» you see something like `COM3`. The app starts in the dark theme, and **Configuración** (settings) has **Tema claro** (light theme).

## Connecting

This is the first thing you see, over the blurred 3D view.

<AnnotatedScreen src="/tour/connect.webp" alt="Connection screen: the Lotec logo, the port list, the Conectar automáticamente box and the Conectar button." :items="connect" />

On connecting, the status bar says **Consultando a la máquina…** (asking the machine) until the controller answers. Until then the controls are disabled. The machine starts in **Manual**.

::: warning Do not connect during a batch
Opening the port can restart the Arduino, which loses the batch. See [Getting started](./getting-started).
:::

## The main screen

It always has the same layout: the header and status bar at the top, the 3D view in the middle, the readings on the right and the controls at the bottom. The **Alarmas** (alarms), **Configuración** and **Registro** panels open over the 3D view, one at a time, so the status, readings and controls are never covered.

<AnnotatedScreen src="/tour/ready.webp" alt="Main screen in Auto, ready for a batch: header, status bar, 3D view, readings on the right, stages and buttons at the bottom." :items="overview" />

### The status bar

Colour is never the only cue: every state has its own icon and words.

| Colour | States | Meaning |
| --- | --- | --- |
| Red | **Sin comunicación con la máquina** (no communication), **Parada sin confirmar** (stop not confirmed), **Deteniendo…** (stopping), **Máquina detenida** (machine stopped), a fault | Danger or a stop |
| Amber | **Lote en pausa** (batch paused), **Modo manual, protecciones desactivadas** (manual, protections off) | Something is not normal |
| Blue | **Lote terminado** (batch finished) | Your turn |
| Green edge | **En marcha: …** (running), **Iniciando…** (starting) | The machine is moving |
| Grey edge | **Lista para un lote** (ready for a batch), **Modo manual**, **Consultando a la máquina…** | Waiting |

### Change mode

You can switch between **Manual** and **Auto** in most states. Not without communication, while the app is asking the machine, while it is stopping or starting, or with the machine stopped. With a fault, **Auto** is disabled: a fault is cleared in the mode it happened in, or by hand in Manual.

- Switching to **Manual** with a batch running asks first: **¿Pasar a Manual con un lote en curso?** (switch to Manual with a batch running?). The machine stops where it is.
- Going back to **Auto** with an unfinished batch asks what to do: **Descartar lote** (discard batch) or **Continuar lote** (continue batch). If the batch was running, continuing moves the machine at once. If it was paused, you return to it and it stays paused until you press **Reanudar** (resume).

## Start a batch

**Iniciar lote** (start batch) opens this dialog. It is only enabled when the bar says **Lista para un lote**: in Auto, at the start stage, not paused, with no fault and no stop.

<AnnotatedScreen src="/tour/lot-dialog.webp" alt="Iniciar lote dialog with a batch number, a number of pills, the check box ticked, and the Volver and Iniciar lote buttons." :items="lotDialog" />

After you confirm, the bar says **Iniciando…**. If the machine does not confirm the start within 3 s, the app withdraws the request, so the machine cannot start by surprise later, and raises the alarm **La máquina no arrancó** (the machine did not start).

## A batch running

<AnnotatedScreen src="/tour/running.webp" alt="Batch L-2412 running, weighing pill 4 of 10. The readings show the live weight." :items="running" />

## Pause and cancel

<AnnotatedScreen src="/tour/paused.webp" alt="Batch paused at the Transfiriendo stage, with Reanudar and Cancelar lote enabled." :items="paused" />

**Cancelar lote** asks for confirmation:

<AnnotatedScreen src="/tour/cancel-dialog.webp" alt="Dialog ¿Cancelar el lote? with the Volver and Cancelar el lote buttons." :items="cancelDialog" />

## End of a batch

<AnnotatedScreen src="/tour/complete.webp" alt="Batch finished: blue bar, 10 of 10 pills, Exportar lote L-2412, and Restablecer highlighted." :items="complete" />

When a batch finishes, the desktop app asks where to save the CSV report. In the simulator a **Lote completo** (batch complete) notice appears with **Descargar** (download). The format is in [CSV format](../reference/csv-format).

## Stops, faults and the connection

### Emergency button

<AnnotatedScreen src="/tour/emergency.webp" alt="Machine stopped with the emergency button pressed. Restablecer is disabled." :items="emergency" />

**PARAR TODO** leads to the same **Máquina detenida** bar, after **Deteniendo…**. It depends on the computer and the cable, so it does not replace the emergency button on the machine.

### Fault

<AnnotatedScreen src="/tour/fault.webp" alt="Fault: the elevator did not reach the bottom. Restablecer highlighted." :items="fault" />

The possible faults, and what to do about each, are in [Troubleshooting](./troubleshooting).

### No communication

<AnnotatedScreen src="/tour/link-lost.webp" alt="No communication with the machine: red bar with Reconectar, grey 3D view and readings replaced by dashes." :items="linkLost" />

## Alarms

An alarm is a message from the machine that needs you to do something. The newest one stays in a strip under the status bar:

<AnnotatedScreen src="/tour/alarm-strip.webp" alt="Alarm strip: Se presionó el botón de emergencia, with the Reconocer button." :items="alarmStrip" />

The **Alarmas** panel has all of them:

<AnnotatedScreen src="/tour/alarms.webp" alt="Alarm panel with one alarm not acknowledged, its severity, the time and the Reconocer button." :items="alarms" />

With no alarms the panel says **No hubo alarmas.** (there were no alarms). Commands the machine refuses are not alarms: they show as a short notice, for example **Suelte el botón de emergencia antes de restablecer** (release the emergency button before resetting).

## Manual mode

Each part moves on its own. Buttons marked ● move a part only while you hold them, with the mouse, a finger, or the space bar or Enter. The part stops when you let go, and also if the window loses focus or is hidden, or the button is disabled.

<AnnotatedScreen src="/tour/manual.webp" alt="Manual mode: the Control manual panel on the left with the groups Elevador, Rueda dosificadora, Empujadores, Molinillo, Balanza and Protecciones." :items="manual" />

All manual controls except **Apagar** (off) and **Activar protecciones** are disabled outside **Modo manual**: without communication, while the app is asking the machine, with the machine stopped, and in Auto. After a fault that happened in Manual they stay enabled, so you can clear it.

**Desactivar…** asks first: **¿Desactivar las protecciones?** (turn the protections off?). Without them the elevator does not stop at the ends of its travel and the grinder can start with the blade exposed. This is for maintenance only. They come back on when you switch to Auto. See [Safety](./safety).

## Settings

<AnnotatedScreen src="/tour/settings.webp" alt="Configuración panel with its sections closed, and the Tema claro and Desconectar buttons." :items="settings" />

Each setting has a number box and a slider, with its unit, its range and a line of help. It is sent to the machine when you let go of the slider, press Enter or leave the box. A value out of range is moved to the nearest limit. What each one does is in [Settings](../reference/settings).

The settings are locked, with the notice **Se puede cambiar cuando no haya un lote en curso y la máquina responda.** (can be changed when no batch is running and the machine answers), during a batch in Auto (running or paused), without communication, while the app is asking the machine, and while it is stopping or starting. **Tema claro** and **Desconectar** stay available.

### Lights

<AnnotatedScreen src="/tour/leds.webp" alt="Luces section open: brightness, colour, quick colours, the grid of 30 LEDs and the quick selection." :items="leds" />

## Technical log

<AnnotatedScreen src="/tour/console.webp" alt="Registro técnico panel with the machine's messages and the command line with STATUS typed in." :items="consoleItems" />

When the settings and a mode change are allowed, you can send any command. Otherwise, for example during a batch, only `STATUS`, commands starting with `GET:`, `PAUSE`, `STOP` and `EMERGENCY_STOP`. The commands are in [Serial protocol](../reference/serial-protocol).

## When each button is enabled

| Button | Enabled when |
| --- | --- |
| **Iniciar lote** | The bar says **Lista para un lote**. |
| **Pausar** | A batch is running. |
| **Reanudar** | A batch is paused. |
| **Cancelar lote** | A batch is running or paused. |
| **Restablecer** | There is a fault, the batch finished, or the machine is stopped and the emergency button is not pressed. |
| **Manual** / **Auto** | Ready, running, paused, batch finished, in Manual, or with a fault. Not **Auto** with a fault. |
| Manual controls | In Manual, with or without protections, or after a fault in Manual. Each also has its own conditions, see [Manual mode](#manual-mode). |
| Settings | No batch in Auto, communication working, and not asking, stopping or starting. |
| **Enviar** (Registro) | Any command when the settings and a mode change are allowed. Otherwise only asking and stopping. |
| **PARAR TODO**, **Apagar** (grinder), **Activar protecciones**, **Tema claro**, **Desconectar** | Always. |
