# Multi Modules Lite

**Última actualización:** 27 de diciembre de 2026

Framework modular para **Tampermonkey** que reúne varias mejoras para sitios web en un único UserScript. Cada función es un módulo independiente que se activa desde un panel flotante. Funciona en los sitios que agregues, y cada uno guarda sus propios módulos.

## 📥 Instalación

1. Instala la extensión **Tampermonkey** en tu navegador.
2. Instala el script:
   **➡️ [Instalar Script](https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Multi%20Modules%20Lite.user.js)**
3. Si el script no se ejecuta en Chrome o Edge, abre los detalles de Tampermonkey en la página de extensiones y activa **Permitir secuencias de comandos de usuario**.

## 🖥️ Uso

1. En el menú de Tampermonkey elige **🌐 Agregar Sitios**.
2. Escribe una dirección o pulsa **＋ Sitio actual**.
3. Haz clic en el botón **⚙** y activa los módulos para ese sitio.

El botón se puede arrastrar y recuerda su posición. **👁 Mostrar/Ocultar GUI** lo esconde desde el menú de Tampermonkey; los módulos siguen funcionando.

## ✨ Características

- Módulos distintos en cada sitio.
- Contador de módulos activos.
- Exportar e importar la configuración en JSON.
- Compatible con pantalla completa y navegación dinámica (SPA).

## 🧩 Módulos

### General

| Módulo | Qué hace |
|---|---|
| 🖼 **Desbloquear web** | Permite copiar, seleccionar texto, usar el menú contextual y traducir con Chrome. |
| 🖼 **Image Tooltip Pro** | Muestra una vista previa de la imagen y copia su URL tras una cuenta de 10 segundos. |
| 🔍 **Image Hover Zoom** | Amplía imágenes al pasar el mouse. Ver los modos más abajo. |
| 🔗 **Seleccionar texto dentro de links** | Permite marcar texto sin abrir el enlace. |
| 🧩 **Desbloquear iframes** | Vuelve a permitir clics en contenido incrustado que los tiene desactivados. |
| 👁 **Mostrar contraseñas** | Las muestra siempre o solo al pasar el mouse. El panel es movible y aparece en páginas con campos de contraseña. |
| 🖼 **Forzar carga de imágenes** | Carga las imágenes diferidas sin esperar al scroll, en modo seguro. |

### YouTube

Estos módulos solo aparecen en `youtube.com`.

| Módulo | Qué hace |
|---|---|
| ⏩ **Botón de velocidad** | Lista de velocidades de 0.5× a 3×. |
| 🔊 **Volumen avanzado** | Volumen de hasta 300 % con control vertical. |
| 🎧 **Sincronizar audio** | Atrasa el audio cuando va adelantado al video. Se recuerda por video. |
| 💬 **Ocultar comentarios** | Botón para mostrar u ocultar los comentarios. |

> **Volumen avanzado** depende de `Modules/ytAudioSync.js`, porque comparten la cadena de audio.

## 🔍 Modos de Image Hover Zoom

Se cambian con el botón **🧩** (abajo a la izquierda).

- **Panel flotante** (por defecto): solo muestra la imagen ampliada, sin herramientas.
- **Sobre la imagen:** muestra un botón de pantalla completa. Allí puedes rotar, voltear, hacer zoom, fijar y restablecer.

Para desactivar ambos, vuelve a elegir el modo activo.

## 🌐 Patrones de sitios

| Patrón | Resultado |
|---|---|
| `ejemplo.com` | El dominio y sus subdominios |
| `ejemplo.com/foro` | Solo direcciones que empiecen así |
| `ejemplo.*` | El dominio con cualquier terminación |

Si varios patrones coinciden, se usa el más largo.

## ⚙ Panel de control

| Botón | Función |
|---|---|
| **Activar todo** | Enciende los módulos en este sitio. |
| **Desactivar** | Apaga los módulos en este sitio. |
| **↺ Restaurar** | Borra la configuración de este sitio. |

**⬇ Exportar** e **⬆ Importar** están en **🌐 Agregar Sitios**. Importar suma sitios; en los repetidos, manda el archivo.

## 🔗 Script relacionado

**[Seleccionar y Ocultar](https://github.com/wernser412/Seleccionar-y-ocultar):** oculta elementos de una página con un clic.

## 🛠 Estructura

```
Multi Modules Lite.user.js   Núcleo y panel
Modules/                     Un archivo .js por módulo, cargado con @require
```

Para agregar un módulo, crea su archivo en `Modules/`, regístralo en `window.__MML_QUEUE` y añade su línea `@require` en el script principal.

## 📄 Licencia

Este proyecto se distribuye bajo la licencia **MIT**.
