<script setup>
import { withBase } from 'vitepress'
</script>

# Primeros pasos

::: tip Primera vez con la app
El [recorrido por la app](./app-tour) explica cada botón con capturas numeradas, y [Uso diario](./daily-operation) es el procedimiento de un día normal.
:::

## En el navegador

Abrir el <a :href="withBase('/simulator/')" target="_self">simulador</a> y presionar **Probar un lote**. No hay nada que instalar. En [Uso del simulador](./simulator) se explica qué más se puede hacer ahí.

## Con la máquina

Se necesita Windows 10 o posterior, un puerto USB libre y el Arduino Mega 2560 de la máquina con el [firmware](../reference/firmware) cargado.

1. Descargar el último `Lotech-…-setup-x64.exe` desde [Releases](https://github.com/JoaquinCicetti/lotech/releases) y ejecutarlo.
2. Conectar el Arduino por USB.
3. Abrir Lotech, elegir el puerto del Arduino y presionar **Conectar**.

Al conectarse, la app le pide al controlador su modo y su etapa, y los muestra.

::: warning No conectar durante un lote
Abrir el puerto puede reiniciar el Arduino, y con eso se pierde el lote. En macOS y Linux normalmente lo reinicia. En Windows la app intenta evitarlo.
:::

### Correr un lote

1. Cargar pastillas en la rueda dosificadora y poner un frasco vacío en el elevador.
2. Pasar a **Auto** y presionar **Iniciar lote**.
3. Ingresar el número de lote y la cantidad de pastillas, y confirmar que se revisó la máquina. Empieza a moverse apenas se presiona **Iniciar lote** otra vez.
4. Al terminar, la app pregunta dónde guardar un informe CSV con el peso de cada pastilla. Son las lecturas de la balanza, ver [Pesos](./troubleshooting#pesos).
5. Retirar el frasco y presionar **Restablecer** antes del próximo lote.

Un lote puede tener hasta 64 pastillas. El lote actual se puede exportar en cualquier momento, y el último después de que termina.

### Interrumpir un lote

- **Pausar** detiene todo. **Reanudar** mueve la máquina de inmediato y repite la etapa actual.
- **Cancelar lote** termina el lote y ofrece guardar lo que se registró.
- Pasar a **Manual** pausa el lote. Al volver a **Auto**, se elige si descartarlo o volver a él, todavía en pausa.

### Leer la pantalla

- **La barra de arriba** siempre dice qué está haciendo la máquina y qué hacer después. Rojo significa peligro o una parada, ámbar que algo no es normal, y azul que es el turno del operador.
- **Alarmas**: la más reciente queda debajo de esa barra hasta presionar **Reconocer**, salvo mientras la barra misma está en rojo. **Alarmas** guarda el historial.
- **Las lecturas de la derecha** se reemplazan por guiones cuando se pierde la conexión, para que nunca se muestren valores viejos como actuales.
- **Configuración** queda bloqueada mientras corre un lote.

### Detener la máquina

**PARAR TODO** está siempre abajo a la derecha, incluso con un diálogo abierto. Depende de la computadora y del cable USB, así que no es una parada de emergencia. En una emergencia, usar el botón de la máquina.

Después de una parada, presionar **Restablecer**. Esto no mueve la máquina, y el lote detenido no se puede continuar.

### Mover partes a mano

En **Manual**, los botones marcados con ● mueven una parte solo mientras se mantienen presionados, siempre que el cable esté conectado. El molinillo sigue encendido hasta que se lo apaga, llega a su tiempo máximo de funcionamiento (30 s por defecto) o el elevador deja de estar arriba. Desactivar las protecciones pide confirmación y muestra un aviso hasta que se vuelven a activar.

## Desde el código fuente

Se necesita Node.js 22 y pnpm 10.

```bash
git clone https://github.com/JoaquinCicetti/lotech.git
cd lotech/app
pnpm install
pnpm dev:web   # simulador en el navegador
pnpm dev       # app de escritorio, para el hardware real
```

| Comando | Qué hace |
| --- | --- |
| `pnpm test` | Prueba el controlador simulado, y lo que la app muestra y permite |
| `pnpm typecheck` | Verifica los tipos |
| `pnpm lint` | Corre ESLint |
| `pnpm build:web` | Genera el simulador en `dist-web/` |
| `pnpm build:win`, `build:mac`, `build:linux` | Genera un instalador de escritorio. El de Windows necesita Visual Studio 2022 y Python 3.11, porque compila el módulo del puerto serie. |
