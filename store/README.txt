# Google Play — qué archivo va en cada campo

## ERROR "recórtala / relación de aspecto"
Suele pasar si subes el archivo en el campo EQUIVOCADO o con tamaño incorrecto.

---

### Icono de la aplicación
- Campo: Ficha de la tienda → Icono de la aplicación
- Archivo: play-store-icon-512.png
- Tamaño EXACTO: 512 x 512 px
- NO uses: app_icon.png (1024px), cover.png, ni el gráfico de funciones

### Gráfico de funciones (Feature graphic)
- Campo: Ficha de la tienda → Gráfico de funciones
- Archivo: play-store-feature-1024x500.jpg  (recomendado)
  o play-store-feature-1024x500.png
- Tamaño EXACTO: 1024 x 500 px (relación 2,048 : 1)
- NO uses: icono 512x512, cover.png, capturas del móvil

### Capturas de pantalla (teléfono)
- Campo: Ficha de la tienda → Capturas de pantalla
- Hazlas en el móvil o emulador (pantallazo)
- Proporción habitual: vertical 9:16 (ej. 1080 x 1920)
- Mínimo 2 capturas
- NO uses: gráfico de funciones ni el icono

---

Regenerar archivos store:
  powershell -ExecutionPolicy Bypass -File scripts\generate-play-assets.ps1
