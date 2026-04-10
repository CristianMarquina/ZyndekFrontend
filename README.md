# LocalFold - Portal de Predicción de Estructuras Proteicas

> **Impacthón 2026** — Cátedra Camelia Medicina Personalizada / Plexus  
> Interfaz web intuitiva para predicción de proteínas con AlphaFold2

## Roadmap de Desarrollo

### Fase 0: Setup
- [x] Crear README con roadmap completo
- [x] Setup React + Vite + TypeScript
- [x] Configurar Tailwind CSS v4
- [x] Instalar dependencias (TanStack Query, React Router, Recharts, 3Dmol.js, Lucide Icons)

### Fase 1: Estructura y Layout
- [x] Layout principal con navegación (Header + contenido)
- [x] Routing (Home, Submit, Catalog, JobStatus, Results, History)
- [x] Tema claro, tipografía limpia orientada a científicos

### Fase 2: Ingesta FASTA
- [x] Textarea con validación en tiempo real del formato FASTA
- [x] Toggle Modo Novato / Modo Experto (parámetros HPC)
- [x] Selector rápido de proteínas de ejemplo
- [x] Botón "Predecir" con envío a la API

### Fase 3: Catálogo de Proteínas
- [x] Grid de tarjetas con las 22 proteínas del catálogo
- [x] Filtros por categoría y búsqueda
- [x] Click para cargar secuencia directa en el formulario de submit

### Fase 4: Dashboard de Estado del Job
- [x] Polling automático con TanStack Query (cada 3s)
- [x] Barra de progreso humana (fases descriptivas del pipeline)
- [x] Indicadores visuales PENDING → RUNNING → COMPLETED
- [x] Manejo de errores y aviso cold-start de Render (~30s)

### Fase 5: Resultados y Visualización
- [x] Visor 3D molecular con 3Dmol.js coloreado por pLDDT
- [x] Heatmap de PAE (Predicted Aligned Error) con Recharts
- [x] Gráfico de pLDDT por residuo (line chart)
- [x] Panel resumen de confianza (histograma pLDDT con barras de color)

### Fase 6: Datos Biológicos y Accounting
- [x] Tarjeta de "Salud" de la proteína (semáforos toxicidad/solubilidad/estabilidad)
- [x] Estructura secundaria (barras visuales hélice/lámina/coil)
- [x] Contabilidad HPC visual (CPU/GPU hours, eficiencia)
- [x] Botones de descarga (PDB, mmCIF)
- [x] Metadata UniProt/PDB cuando la proteína es identificada

### Fase 7: Historial y Extras
- [x] Historial de jobs guardado en localStorage
- [x] Manejo de errores de red con reintentos
- [x] Responsive (tablet/móvil)
- [x] Aviso visual de cold-start de Render

---

## Stack Tecnológico

| Herramienta | Uso |
|---|---|
| React 19 + TypeScript | Framework UI |
| Vite 8 | Bundler rápido |
| Tailwind CSS v4 | Estilos utility-first |
| TanStack Query v5 | Polling asíncrono y caché |
| React Router v7 | Navegación SPA |
| Recharts | Gráficos (pLDDT, PAE, estructura secundaria) |
| 3Dmol.js | Visor molecular 3D interactivo |
| Lucide React | Iconografía consistente |

## API Mock CESGA

- **Base URL**: `https://api-mock-cesga.onrender.com`
- **Swagger**: `https://api-mock-cesga.onrender.com/docs`
- Sin autenticación — endpoints públicos
- Cold-start: ~30s si lleva +15min sin peticiones

## Cómo ejecutar

```bash
npm install
npm run dev
```

## Preparado para producción

La URL de la API está centralizada en `src/api/config.ts`.  
Para conectar al CESGA real, basta cambiar `API_BASE_URL`.

## Archivos del proyecto

```
src/
├── api/
│   ├── config.ts              ✅ URL centralizada de la API
│   └── client.ts              ✅ Funciones fetch para todos los endpoints
├── types/
│   └── index.ts               ✅ Tipos TypeScript de la API
├── utils/
│   └── index.ts               ✅ Validación FASTA, colores pLDDT, localStorage
├── components/
│   ├── layout/
│   │   ├── Header.tsx         ✅ Navegación con logo y links
│   │   └── Layout.tsx         ✅ Layout con Outlet + footer
│   ├── viewer/
│   │   └── MolViewer.tsx      ✅ Visor 3D molecular (3Dmol.js)
│   ├── charts/
│   │   ├── PlddtChart.tsx     ✅ Gráfico pLDDT por residuo
│   │   ├── PaeHeatmap.tsx     ✅ Heatmap PAE (canvas)
│   │   └── ConfidencePanel.tsx✅ Panel resumen confianza
│   └── protein/
│       ├── BiologicalPanel.tsx✅ Datos biológicos + semáforos
│       ├── AccountingPanel.tsx✅ Contabilidad HPC
│       ├── ProteinInfoCard.tsx✅ Info UniProt/PDB
│       └── DownloadPanel.tsx  ✅ Descargas PDB/mmCIF
├── pages/
│   ├── HomePage.tsx           ✅ Landing con hero + features
│   ├── SubmitPage.tsx         ✅ Ingesta FASTA + modo novato/experto
│   ├── CatalogPage.tsx        ✅ Grid de 22 proteínas con filtros
│   ├── JobStatusPage.tsx      ✅ Polling + pipeline visual
│   ├── ResultsPage.tsx        ✅ Visor 3D + gráficos + datos
│   └── HistoryPage.tsx        ✅ Historial en localStorage
├── App.tsx                    ✅ Router + QueryClient
├── main.tsx                   ✅ Entry point
└── index.css                  ✅ Tailwind + tema personalizado
```

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
