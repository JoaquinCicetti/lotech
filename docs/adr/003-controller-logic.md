# ADR-003: Lógica del controlador

**Estado:** aceptada.

## Contexto

El controlador tiene que seguir el proceso físico paso a paso. La lógica debe ser predecible y fácil de seguir tanto en el firmware como en la app.

## Decisión

Usar una máquina de estados finitos con un estado por etapa física, numerados de 0 a 8, escrita como una sentencia `switch`. Cada estado tiene acciones al entrar y una condición para salir: un sensor, un temporizador o ambos. Todos los tiempos se pueden cambiar desde la app.

[Cómo funciona la máquina](../guide/how-it-works) describe las etapas. La implementación agrega un estado `ERROR` para cuando el elevador no llega.

## Alternativas

- **Estados genéricos** como `IDLE` y `RUNNING`: más abstractos, pero más lejos de lo que hace la máquina.
- **Una secuencia simple sin estados**: rápida de escribir, difícil de depurar y de ampliar.

## Consecuencias

- Lo que hace el código coincide con lo que se ve hacer a la máquina.
- Es fácil de simular.
- Hay más estados, y los tiempos necesitan ajuste.
