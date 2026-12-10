<script setup>
import { withBase } from 'vitepress'
</script>

# Uso del simulador

El <a :href="withBase('/simulator/')" target="_self">simulador</a> es la misma app que controla la máquina. La única diferencia es a qué está conectada: un modelo del controlador que corre en el navegador y responde a los mismos [comandos serie](../reference/serial-protocol).

## Qué probar

**Correr un lote.** Presionar **Probar un lote** para procesar tres pastillas. La barra de abajo muestra la etapa actual. Al final se puede descargar el mismo informe CSV que guarda la app de escritorio.

**Ir más rápido.** Usar **2x** o **4x** en el panel **Simulador**.

**Abrirla.** En **Cubierta**, elegir **Con**, **Clara** (transparente) o **Sin**. Se puede cambiar en cualquier momento, también con un lote en marcha. La pantalla de la cubierta muestra la etapa actual y la cuenta de pastillas, y el anillo de arriba tiene el color del aviso de estado de la app.

**Usar los botones de la cubierta.** El azul inicia un lote, lo pausa y lo reanuda. El rojo es el botón de emergencia de la máquina: un clic lo presiona y otro lo suelta. Después, elegir **Restablecer** en la app. Los dos funcionan con **Con** y con **Clara**.

La cubierta está dibujada a partir de una foto de la máquina real de Lotec, la QC | 20. Sus medidas son aproximadas, y la app de escritorio no la muestra.

**Romper algo.** En **Provocar un problema**:

| Botón | Qué pasa |
| --- | --- |
| **Botón de emergencia** | Todo se detiene. Soltar el botón no alcanza para continuar: también hay que presionar **Restablecer**. |
| **Trabar el elevador** | Si el elevador no llega a su posición final a tiempo, el lote se detiene con una alarma. |
| **Desconectar la balanza** | El pesaje se agota por tiempo, y el lote sigue sin pesos confiables y genera una alarma. |

**Manejarla a mano.** Pasar a **Manual** y mantener presionado **Subir** para subir el elevador. El **Molinillo** solo arranca con el elevador arriba. Con el elevador abajo, mantener presionado **Tapa** para colocar una tapa en el frasco.

**Cambiar las luces.** Abrir **Configuración** y luego **Luces** para colorear los 30 LED dentro de la base. Con la cubierta puesta, su luz sale por las aberturas.

**Escribir comandos.** Abrir **Registro**, arriba a la derecha, y enviar `STATUS` o `GET:DELAYS`.

**Mirar alrededor.** Elegir la vista **Libre**, el primer botón de la barra de cámara, y arrastrar para rotar y usar la rueda del mouse para acercar.

## Qué se simula

Las etapas, los tiempos, los controles de seguridad, la configuración y los mensajes principales siguen al firmware. La física es simple: el elevador se mueve a la velocidad configurada, y cada pastilla pesa alrededor de un gramo con algo de variación.

No modela pastillas trabadas, motores que pierden pasos ni ruido eléctrico. Todo peso se estabiliza en 0,6 s, y el sensor del elevador nunca falla. Sirve para aprender a usar la máquina, no para elegir la configuración de una real.

La configuración se guarda en el navegador. Para volver a los valores por defecto del controlador, enviar `RESET:SETTINGS` en **Registro** y volver a conectar. La app sigue mostrando las distancias del sensor, la configuración de la balanza y las luces anteriores. Para restablecer eso también, borrar los datos de este sitio en el navegador.
