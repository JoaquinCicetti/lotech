<script setup>
import { withBase } from 'vitepress'
</script>

# FAQ

## Weights {#weights}

### Why do the weights vary from pill to pill?

Part of it is the pills themselves. The rest comes from the scale:

- The app shows and saves the scale's reading as the controller sends it. It does not filter or adjust it.
- For each pill, the report keeps the average of the readings taken during the **Pesaje** (weigh) stage. With more than 10 readings it drops the highest and lowest tenth first.
- The controller ignores changes smaller than **Cambio mínimo** (smallest change), 0.05 g by default. Lower it for light pills.
- The scale is set to zero after every pill except the last. Vibration, a pill that is still rolling, or dust on the scale all show up in the reading.
- With the current firmware, the weight is rarely seen as stable, so each pill probably takes the full weighing time, 2 s by default. See [known issues](../reference/firmware#known-issues).

If the weights are off by the same proportion, [calibrate the scale](../maintenance/calibration).

### A pill shows about 0 g. What happened?

Its slot was probably empty. Nothing checks that a pill dropped, so an empty slot still counts as a pill, and the report shows its weight as about 0 g. Two pills at once show as about twice the weight. Check the CSV after each batch.

### Why does the CSV say mg when the screen says g?

The screen shows grams, as the controller sends them. The report multiplies by 1000 and saves milligrams. See [CSV format](../reference/csv-format).

## Running batches

### How many pills can a batch have?

From 1 to 64 in the app. The firmware accepts up to 200, but the app does not let you ask for more than 64.

### Can I run the machine without the distance sensor?

It is not supported. The sensor is the only way the controller knows where the elevator is. Without it, the controller falls back on the elevator's time limits, and the grinder's safety check (elevator at the top) no longer means anything. If the sensor does not start, the **Registro** (log) shows `PROX:INIT_FAIL` when the Arduino starts. Fix the sensor before running batches. See the [known issues](../reference/firmware#known-issues).

### What happens if the USB cable is disconnected during a batch?

The controller does not notice: the batch carries on by itself, and **PARAR TODO** cannot reach it. After 7 seconds without data the app shows *Sin comunicación con la máquina* (no communication) and raises an alarm.

1. If you need to stop the machine, use the emergency button on the machine.
2. Check the cable and press **Reconectar** (reconnect).
3. Opening the port can restart the Arduino, which loses the batch. The app then shows *El controlador se reinició durante un lote* (the controller restarted during a batch). Remove the jar before the next batch.

The pills already weighed stay in the app. You can still export them, see the next question.

### Where is the CSV report?

When a batch finishes, the app asks where to save it. The suggested name is `lotech_<batch>_<date and time>.csv`. If you cancel, export it later from the readings on the right: **Exportar hasta ahora** (export so far) during a batch, or **Exportar lote …** (export batch) for the last one. After **Cancelar lote** (cancel batch), the app also offers to save what was recorded. See [CSV format](../reference/csv-format).

### Why can I not press **Iniciar lote** or **Restablecer**?

The bar at the top says why. See [Troubleshooting](./troubleshooting).

## Settings

### Do the settings survive a restart?

The controller saves its settings in its EEPROM, so they survive a restart as long as the saved data is valid. They normally survive a firmware upload too, but check them afterwards (to confirm on the machine). The app keeps its own copy and asks the controller for most of them when it connects. It cannot ask for the calibration factor, the smallest change or the sensor distances, so another computer may show different values. See [Settings](../reference/settings).

### Can I change settings during a batch?

No. **Configuración** (settings) is locked while a batch runs and while the machine does not answer.

## Software

### Does the simulator need the machine?

No. The <a :href="withBase('/simulator/')" target="_self">simulator</a> runs in the browser with a model of the controller. See [Using the simulator](./simulator).

### Which computers does the app run on?

The releases have a Windows installer only. You can build the app for macOS or Linux from source, see [Getting started](./getting-started#from-source).

### How do I update the app?

Download the latest installer from [Releases](https://github.com/JoaquinCicetti/lotech/releases) and run it. See [Changelog](../reference/changelog) for what changed.

### How do I update the firmware?

With PlatformIO, from the `controller/` folder: `pio run --target upload`. Close the app first, because only one program can use the port. The steps are in [Assembly and parts](../maintenance/assembly#firmware-upload).

### Which firmware version is on the board?

The firmware does not report a version. It always prints `LOTECH Controller v1.0` when it starts. Keep a note of the commit you uploaded.

### Is Lotech a certified device?

No. It is a prototype. See [Safety](./safety).
