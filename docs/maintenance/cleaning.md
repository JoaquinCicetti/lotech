# Limpieza y cuidado

::: warning Recomendaciones por confirmar con Lotec
El código no dice nada sobre la limpieza. Esta página reúne buenas prácticas generales para un mecanismo de este tipo: una rueda dosificadora, una balanza, un molinillo y un elevador. Confirmar los productos de limpieza, la frecuencia y cómo desarmar cada parte con [Lotec](https://www.instagram.com/lotec.t4/), que diseñó y construyó la máquina.
:::

::: danger Primero, desconectar
Antes de limpiar, seguir los [pasos de bloqueo](../guide/safety#lockout): detener la máquina, esperar a que la cuchilla del molinillo esté quieta, desenchufar la red y la fuente de 12 V, y guardar el enchufe consigo.
:::

## Entre lotes

- Retirar el frasco y verificar que no queden pastillas ni fragmentos en la zona de traspaso ni en la balanza.
- Quitar el polvo del plato de la balanza con un pincel seco. No presionar el plato: la celda de carga se puede dañar con la fuerza, y cualquier cosa apoyada cambia el cero.
- Revisar el [reporte CSV](../reference/csv-format) en busca de pesos cercanos a 0 g o del doble del normal. Pueden indicar un compartimento trabado o sucio.

## Al cambiar de producto

Los productos distintos no deben mezclarse. Antes de un lote de otro producto:

1. Vaciar la rueda dosificadora y su tolva.
2. Limpiar la rueda y sus compartimentos.
3. Limpiar el plato de la balanza y el recorrido del traspaso.
4. Limpiar el molinillo y su cámara, donde se junta el polvo.
5. Dejar secar todo por completo antes de volver a armar.

Cómo desarmar la rueda y el molinillo, y qué productos son seguros para sus materiales, está por confirmar con Lotec.

## Periódicamente

| Parte | Qué hacer |
| --- | --- |
| Sensor de distancia | Mantener su ventana limpia y seca. El polvo puede confundirlo, y la seguridad del elevador depende de él. Verificar en **Registro** que la distancia sea correcta con el elevador arriba y abajo. |
| Elevador | Quitar el polvo de sus guías. Verificar en **Manual** que se mueve suave, sin ruidos ni tirones. |
| Rueda dosificadora | Verificar que gira libremente y que ningún compartimento está gastado o tapado. |
| Solenoides | Verificar que los dos empujadores hacen todo su recorrido y vuelven. |
| Molinillo | Revisar el desgaste de la cuchilla y que la fijación no tenga juego. La frecuencia de reemplazo está por confirmar con Lotec. |
| Cables y conectores | Buscar conectores flojos, aislación gastada y polvo cerca de la electrónica, sobre todo en el cableado del botón de emergencia. |

La frecuencia está por confirmar con Lotec y depende de cuánto se use la máquina.

## Qué evitar

- Líquidos sobre o cerca de la electrónica, los motores, los drivers, el amplificador de la celda de carga y la fuente.
- Aire comprimido dirigido a la electrónica, que puede meter polvo en los conectores.
- Apoyarse sobre la balanza o el elevador.
- Limpiar con la máquina energizada, aunque sea en **Manual**.

## Después de limpiar

1. Volver a conectar la energía con la balanza vacía. El controlador pone la balanza en cero al arrancar.
2. En **Manual**, verificar que el elevador se detiene solo en ambos extremos y que las distancias son correctas.
3. Presionar **1 pastilla** y verificar que la rueda gira un compartimento.
4. Verificar la balanza con un peso conocido. Si no coincide, ver [Calibración](./calibration).
5. Hacer un lote con el molinillo desenchufado antes de volver a producción.
