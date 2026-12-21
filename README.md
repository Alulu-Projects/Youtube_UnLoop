# 🇺🇸 Unloop
An extension to break out of the loop that YouTube keeps you trapped in.
Unloop does not access your history, subscriptions, or watch time. Here, you choose what you want to watch—not an algorithm.

Full extension files for Brave/Chromium. The current version checks for embeddability via the YouTube Data API v3 before displaying videos.

## ⬇️ DOWNLOAD

1. Access this repository.
2. Click the green **Code** button.
3. Select **Download ZIP**.
4. Unzip the downloaded file.

## ⚙️ Installation
1. Download the files from this repository into a folder.
2. In Brave, open `brave://extensions` and enable developer mode.
3. Select **Load unpacked** and choose that folder.

## Setting up video verification
1. Enable the YouTube Data API v3 in your Google Cloud project and create an API key for public data.
2. Open **Settings** in Unloop, paste your key into the **YouTube Data API v3 API Key** field, and save your settings.
3. The key is stored in the extension's local storage and is not included in the repository files.

Without a valid key, Unloop will not display results, as it cannot confirm whether the videos allow embedded playback. The extension queries Google for candidate video IDs, while search queries are handled by Invidious.

Unloop opens its interface in a full browser tab and loads initial recommendations from ten random categories.
When you select a video, it opens directly on YouTube.
<br>
<br>
<br>


# 🇪🇸 Unloop
Extensión para salir del loop en el que te tiene atrapado Youtube.
Unloop no consulta tu historial, suscripciones ni tiempo de reproducción. Aquí tú eliges lo que quieres ver, no un algoritmo.

Archivos completos de la extensión para Brave/Chromium. La versión actual
comprueba la disponibilidad de inserción mediante YouTube Data API v3 antes
de mostrar vídeos.

## ⬇️ DESCARGA

1. Ve al encabezado de este repositorio.
2. Pulsa el botón verde **Code**.
3. Selecciona **Download ZIP**.
4. Descomprime el archivo descargado.

## ⚙️ Instalación
1. Descarga los archivos de este repositorio en una carpeta.
2. En Brave, abre `brave://extensions` y activa el modo de desarrollador.
3. Selecciona **Cargar descomprimida** y elige esa carpeta.

## Configurar la comprobación de vídeos
1. Habilita YouTube Data API v3 en tu proyecto de Google Cloud y crea una clave
   de API para datos públicos.
2. Abre **Ajustes** en Unloop, pega la clave en **Clave de API de YouTube Data
   API v3** y guarda los ajustes.
3. La clave se conserva en el almacenamiento local de la extensión y no forma
   parte de los archivos del repositorio.

Sin una clave válida, Unloop no muestra resultados, porque no puede confirmar
que permiten reproducción incrustada. La extensión consulta a Google los IDs
de los vídeos candidatos; Invidious recibe las consultas de búsqueda.

Unloop abre la interfaz en una pestaña completa y carga recomendaciones
iniciales de diez categorías aleatorias.
Al seleccionar un vídeo, se abre directamente en YouTube.
