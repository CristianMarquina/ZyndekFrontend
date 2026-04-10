# LocalFold — Manual de instalación y ejecución

**Autor:** Juneiker Rico  
**Proyecto:** LocalFold — IMPACTHON 2026  
**Repositorio:** https://github.com/CristianMarquina/ZyndekFrontend.git

---

## ¿Qué es LocalFold?

Una interfaz web para predecir la estructura 3D de proteínas usando AlphaFold2 a través del supercomputador CESGA FinisTerrae III. Construida con React 19, TypeScript, Tailwind CSS y 3Dmol.js.

---

## Requisitos previos

- **Node.js** >= 18 (recomendado v20+)
- **npm** >= 9
- **Git**

Si no tienes Node.js, descárgalo de https://nodejs.org

Verifica tu instalación:

```bash
node -v
npm -v
git --version
```

---

## 1. Clonar el repositorio

```bash
git clone https://github.com/CristianMarquina/ZyndekFrontend.git
cd ZyndekFrontend
```

---

## 2. Instalar dependencias

```bash
npm install
```

Esto instalará todas las dependencias del proyecto: React, Tailwind CSS, Radix UI, TanStack Query, 3Dmol, Recharts, Lucide icons, etc.

---

## 3. Ejecutar en modo desarrollo

```bash
npm run dev
```

Se abrirá un servidor local. Abre tu navegador en la URL que aparece (normalmente `http://localhost:5173`).

---

## 4. Build de producción

Para generar los archivos listos para deploy:

```bash
npm run build
```

Los archivos se generan en la carpeta `dist/`. Para previsualizarlos:

```bash
npm run preview
```

---

## Estructura del proyecto

```
src/
├── api/            → Cliente HTTP para la API mock del CESGA
│   ├── config.ts   → URL base de la API
│   └── client.ts   → Funciones: submitJob, getJobStatus, getProteins, etc.
├── components/
│   ├── ui/         → Componentes reutilizables (Card, Badge, Button, Tooltip, Progress)
│   ├── viewer/     → MolViewer (visor 3D con 3Dmol.js)
│   └── charts/     → PlddtChart, PaeHeatmap, ConfidencePanel
├── lib/
│   └── utils.ts    → Utilidad cn() para clases Tailwind
├── pages/
│   └── FullDashboard.tsx → Dashboard principal (todo el app)
├── types/
│   └── index.ts    → Tipos TypeScript para toda la API
├── utils/
│   └── index.ts    → Validación FASTA, historial localStorage, helpers
├── App.tsx         → Entry point (QueryClient + FullDashboard)
└── index.css       → Tailwind + tema + animaciones
```

---

## API Mock

El proyecto consume una API pública de demostración:

```
https://api-mock-cesga.onrender.com
```

> **Nota:** El primer request puede tardar ~30 segundos (cold-start de Render). Después responde en milisegundos.

### Endpoints principales

| Endpoint | Descripción |
|---|---|
| `POST /jobs` | Enviar secuencia FASTA |
| `GET /jobs/:id/status` | Estado del trabajo (PENDING/RUNNING/COMPLETED) |
| `GET /jobs/:id/outputs` | Resultados: PDB, pLDDT, PAE, datos biológicos |
| `GET /jobs/:id/accounting` | Métricas HPC (CPU·h, GPU·h, eficiencia) |
| `GET /proteins` | Catálogo de 22 proteínas |
| `GET /proteins/:id` | Detalle con FASTA listo para enviar |
| `GET /health` | Estado de la API |

---

## Secciones del dashboard

1. **Ingesta** — Formulario para pegar secuencia FASTA o seleccionar del catálogo
2. **Radar** — Monitor de trabajos en tiempo real con pipeline animado y logs Slurm
3. **Visor** — Visualización 3D interactiva + gráficos pLDDT/PAE + datos biológicos
4. **Catálogo** — 22 proteínas reales con filtros por categoría
5. **Historial** — Registro local de todos los jobs enviados

---

## Subir al repositorio GitHub

Si es la primera vez:

```bash
git init
git add .
git commit -m "feat: LocalFold dashboard completo - IMPACTHON 2026"
git branch -M main
git remote add origin https://github.com/CristianMarquina/ZyndekFrontend.git
git push -u origin main
```

Para actualizaciones posteriores:

```bash
git add .
git commit -m "descripcion del cambio"
git push
```

---

## Tecnologías

| Tecnología | Uso |
|---|---|
| React 19 | Framework UI |
| TypeScript | Tipado estático |
| Vite 8 | Bundler ultra-rápido |
| Tailwind CSS v4 | Estilos utility-first |
| Radix UI | Primitivos accesibles (Tooltip, Progress, Tabs) |
| TanStack Query v5 | Fetching, cache, polling |
| 3Dmol.js | Visor molecular 3D |
| Recharts | Gráficos (pLDDT por residuo) |
| Lucide React | Iconos |

---

## Contacto

**Juneiker Rico** — ZyndekFrontend  
IMPACTHON 2026 · CESGA · El reto de las proteínas
