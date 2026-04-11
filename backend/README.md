# LocalFold Backend

Backend API para LocalFold — proxy entre el frontend React y la API de predicción de estructuras proteicas de **Zyndek/CESGA** desplegada en Google Cloud Run.

## Stack

- **Node.js + Express + TypeScript**
- **dotenv** para configuración via `.env`
- **CORS** habilitado para el frontend

## Configuración

```bash
cd backend
cp .env.example .env    # Edita si necesitas cambiar la URL
npm install
```

## Variables de entorno (.env)

| Variable | Descripción | Valor actual |
|---|---|---|
| `ZYNDEK_API_URL` | URL de la API Zyndek (Cloud Run) | `https://zyndek-api-service-fn-173097020666.europe-southwest1.run.app` |
| `PORT` | Puerto del servidor local | `3001` |

## Desarrollo

```bash
npm run dev     # Hot-reload con tsx watch
```

## Producción

```bash
npm run build   # Compila TS → dist/
npm start       # Ejecuta dist/index.js
```

## Endpoints implementados

### `GET /api/health`
Health check del backend.

### `POST /api/predict`
Envía una secuencia FASTA a la API Zyndek para predicción de estructura.

**Body:**
```json
{
  "fasta_sequence": ">sp|P0CG47|UBC_HUMAN Ubiquitin\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG"
}
```

**Response:**
```json
{
  "success": true,
  "job_id": "gen-id-here",
  "message": "Job accepted and queued"
}
```

---

## Roadmap — próximos pasos

- [ ] **GET /api/jobs/:id/status** — Consultar estado del job (cuando Zyndek lo soporte)
- [ ] **GET /api/jobs/:id/outputs** — Obtener resultados (PDB, pLDDT, PAE)
- [ ] **GET /api/jobs/:id/accounting** — Contabilidad HPC
- [ ] **GET /api/proteins** — Catálogo de proteínas
- [ ] **Conectar frontend** — Cambiar `src/api/client.ts` para apuntar al backend local
- [ ] **Deploy** — Desplegar backend en Cloud Run / Render / Railway
