<img src="docs/public/logo.svg" alt="Logo de Lotec" width="260">

# Lotech

Una máquina que dosifica pastillas de a una, pesa cada una, muele el lote y tapa el frasco. Este repositorio incluye el firmware para Arduino, la aplicación de escritorio que la controla y un simulador que funciona en el navegador.

**[Abrir el simulador](https://joaquincicetti.github.io/lotech/simulator/)** · [Documentación (en inglés)](https://joaquincicetti.github.io/lotech/) · [Descargar para Windows](https://github.com/JoaquinCicetti/lotech/releases) · [In English](README.md)

## Quiénes hicieron la máquina

Todo el hardware fue diseñado y construido por **Lotec** ([@lotec.t4](https://www.instagram.com/lotec.t4/)), con mucho cuidado y profesionalismo. La aplicación y el sitio de este repositorio están para mostrar lo que hicieron.

Por favor, respete su propiedad intelectual. El diseño de la máquina, su modelo 3D, el diagrama de flujo y el logo pertenecen a Lotec: consúlteles antes de copiar, construir o vender algo basado en ellos.

## Usar la máquina

1. Descargue el instalador más reciente desde [Releases](https://github.com/JoaquinCicetti/lotech/releases) y ejecútelo.
2. Conecte el Arduino Mega 2560 por USB.
3. Abra Lotech, elija el puerto y presione **Conectar**. No lo haga durante un lote: puede reiniciar el Arduino.
4. Cargue las pastillas y coloque un frasco vacío.
5. Pase a modo **Auto**, presione **Iniciar lote**, ingrese el número de lote y la cantidad de pastillas, y confirme que revisó la máquina. Al iniciar, la máquina se mueve de inmediato.
6. Al terminar, guarde el reporte (los pesos están [ajustados](https://joaquincicetti.github.io/lotech/guide/troubleshooting#weights), no son la medición directa), retire el frasco y presione **Restablecer**.

**PARAR TODO** detiene la máquina desde la pantalla, pero depende de la computadora y del cable. En una emergencia use el botón de la máquina.

## Probar el simulador

El simulador es la misma aplicación conectada a un controlador simulado. Presione **Probar un lote** y después pruebe trabar el elevador o presionar el botón de emergencia.

Para ejecutarlo desde el código necesita Node.js 22 y pnpm 10:

```bash
cd app
pnpm install
pnpm dev:web   # simulador en el navegador
pnpm dev       # aplicación de escritorio, para la máquina real
```

## Seguridad

Lotech es un prototipo, no un dispositivo médico ni farmacéutico certificado. Tiene partes móviles y un molinillo conectado a la red eléctrica. Quien construya una es responsable de que sea segura.

El software se publica bajo la [licencia MIT](LICENSE). Esa licencia no cubre [la obra de Lotec](#quiénes-hicieron-la-máquina).
