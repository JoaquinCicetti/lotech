---
outline: [2, 2]
---

<script setup>
import CycleExplorer from '@theme/components/cycle/CycleExplorer.vue'
import PillPath from '@theme/components/cycle/PillPath.vue'
import CycleTiming from '@theme/components/cycle/CycleTiming.vue'
</script>

# Explorador del ciclo

Tres maneras de ver cómo el firmware lleva un lote de principio a fin. Todo lo que muestran sale del código del controlador; lo que depende de la máquina, como cuánto tarda el elevador en llegar, está marcado como estimado. El resumen en texto está en [Cómo funciona la máquina](./how-it-works).

## Las etapas

Cada caja es una etapa del firmware, con el nombre que imprime por serie después de `STATE:`. Dosificar, pesar y traspasar se repiten una vez por pastilla. Abajo están los caminos que pueden cortar el lote en cualquier momento: la pausa, la emergencia y el reset.

Al elegir una etapa se ve qué partes están encendidas, qué la termina, qué puede fallar y qué mensajes envía.

<CycleExplorer />

## El recorrido de una pastilla

La máquina vista de costado, a escala con las medidas del modelo 3D, siguiendo un lote de tres pastillas: la rueda la suelta, la balanza la pesa, el solenoide la empuja por la rampa y el caño hasta el frasco, el molino muele el lote y el frasco baja a recibir su tapa. En la esquina, la rueda vista desde arriba muestra cómo gira una ranura por pastilla.

<PillPath />

## Cuánto tarda un lote

Cada fila es una parte de la máquina, y la de arriba muestra la etapa. Las barras llenas son temporizadores fijos del firmware; las rayadas terminan cuando un sensor avisa, así que su largo es una estimación. Los controles cambian los mismos tiempos que se ajustan desde la app.

<CycleTiming />

Algunos detalles que el gráfico respeta:

- El asentamiento de `DOSIF` empieza a contar recién cuando la rueda termina de girar.
- Después de cada pastilla, menos la última, el firmware espera 100 ms y tara la balanza. La tara frena el programa alrededor de un segundo, y la rueda arranca después.
- Si la lectura no se estabiliza, `PESAJE` sigue igual al llegar a su espera máxima. Si el elevador no llega a tiempo, el lote se detiene en `ERROR`.
