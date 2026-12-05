# Solución de problemas

## La máquina se detuvo

```mermaid
flowchart LR
  look{"¿Qué dice<br/>la barra<br/>de arriba?"}
  look -->|"Sin comunicación con la máquina"| link["Puede seguir moviéndose.<br/>Para detenerla, usar el<br/>botón de la máquina.<br/>Revisar el cable USB<br/>y presionar Reconectar."]
  look -->|"Parada sin confirmar"| unconfirmed["Usar el botón<br/>de la máquina. Mantenerse lejos<br/>hasta que todo esté quieto,<br/>luego presionar PARAR TODO<br/>y volver a mirar la barra."]
  look -->|"Máquina detenida"| stopped{"¿Está presionado<br/>el botón de emergencia?"}
  stopped -->|sí| release["Resolver la causa<br/>y soltarlo"]
  stopped -->|no| reset
  release --> reset["Presionar Restablecer.<br/>El lote termina y nada se mueve."]
  look -->|"Una falla del elevador"| fault["Buscar algo<br/>trabado. Comprobar que el<br/>frasco esté bien apoyado."]
  fault --> reset
  look -->|"Lote en pausa"| paused["Presionar Reanudar para seguir,<br/>o Cancelar lote"]
  look -->|"Lote terminado"| done["Retirar el frasco"]
  done --> reset
```

## Problemas comunes

| Problema | Qué revisar |
| --- | --- |
| El Arduino no aparece en la lista de puertos | Probar otro cable USB, porque algunos solo llevan alimentación. Las placas clon pueden necesitar el driver CH340. La lista se actualiza sola. |
| Conectado, pero no llega nada | El firmware usa 115200 baudios. Cerrar cualquier otro programa que use el puerto, como un monitor serie. |
| **Iniciar lote** está deshabilitado | Leer la barra de arriba. Después de un lote terminado, una falla o una parada, presionar primero **Restablecer**. |
| **Restablecer** está deshabilitado después de una parada | El botón de emergencia de la máquina sigue presionado: soltarlo. O la barra dice *Parada sin confirmar*: cuando todo esté quieto, presionar **PARAR TODO** otra vez. |
| *Sin comunicación con la máquina* | La máquina puede seguir moviéndose. Si hace falta detenerla, usar el botón de la máquina, después revisar el cable USB y presionar **Reconectar**. Reconectar puede reiniciar el Arduino, y con eso se pierde el lote. |
| *El elevador no llegó arriba* o *abajo* | El elevador no llegó a su posición final a tiempo. Buscar algo que lo bloquee, y después revisar la velocidad, el tiempo límite y las posiciones del sensor en **Configuración**, en **Elevador**. |
| El molinillo no arranca, o se apaga solo | El elevador tiene que estar arriba, y quedarse ahí. El molinillo también se apaga al llegar a su tiempo máximo de funcionamiento, 30 s por defecto. |
| *No se pudo pesar una pastilla* | El peso no se estabilizó a tiempo. El lote sigue. Con el firmware actual esto [probablemente aparece en cada pastilla](../reference/firmware#problemas-conocidos). |
| *El controlador se reinició durante un lote* | El Arduino se quedó sin alimentación o se reinició, y el lote se perdió. Revisar su fuente y el cable USB. |
| Los pesos son incorrectos | Calibrar la balanza, ver [Pesos](#pesos). |
| Un motor no gira | Revisar la fuente de 12 V, el cableado del driver y el límite de corriente del driver. |
| *La máquina no arrancó* después de una pausa o una emergencia | Un firmware anterior no borraba la pausa al restablecer. Reiniciar el Arduino y [cargar el firmware actual](../reference/firmware). |
| La rueda gira de más o de menos | En **Configuración**, en **Rueda dosificadora**, ajustar **Compartimentos de la rueda**. Una placa configurada con un firmware anterior puede haber perdido ese valor. |
| El simulador no muestra la vista 3D | WebGL está desactivado o no está disponible en el navegador. Los controles igual funcionan. |

## Pesos

El peso en la pantalla y en el informe CSV es la lectura de la balanza, en gramos, tal como la envía el controlador. La app no la modifica. Para cada pastilla, el informe guarda el promedio de las lecturas tomadas mientras se pesaba, sin el décimo más alto ni el más bajo cuando hay más de 10.

Dos ajustes de **Configuración**, en **Balanza**, actúan sobre la lectura dentro del controlador:

- **Factor de calibración** convierte la señal de la celda de carga en gramos.
- **Cambio mínimo** ignora los cambios menores a este valor, 0,05 g por defecto. Conviene bajarlo para pastillas livianas.

Un compartimento vacío aparece como unos 0 g, y dos pastillas juntas como aproximadamente el doble del peso, así que el informe muestra los dos casos.

Para calibrar la balanza:

1. Asegurarse de que el controlador use el factor de la pantalla. En **Configuración**, en **Balanza**, cambiarlo a otro valor y volver al original, lo que lo envía.
2. Con la balanza vacía, pasar a **Manual** y presionar **Poner en cero**.
3. Poner algo de peso conocido.
4. Leer el peso en la pantalla, o la última línea `WEIGHT:` en **Registro**.
5. Fijar el factor de calibración en *factor actual × peso leído ÷ peso real*.
6. Comprobar que ahora el peso sea correcto.

Por ejemplo, si el factor es 2280 y 20 g se leen como 19 g, el nuevo factor es 2280 × 19 ÷ 20 = 2166.

El controlador no tiene un comando para leer la calibración ni las distancias del sensor. Otra computadora puede mostrar valores distintos. El factor de calibración se envía junto con el cambio mínimo, y las dos distancias del sensor se envían juntas, así que cambiar uno también sobrescribe su par.

¿Sigue sin resolverse? [Abrir un issue](https://github.com/JoaquinCicetti/lotech/issues) con la versión de la app y las últimas líneas de **Registro** (arriba a la derecha).
