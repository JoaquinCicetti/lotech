# ADR-001: Arquitectura del sistema

**Estado:** aceptada.

## Contexto

La máquina tiene que llevar un lote de pastillas desde la carga hasta un frasco cerrado, pesar cada pastilla y permitir que un operador observe y controle el proceso. Los operadores no son programadores.

## Decisión

Dividir el sistema en dos:

- **Un controlador Arduino** se ocupa de todo lo que depende de los tiempos o de la seguridad: motores, solenoides, sensores y paradas de emergencia.
- **Una app de escritorio** se ocupa de todo lo que ve el operador: estado en vivo, controles, registros e informes.

Se comunican por serie a través de USB.

## Consecuencias

- El comportamiento de la máquina no depende de que la computadora responda a tiempo.
- Cada lado se puede desarrollar y probar sin el otro. El simulador en línea se basa en esto.
- Hay dos bases de código, y un protocolo entre ellas que hay que mantener sincronizado.
- El sistema depende de la conexión USB.
