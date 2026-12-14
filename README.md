# Unloop — extensión actualizada

Archivos completos de la extensión para Brave/Chromium. La versión actual
comprueba la disponibilidad de inserción mediante YouTube Data API v3 antes
de mostrar vídeos.

## Instalación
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