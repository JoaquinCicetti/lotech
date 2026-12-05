---
outline: [2, 2]
---

<script setup>
import CycleExplorer from '@theme/components/cycle/CycleExplorer.vue'
import PillPath from '@theme/components/cycle/PillPath.vue'
import CycleTiming from '@theme/components/cycle/CycleTiming.vue'
</script>

# Cycle explorer

Three ways to see how the firmware takes a batch from start to finish. Everything they show comes from the controller's code; what depends on the machine, such as how long the elevator takes to arrive, is marked as an estimate. The text summary is in [How the machine works](./how-it-works).

## The stages

Each box is a stage of the firmware, with the name it prints over serial after `STATE:`. Dosing, weighing and transferring repeat once for every pill. Below are the paths that can cut a batch short at any time: pause, emergency and reset.

Pick a stage to see which parts are on, what ends it, what can go wrong and which messages it sends.

<CycleExplorer />

## The path of a pill

The machine seen from the side, to scale with the 3D model's measurements, following a batch of three pills: the wheel drops it, the scale weighs it, the solenoid pushes it down the chute and the pipe into the jar, the grinder grinds the batch and the jar comes down for its lid. In the corner, the wheel seen from above shows how it turns one slot per pill.

<PillPath />

## How long a batch takes

Each row is a part of the machine, and the top one shows the stage. Solid bars are fixed firmware timers; hatched ones end when a sensor says so, so their length is an estimate. The controls change the same times you can set from the app.

<CycleTiming />

A few details the chart follows:

- The `DOSIF` settle time only starts counting once the wheel has stopped turning.
- After every pill but the last, the firmware waits 100 ms and tares the scale. The tare holds up the program for about a second, and the wheel starts after it.
- If the reading never settles, `PESAJE` moves on anyway when its longest wait is up. If the elevator does not arrive in time, the batch stops in `ERROR`.
