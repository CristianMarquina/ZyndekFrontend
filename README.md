# Zyndek Frontend

Interfaz web para la plataforma **Zyndek** de predicción de estructuras proteicas con AlphaFold2, desarrollada para el **Impacthón 2026** — Cátedra Camelia Medicina Personalizada / Plexus.

---

## Requisitos previos

Antes de comenzar, asegurate de tener instalado en tu máquina:

- [Node.js](https://nodejs.org/) versión 18 o superior
- [npm](https://www.npmjs.com/) versión 9 o superior (viene incluido con Node.js)

Para verificar que los tenés instalados, ejecutá en la terminal:

```bash
node --version
npm --version
```

---

## Instalación

1. Cloná el repositorio o descargá el código fuente.

2. Entrá a la carpeta del proyecto:

```bash
cd ZyndekFrontend
```

3. Instalá las dependencias:

```bash
npm install
```

---

## Configuración

La URL del backend está centralizada en un solo archivo. Abrí [src/api/config.ts](src/api/config.ts) y modificá la variable según el entorno:

```ts
// Para desarrollo local (mientras el backend corre en tu máquina):
export const API_BASE_URL = 'http://localhost:3001/api';

// Para producción (URL del backend desplegado en Heroku):
export const API_BASE_URL = 'https://impacthon-backend-001f5f900ab5.herokuapp.com/api';
```

---

## Ejecución en desarrollo

Este modo activa el servidor local con hot-reload: cada vez que guardás un archivo, el navegador se actualiza automáticamente.

```bash
npm run dev
```

La app quedará disponible en: **http://localhost:5173**

---

## Compilación para producción

Para generar los archivos optimizados listos para desplegar:

```bash
npm run build
```

Esto genera la carpeta `dist/` con todos los archivos estáticos listos para publicar.

Para previsualizar localmente cómo se ve la versión de producción antes de deployar:

```bash
npm run preview
```

---

## Despliegue en Heroku

El proyecto está configurado para deployar en Heroku usando el buildpack de Node.js.

### Pasos para deployar

1. Asegurate de tener el [CLI de Heroku](https://devcenter.heroku.com/articles/heroku-cli) instalado y estar logueado:

```bash
heroku login
```

2. Si es la primera vez, creá la app en Heroku (si ya existe, saltá este paso):

```bash
heroku create nombre-de-tu-app
```

3. Asegurate de que los cambios estén commiteados en git:

```bash
git add .
git commit -m "tu mensaje"
```

4. Deployá a Heroku:

```bash
git push heroku main
```

Heroku va a:
- Instalar todas las dependencias (`npm install`)
- Ejecutar `npm run build` para compilar TypeScript y generar el `dist/`
- Arrancar el servidor con `npm start` que sirve los archivos estáticos

### Importante: sincronizar el lockfile

Si agregás o eliminás dependencias del `package.json`, siempre ejecutá `npm install` localmente antes de commitear. Heroku usa `npm ci` que requiere que el `package-lock.json` esté sincronizado:

```bash
npm install
git add package.json package-lock.json
git commit -m "actualizar dependencias"
git push heroku main
```

---

## Stack tecnológico

| Herramienta | Uso |
|---|---|
| React 19 + TypeScript | Framework UI |
| Vite 8 | Bundler y servidor de desarrollo |
| Tailwind CSS v4 | Estilos utility-first |
| TanStack Query v5 | Polling asíncrono y caché de datos |
| React Router v7 | Navegación entre páginas (SPA) |
| Recharts | Gráficos de pLDDT, PAE y estructura secundaria |
| 3Dmol.js | Visor molecular 3D interactivo |
| Lucide React | Iconografía |
| serve | Servidor de archivos estáticos en producción |

---

## Estructura del proyecto

```
src/
├── api/
│   ├── config.ts          URL base de la API (único lugar a editar)
│   └── client.ts          Funciones fetch para todos los endpoints
├── components/
│   ├── layout/
│   │   ├── Header.tsx     Barra de navegación con logo y links
│   │   └── Layout.tsx     Layout general con Outlet y footer
│   ├── charts/
│   │   ├── PlddtChart.tsx       Gráfico pLDDT por residuo
│   │   └── ConfidencePanel.tsx  Panel resumen de confianza
│   └── protein/
│       ├── BiologicalPanel.tsx  Datos biológicos y semáforos
│       ├── AccountingPanel.tsx  Contabilidad de recursos HPC
│       ├── ProteinInfoCard.tsx  Info de UniProt/PDB
│       └── DownloadPanel.tsx    Botones de descarga PDB/mmCIF
├── pages/
│   ├── HomePage.tsx       Landing principal con hero y features
│   ├── SubmitPage.tsx     Formulario ingesta FASTA (modo novato/experto)
│   ├── CatalogPage.tsx    Catálogo de proteínas con filtros
│   ├── JobStatusPage.tsx  Estado del job con polling automático
│   ├── ResultsPage.tsx    Visor 3D + gráficos + datos biológicos
│   └── HistoryPage.tsx    Historial de predicciones (localStorage)
├── utils/
│   └── index.ts           Validación FASTA, colores pLDDT, localStorage
├── App.tsx                Router principal + QueryClient
├── main.tsx               Entry point
└── index.css              Tailwind + tema personalizado
```

---

## Páginas disponibles

| Ruta | Descripción |
|---|---|
| `/` | Página principal con presentación del sistema |
| `/submit` | Formulario para enviar una secuencia FASTA a predecir |
| `/catalog` | Catálogo de 22 proteínas de ejemplo con filtros |
| `/jobs/:id` | Estado en tiempo real del job de predicción |
| `/results/:id` | Resultados: visor 3D, gráficos pLDDT/PAE, datos biológicos |
| `/history` | Historial de todos los jobs lanzados |
