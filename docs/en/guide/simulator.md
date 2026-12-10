<script setup>
import { withBase } from 'vitepress'
</script>

# Using the simulator

The <a :href="withBase('/simulator/')" target="_self">simulator</a> is the same app that controls the machine. The only difference is what it is connected to: a model of the controller that runs in your browser and answers the same [serial commands](../reference/serial-protocol). Like the app, it is in Spanish.

## Things to try

**Run a batch.** Press **Probar un lote** to process three pills. The bar at the bottom shows the current stage. At the end you can download the same CSV report the desktop app saves.

**Go faster.** Use **2x** or **4x** in the **Simulador** panel.

**Open it up.** Under **Cubierta**, choose **Con** (with the cover), **Clara** (see-through) or **Sin** (without it). You can change it at any time, also while a batch is running. The screen on the cover shows the current stage and the pill count, and the ring on its top has the colour of the app's status banner.

**Use the buttons on the cover.** The blue one starts a batch, pauses it and resumes it. The red one is the machine's emergency button: click it to press it, and again to release it. After that, choose **Restablecer** in the app. Both work with **Con** and **Clara**.

The cover is drawn from a photo of Lotec's real machine, the QC | 20. Its measurements are approximate, and the desktop app does not show it.

**Break something.** Under **Provocar un problema**:

| Button | What happens |
| --- | --- |
| **Botón de emergencia** (emergency button) | Everything stops. Releasing the button is not enough to continue: you also have to press **Restablecer**. |
| **Trabar el elevador** (jam the elevator) | If the elevator cannot reach its end position in time, the batch stops with an alarm. |
| **Desconectar la balanza** (unplug the scale) | Weighing times out, and the batch continues without reliable weights and raises an alarm. |

**Drive it by hand.** Switch to **Manual** and hold **Subir** to raise the elevator. The grinder (*Molinillo*) only starts with the elevator at the top. With the elevator at the bottom, hold **Tapa** to push a cap onto the jar.

**Change the lights.** Open **Configuración**, then **Luces**, to colour the 30 LEDs inside the base. With the cover on, their light shines out through its openings.

**Type commands.** Open **Registro** at the top right and send `STATUS` or `GET:DELAYS`.

**Look around.** Choose the free view, the first button in the camera bar, then drag to rotate and scroll to zoom.

## What is simulated

The stages, timings, safety checks, settings and main messages follow the firmware. The physics is simple: the elevator moves at the configured speed, and each pill weighs about one gram with some variation.

It does not model pills getting stuck, motors losing steps or electrical noise. Every weight settles in 0.6 s, and the elevator sensor never fails. Use it to learn the machine, not to choose settings for a real one.

Settings are kept in your browser. To restore the controller's defaults, send `RESET:SETTINGS` in **Registro** and reconnect. The app still shows the old sensor distances, scale settings and lights. To reset those too, clear this site's data in your browser.
