# Cómo funciona la máquina

::: tip Verlo en movimiento
El [explorador del ciclo](./cycle-explorer) muestra cada etapa en un diagrama interactivo, el recorrido de una pastilla a escala y cuánto tarda un lote.
:::

Un lote pasa por nueve etapas. Dosificar, pesar y transferir se repiten una vez por cada pastilla.

```mermaid
stateDiagram-v2
  [*] --> INICIO
  INICIO --> ASCENSOR: inicio
  ASCENSOR --> DOSIF: frasco arriba
  state "Una vez por pastilla" as pill {
    DOSIF --> PESAJE: pastilla asentada
    PESAJE --> TRASPASO: pesada
    TRASPASO --> DOSIF: faltan pastillas
  }
  TRASPASO --> MOLIENDA: lote completo
  MOLIENDA --> DESCARGA: molido
  DESCARGA --> CIERRE: frasco abajo
  CIERRE --> RETIRO: tapado
  RETIRO --> INICIO: restablecer
```

| Etapa | Qué pasa | Termina cuando |
| --- | --- | --- |
| `INICIO` | Espera a la app | Se presiona iniciar |
| `ASCENSOR` | El elevador sube el frasco | El sensor lo ve arriba |
| `DOSIF` | La rueda gira un compartimento y deja caer una pastilla en la balanza | Termina el giro y pasan 1,5 s |
| `PESAJE` | La celda de carga pesa la pastilla | El peso se estabiliza, o pasan 2 s |
| `TRASPASO` | Un solenoide empuja la pastilla fuera de la balanza | Pasan 1,2 s |
| `MOLIENDA` | El molinillo funciona | Pasan 5 s |
| `DESCARGA` | El elevador baja el frasco | El sensor lo ve abajo |
| `CIERRE` | Un solenoide coloca la tapa a presión | Pasan 2,5 s |
| `RETIRO` | Espera a que alguien retire el frasco | Se presiona restablecer |

Estos tiempos son los valores por defecto, y todos se pueden cambiar desde la app.

## Cuando algo sale mal

```mermaid
flowchart LR
  batch["Lote en marcha"]
  paused["En pausa"]
  error["ERROR"]
  emergency["Emergencia"]
  start["INICIO"]

  batch -->|"pausar, o pasar a Manual"| paused
  paused -->|reanudar| batch
  batch -->|"elevador tarde o fuera de lugar"| error
  batch -->|"botón de emergencia"| emergency
  paused -->|cancelar| start
  batch -->|"cancelar o PARAR TODO"| start
  error -->|restablecer| start
  emergency -->|"soltar el botón, luego restablecer"| start
```

- **El elevador no llega a tiempo** (4 s por defecto), o no está arriba cuando se transfiere o se muele una pastilla. El controlador detiene todo, pasa a `ERROR` y espera un restablecimiento.
- **El peso nunca se estabiliza.** El controlador envía una advertencia y sigue.
- **Se presiona el botón de emergencia**, también durante una pausa. Todo se detiene, y nada se puede mover desde la app ni por comando. Soltar el botón no reinicia nada: el controlador queda bloqueado hasta recibir un restablecimiento, y lo rechaza mientras el botón está presionado.
- **El lote se pausa, o alguien pasa a Manual.** Todo se detiene. Al reanudar se repite la etapa actual desde el principio, salvo que una dosis ya empezada solo se termina, para que no caiga una segunda pastilla. Si se movió el elevador en el medio, volver a ponerlo en su lugar antes de reanudar. Si se giró la rueda, cancelar el lote.

Un restablecimiento nunca mueve la máquina, y siempre termina el lote.

## Controles de seguridad

- El molinillo solo arranca con el elevador arriba, y se detiene si el sensor lo ve salir.
- El elevador no se puede bajar mientras el molinillo funciona.
- El elevador se detiene en los dos extremos de su recorrido.
- Los solenoides y el molinillo tienen un tiempo máximo de funcionamiento, así que se apagan aunque se pierda un comando.

En modo manual estos controles se pueden desactivar para mantenimiento, incluidos los tiempos máximos de funcionamiento. El botón de emergencia sigue funcionando. El modo Auto siempre los vuelve a activar.

### Lo que no cubren

- Confían en el sensor de distancia. Si deja de responder, el controlador conserva su última posición, que puede ser "arriba". Antes de cada sesión, comprobar que la posición en la pantalla sea la correcta.
- La rueda dosificadora no tiene tiempo máximo de funcionamiento. Si la conexión falla mientras se mantiene presionado **Girar**, sigue girando hasta que se presiona el botón de emergencia. Con las protecciones desactivadas, lo mismo vale para todas las partes.
- Nada verifica que haya caído una pastilla. Un compartimento vacío se cuenta como pastilla, aunque el informe muestra su peso como unos 0 g.
- En el firmware, el botón de emergencia es una señal que lee unas 20 veces por segundo. Mientras se pone en cero la balanza, cosa que pasa después de casi cada pastilla, o mientras se guarda la configuración, una parada puede demorarse hasta alrededor de un segundo. Si su cable se corta o el firmware se cuelga, no hace nada. Por eso el botón también tiene que cortar la alimentación, ver [Parada de emergencia](../reference/hardware#parada-de-emergencia).

::: warning
Lotech es un prototipo, no un dispositivo médico ni farmacéutico certificado. Estos controles son software. No reemplazan resguardos, fusibles ni una parada de emergencia que corte la alimentación.
:::
