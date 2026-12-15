# ÓRBITA — sistema de contenido

App estática para ordenar perfiles, referencias, audios, mercado, ideas, guiones, calendario y métricas, y recibir sugerencias armadas con esos mismos datos.

Sin build, sin framework, sin backend. Todo se guarda en `localStorage` del navegador.

## Ver la app

Doble clic en `index.html` o servidor local:

```powershell
cd C:\Users\zapat\Desktop\ORBITA
python -m http.server 8140
```

Abrir `http://localhost:8140`.

## Estructura

```
index.html          shell de la app
css/styles.css      diseño monocromo, Inter, responsive
js/seed.js          datos de ejemplo (se cargan una sola vez)
js/app.js           lógica, motor de sugerencias, generador de guiones
assets/             logo rojo (marca) + favicon, icono 512 y apple-touch-icon
vercel.json         configuración estática para Vercel
README.md
```

## Perfiles incluidos

- **TALLER.ZZ** (`@taller.zz`)
- **Tomás Zapata** (`@ttoto.zapata`)
- **VASTO.arqs** (`@vasto.arqs`)
- **Lumato** (`@lumatoarquitectura`)

El selector del encabezado cambia el perfil activo. Todo lo que se carga o muestra pertenece al perfil activo. En **Perfiles** se crean, editan, eliminan y cambian de perfil.

## Módulos

| Módulo | Qué hace |
|---|---|
| **Panel** | Resumen del perfil activo, sugerencias y ritmo semanal. |
| **Perfiles** | Cliente/marca, a quién le habla, tono, oferta, objetivo, CTA principal y presentación. |
| **Referencias** | Cuenta, plataforma, gancho, qué te llevás y etiquetas. Botón *Usar como idea*. |
| **Audios** | Nombre, artista, uso, clima y notas. Botón *Usar con una idea*: asigna el audio o crea la idea. |
| **Mercado** | Cuentas observadas, qué les funciona y hueco. Botón *Convertir hueco en idea*. |
| **Ideas** | Título, gancho, tesis, prueba, formato, CTA, estado y audio. *Escribir guion*, editar, duplicar, eliminar. |
| **Guiones** | Paquete completo: pantalla, guion, caption, comentario fijado y plan de grabación. Copiar por bloque o todo. Editar y regenerar. |
| **Calendario** | Semana de lunes a domingo. *Armar semana* llena los huecos con la idea madre. Sumar, editar y quitar piezas. |
| **Métricas** | Alcance, interacciones, compartidos y consultas. Calcula tasa y muestra lectura. |
| **Ajustes** | Exportar/importar JSON, restaurar datos de ejemplo, borrar todo y reglas de la casa. |

## Motor de sugerencias

Es local y determinista: cruza los datos del perfil activo y devuelve acciones.

- Ideas sin guion → *Escribir guion*.
- Referencias sin idea → *Guardar como idea* con el gancho y qué robar.
- Huecos de mercado sin idea → *Convertir en idea*.
- Métricas → mejor formato por tasa, CTA con más consultas, pieza con más consultas para replicar.
- Audio disponible e idea sin audio → *Asignar audio*.
- Semana vacía → *Armar semana*.
- Guion sin fecha → aviso con acceso al calendario.
- Faltantes de base → referencias, ideas, audios o métricas.

## Generador de guiones

Al crear un guion desde una idea se arma un borrador con:

1. **Primera línea en pantalla**.
2. **Guion** según formato (Reel con pausas `//` y `///`, carrusel por placas, secuencia por frames, stories o pieza larga).
3. **Caption (bio del reel)** distinto del guion: abre con diagnóstico, tres señales, aplicación en tres pasos y CTA. No repite el gancho.
4. **Comentario fijado** con el CTA de la pieza.
5. **Plan de grabación**: set, tomas, audio asignado, regla del caption y qué no hacer.

CTAs disponibles: `ESPACIO`, `SISTEMA`, `BUCLE`. El caption no pide guardado ni reposteo.

**Secuencia** es para TikTok: no lleva keyword. Cierra pidiendo compartido, el comentario fijado abre una pregunta y el guion puede usar un gancho de varias líneas (una por frame).

## Respaldo

- **Exportar copia (.json)** descarga todo el estado.
- **Importar copia** reemplaza el estado actual (pide confirmación).
- **Restaurar datos de ejemplo** vuelve al contenido de `js/seed.js`.
- **Borrar todo** deja la app vacía.

Los datos de ejemplo de métricas son ilustrativos: reemplazalos por los reales. Al borrar un perfil se eliminan también sus referencias, audios, mercado, ideas, guiones, calendario y métricas.

## Reglas de contenido

- **Bio = caption del reel** (el texto debajo del video), no la presentación del perfil.
- El caption no repite el guion: aporta diagnóstico y aplicación.
- Una idea madre por semana traducida a reel, carrusel, secuencia, stories, pieza larga y DM.
- Voseo, frases cortas, sin adorno.
- CTAs vigentes: `ESPACIO`, `SISTEMA`, `BUCLE`.

## En pantallas angostas

Debajo de 920 px la navegación pasa a una fila propia con scroll horizontal: la sección activa queda centrada, Ajustes sigue siempre visible y el borde se difumina cuando hay más secciones para deslizar. Las tablas y el resto de las vistas no generan scroll horizontal de página.

## Publicar en Vercel

1. Subir el contenido de `ORBITA/` a un repositorio (no la carpeta, los archivos).
2. En Vercel: *Add New → Project → Import Git Repository*.
3. Framework: **Other**. Build command vacío. Output directory vacío.
4. Deploy. `vercel.json` ya deja las URLs limpias.

Para GitHub sin Git: *Add file → Upload files* y arrastrar `index.html`, `vercel.json`, `css/`, `js/`, `assets/` y `README.md`. En Vercel también se puede arrastrar la carpeta completa o el ZIP (`ORBITA.zip`) en la pestaña Deploy. Si preferís GitHub Pages, alcanza con *Settings → Pages → Deploy from branch* (raíz).

## Límites

- Los datos viven en el navegador donde se cargan. No se sincronizan solos entre dispositivos: usar exportar/importar.
- No hay scraping ni IA externa: las sugerencias son reglas locales sobre los datos cargados.
- Si se borran los datos del navegador, se pierde lo cargado salvo que exista una copia exportada.
