import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getJobStatus } from '../api/client';
import { updateHistoryStatus } from '../utils';
import { Clock, Cpu, Loader2, CheckCircle2, XCircle, ArrowRight, AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';

const stageDescriptions: Record<string, { label: string; detail: string; progress: number }> = {
  PENDING: {
    label: 'En cola',
    detail: 'Tu trabajo está esperando recursos en el clúster CESGA FT3...',
    progress: 20,
  },
  RUNNING: {
    label: 'Ejecutando',
    detail: 'AlphaFold2 está plegando tu proteína en un nodo GPU A100...',
    progress: 65,
  },
  COMPLETED: {
    label: 'Completado',
    detail: '¡Predicción finalizada! Los resultados están listos.',
    progress: 100,
  },
  FAILED: {
    label: 'Error',
    detail: 'Hubo un problema con la predicción.',
    progress: 0,
  },
};

const pipelineSteps = [
  'Validando secuencia FASTA...',
  'Asignando nodo GPU en CESGA FT3...',
  'Iniciando contenedor Apptainer...',
  'Buscando homólogos (MSA)...',
  'Ejecutando modelo AlphaFold2...',
  'Plegando estructura 3D...',
  'Calculando métricas de confianza...',
  'Generando ficheros PDB/mmCIF...',
];

export default function JobStatusPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const { data, error, isLoading } = useQuery({
    queryKey: ['job-status', jobId],
    queryFn: () => getJobStatus(jobId!),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELLED') return false;
      return 3000;
    },
    enabled: !!jobId,
  });

  useEffect(() => {
    if (data && jobId) {
      updateHistoryStatus(jobId, data.status);
    }
  }, [data, jobId]);

  const stage = data ? stageDescriptions[data.status] || stageDescriptions.PENDING : stageDescriptions.PENDING;

  // Determine current pipeline step based on status & elapsed time
  const getActiveStep = () => {
    if (!data) return 0;
    if (data.status === 'PENDING') return 1;
    if (data.status === 'RUNNING') {
      const started = data.started_at ? new Date(data.started_at).getTime() : Date.now();
      const elapsed = (Date.now() - started) / 1000;
      if (elapsed < 1) return 3;
      if (elapsed < 3) return 4;
      if (elapsed < 5) return 5;
      if (elapsed < 7) return 6;
      return 7;
    }
    if (data.status === 'COMPLETED') return pipelineSteps.length;
    return 0;
  };

  const activeStep = getActiveStep();

  if (!jobId) return <div className="p-8">Job ID no proporcionado</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-secondary">Estado del trabajo</h1>
        <p className="text-gray-500 mt-1 font-mono text-sm">{jobId}</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-6">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Error al consultar el estado</p>
              <p className="mt-1">{(error as Error).message}</p>
              <p className="text-xs mt-1 text-red-500">
                El servidor de Render puede tardar ~30s en despertar si estaba inactivo.
              </p>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-gray-500 mt-4 text-sm">Consultando estado...</p>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Main status card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4 mb-4">
              {data.status === 'COMPLETED' && <CheckCircle2 className="w-10 h-10 text-green-500" />}
              {data.status === 'FAILED' && <XCircle className="w-10 h-10 text-red-500" />}
              {(data.status === 'PENDING' || data.status === 'RUNNING') && (
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
              )}
              <div>
                <h2 className="text-lg font-bold text-secondary">{stage.label}</h2>
                <p className="text-sm text-gray-500">{stage.detail}</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out ${
                  data.status === 'FAILED'
                    ? 'bg-red-500'
                    : data.status === 'COMPLETED'
                    ? 'bg-green-500'
                    : 'bg-primary'
                }`}
                style={{ width: `${stage.progress}%` }}
              />
            </div>

            {data.error_message && (
              <div className="mt-4 p-3 bg-red-50 rounded-lg text-sm text-red-700">
                {data.error_message}
              </div>
            )}
          </div>

          {/* Pipeline steps */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-secondary mb-4">Pipeline de ejecución</h3>
            <div className="space-y-3">
              {pipelineSteps.map((step, i) => {
                const isDone = i < activeStep;
                const isCurrent = i === activeStep;
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-3 text-sm ${
                      isDone ? 'text-green-600' : isCurrent ? 'text-primary font-medium' : 'text-gray-400'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 shrink-0" />
                    )}
                    {step}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Job details */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-secondary mb-3">Detalles del trabajo</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-gray-500">
                <Cpu className="w-4 h-4" />
                {data.gpus} GPU · {data.cpus} CPU · {data.memory_gb} GB RAM
              </div>
              <div className="text-gray-500">
                Archivo: <span className="font-mono text-xs">{data.fasta_filename}</span>
              </div>
              <div className="text-gray-500">
                Creado: {new Date(data.created_at).toLocaleString('es-ES')}
              </div>
              {data.started_at && (
                <div className="text-gray-500">
                  Iniciado: {new Date(data.started_at).toLocaleString('es-ES')}
                </div>
              )}
            </div>
          </div>

          {/* Navigate to results */}
          {data.status === 'COMPLETED' && (
            <button
              onClick={() => navigate(`/results/${jobId}`)}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              Ver resultados <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
