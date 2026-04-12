import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Send, FlaskConical, BookOpen, History, ToggleLeft, ToggleRight,
  AlertCircle, CheckCircle2, Loader2, Info, Zap, Clock, Eye,
  XCircle, ArrowRight, AlertTriangle, Wifi, WifiOff
} from 'lucide-react';
import { submitJob, getProteinSamples, getProteins, getJobStatus, checkHealth, getProteinDetail } from '../api/client';
import { validateFasta, addToHistory, updateHistoryStatus, getHistory, getCategoryIcon, getCategoryLabel } from '../utils';
import type { JobSubmitRequest, HistoryEntry } from '../types';

// ─── Cold Start Banner ───
function ColdStartBanner() {
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: checkHealth,
    retry: 3,
    retryDelay: 5000,
  });

  if (healthQuery.isSuccess) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center gap-2 text-sm text-amber-700">
        {healthQuery.isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Conectando con el servidor CESGA... puede tardar ~30 segundos en despertar.</span>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4" />
            <span>No se pudo conectar al servidor. Reintentando...</span>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Active Job Tracker ───
function ActiveJobTracker({ entry, onComplete }: { entry: HistoryEntry; onComplete: () => void }) {
  const { data } = useQuery({
    queryKey: ['job-status', entry.job_id],
    queryFn: () => getJobStatus(entry.job_id),
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      if (s === 'COMPLETED' || s === 'FAILED' || s === 'CANCELLED') return false;
      return 3000;
    },
  });

  const navigate = useNavigate();
  const status = data?.status || entry.status;

  useEffect(() => {
    if (data) {
      updateHistoryStatus(entry.job_id, data.status);
      if (data.status === 'COMPLETED' || data.status === 'FAILED') onComplete();
    }
  }, [data?.status]);

  const stageInfo: Record<string, { label: string; color: string; progress: number; desc: string }> = {
    PENDING: { label: 'En cola', color: 'text-yellow-600 bg-yellow-50 border-yellow-200', progress: 25, desc: 'Esperando recursos en CESGA FT3...' },
    RUNNING: { label: 'Ejecutando', color: 'text-blue-600 bg-blue-50 border-blue-200', progress: 65, desc: 'AlphaFold2 plegando estructura en GPU A100...' },
    COMPLETED: { label: 'Completado', color: 'text-green-600 bg-green-50 border-green-200', progress: 100, desc: '¡Predicción lista! Haz clic para ver resultados.' },
    FAILED: { label: 'Error', color: 'text-red-600 bg-red-50 border-red-200', progress: 0, desc: 'Error en la predicción.' },
  };

  const info = stageInfo[status] || stageInfo.PENDING;

  return (
    <button
      onClick={() => navigate(status === 'COMPLETED' ? `/results/${entry.job_id}` : `/job/${entry.job_id}`)}
      className={`w-full border rounded-xl p-4 text-left transition-all hover:shadow-md ${info.color}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {status === 'COMPLETED' && <CheckCircle2 className="w-5 h-5" />}
          {status === 'FAILED' && <XCircle className="w-5 h-5" />}
          {(status === 'PENDING' || status === 'RUNNING') && <Loader2 className="w-5 h-5 animate-spin" />}
          <span className="font-semibold text-sm">{info.label}</span>
        </div>
        <span className="text-xs opacity-70 font-mono">{entry.job_id.slice(0, 16)}...</span>
      </div>
      <p className="text-xs opacity-80 mb-2">{info.desc}</p>
      <div className="w-full bg-white/50 rounded-full h-2 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${status === 'FAILED' ? 'bg-red-400' : status === 'COMPLETED' ? 'bg-green-400' : 'bg-blue-400'}`}
          style={{ width: `${info.progress}%` }}
        />
      </div>
      <div className="flex items-center justify-between mt-2 text-xs opacity-60">
        <span>{entry.protein_name || entry.fasta_filename}</span>
        {status === 'COMPLETED' && (
          <span className="flex items-center gap-1 font-medium">Ver resultados <ArrowRight className="w-3 h-3" /></span>
        )}
      </div>
    </button>
  );
}

// ─── MAIN DASHBOARD ───
export default function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Submit form state
  const [fastaInput, setFastaInput] = useState('');
  const [filename, setFilename] = useState('proteina.fasta');
  const [expertMode, setExpertMode] = useState(false);
  const [gpus, setGpus] = useState(1);
  const [cpus, setCpus] = useState(8);
  const [memoryGb, setMemoryGb] = useState(32);
  const [maxRuntime, setMaxRuntime] = useState(3600);
  const [activeTab, setActiveTab] = useState<'submit' | 'catalog' | 'history'>('submit');
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>(getHistory());
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('all');

  const validation = fastaInput.trim() ? validateFasta(fastaInput) : null;

  // Load protein from URL param
  const proteinParam = searchParams.get('protein');
  const proteinDetailQuery = useQuery({
    queryKey: ['protein-detail', proteinParam],
    queryFn: () => getProteinDetail(proteinParam!),
    enabled: !!proteinParam,
  });

  useEffect(() => {
    if (proteinDetailQuery.data) {
      setFastaInput(proteinDetailQuery.data.fasta_ready);
      setFilename(`${proteinDetailQuery.data.protein_id}.fasta`);
      setActiveTab('submit');
    }
  }, [proteinDetailQuery.data]);

  // Queries
  const samplesQuery = useQuery({ queryKey: ['protein-samples'], queryFn: getProteinSamples });
  const proteinsQuery = useQuery({
    queryKey: ['proteins', catalogCategory, catalogSearch],
    queryFn: () => getProteins({
      category: catalogCategory === 'all' ? undefined : catalogCategory,
      search: catalogSearch || undefined,
    }),
    enabled: activeTab === 'catalog',
  });

  // Active jobs (non-terminal)
  const activeJobs = historyEntries.filter(h => h.status === 'PENDING' || h.status === 'RUNNING');

  // Submit
  const submitMutation = useMutation({
    mutationFn: (data: JobSubmitRequest) => submitJob(data),
    onSuccess: (data) => {
      const entry: HistoryEntry = {
        job_id: data.job_id,
        fasta_filename: filename,
        submitted_at: new Date().toISOString(),
        status: 'PENDING',
      };
      addToHistory(entry);
      setHistoryEntries(getHistory());
      setFastaInput('');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation?.valid) return;
    submitMutation.mutate({
      fasta_sequence: fastaInput.trim(),
      fasta_filename: filename,
      config_id: 'standard',
      gpus, cpus, memory_gb: memoryGb, max_runtime_seconds: maxRuntime,
    });
  };

  const loadSample = (fasta: string, name: string) => {
    setFastaInput(fasta);
    setFilename(`${name.toLowerCase().replace(/\s+/g, '_')}.fasta`);
  };

  const loadFromCatalog = (proteinId: string) => {
    navigate(`/dashboard?protein=${proteinId}`);
  };

  const sequenceLength = fastaInput.trim()
    ? fastaInput.split('\n').slice(1).join('').replace(/\s/g, '').length
    : 0;

  const categories = ['all', 'enzyme', 'transport', 'signaling', 'immune', 'hormone', 'reporter', 'structural', 'oncology', 'dna-replication'];

  const statusLabels: Record<string, string> = { PENDING: 'En cola', RUNNING: 'Ejecutando', COMPLETED: 'Completado', FAILED: 'Error', CANCELLED: 'Cancelado' };

  return (
    <div className="min-h-screen bg-gray-50">
      <ColdStartBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-secondary flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-primary" />
            Panel de investigación
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Envía secuencias, monitoriza predicciones y explora resultados en un solo lugar
          </p>
        </div>

        {/* Active Jobs Banner */}
        {activeJobs.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-secondary mb-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              Trabajos activos ({activeJobs.length})
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeJobs.map((job) => (
                <ActiveJobTracker
                  key={job.job_id}
                  entry={job}
                  onComplete={() => setHistoryEntries(getHistory())}
                />
              ))}
            </div>
          </div>
        )}

        {/* Main Layout: 2 columns */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Panel: Tabs */}
          <div className="lg:col-span-2">
            {/* Tab Navigation */}
            <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 mb-4">
              {[
                { key: 'submit' as const, label: 'Nueva predicción', icon: Send },
                { key: 'catalog' as const, label: 'Catálogo', icon: BookOpen },
                { key: 'history' as const, label: 'Historial', icon: History },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.key
                      ? 'bg-primary text-white'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab: Submit */}
            {activeTab === 'submit' && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* FASTA Input */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-semibold text-secondary">Secuencia FASTA</label>
                    {validation && (
                      <span className={`flex items-center gap-1 text-xs ${validation.valid ? 'text-green-600' : 'text-red-500'}`}>
                        {validation.valid ? (
                          <><CheckCircle2 className="w-3.5 h-3.5" /> Válida · {sequenceLength} aa</>
                        ) : (
                          <><AlertCircle className="w-3.5 h-3.5" /> {validation.error}</>
                        )}
                      </span>
                    )}
                  </div>
                  <textarea
                    value={fastaInput}
                    onChange={(e) => setFastaInput(e.target.value)}
                    placeholder={`>sp|P0CG47|UBQ_HUMAN Ubiquitin\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIF...`}
                    className="w-full h-36 px-4 py-3 border border-gray-300 rounded-lg font-mono text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    spellCheck={false}
                  />

                  {/* Quick samples */}
                  {samplesQuery.data && (
                    <div className="mt-3">
                      <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Ejemplos rápidos:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {samplesQuery.data.map((s) => (
                          <button
                            key={s.protein_id}
                            type="button"
                            onClick={() => loadSample(s.fasta_sequence, s.protein_name)}
                            className="px-2.5 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-primary-light hover:text-primary transition-colors"
                          >
                            {s.protein_name} ({s.length} aa)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Filename + Mode */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <label className="text-xs font-semibold text-secondary block mb-1.5">Nombre del archivo</label>
                    <input
                      type="text"
                      value={filename}
                      onChange={(e) => setFilename(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                  </div>

                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-secondary">Configuración</p>
                        <p className="text-xs text-gray-400">{expertMode ? 'HPC avanzado' : 'Estándar'}</p>
                      </div>
                      <button type="button" onClick={() => setExpertMode(!expertMode)} className="flex items-center gap-1.5">
                        {expertMode ? <ToggleRight className="w-7 h-7 text-primary" /> : <ToggleLeft className="w-7 h-7 text-gray-400" />}
                        <span className={`text-xs font-medium ${expertMode ? 'text-primary' : 'text-gray-400'}`}>
                          {expertMode ? 'Experto' : 'Novato'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expert params */}
                {expertMode && (
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">GPUs (0-4)</label>
                        <input type="number" min={0} max={4} value={gpus} onChange={(e) => setGpus(Number(e.target.value))}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">CPUs (1-64)</label>
                        <input type="number" min={1} max={64} value={cpus} onChange={(e) => setCpus(Number(e.target.value))}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Memoria GB</label>
                        <input type="number" min={1} max={256} value={memoryGb} onChange={(e) => setMemoryGb(Number(e.target.value))}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Tiempo máx (s)</label>
                        <input type="number" min={60} max={86400} value={maxRuntime} onChange={(e) => setMaxRuntime(Number(e.target.value))}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                      </div>
                    </div>
                  </div>
                )}

                {!expertMode && (
                  <div className="flex items-start gap-2 px-4 py-3 bg-blue-50 rounded-xl text-xs text-blue-700 border border-blue-100">
                    <Info className="w-4 h-4 mt-0.5 shrink-0" />
                    Se usará 1 GPU NVIDIA A100, 8 CPUs y 32 GB de RAM. Activa modo Experto para personalizar.
                  </div>
                )}

                {/* Error */}
                {submitMutation.isError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">Error al enviar</p>
                      <p className="mt-0.5">{(submitMutation.error as Error).message}</p>
                      <p className="mt-1 text-xs text-red-500">Si es la primera petición, el servidor puede tardar ~30s en despertar.</p>
                    </div>
                  </div>
                )}

                {/* Success */}
                {submitMutation.isSuccess && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>¡Trabajo enviado! Se muestra arriba en "Trabajos activos".</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!validation?.valid || submitMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Enviando al CESGA...</>
                  ) : (
                    <><Send className="w-4 h-4" /> Predecir estructura</>
                  )}
                </button>
              </form>
            )}

            {/* Tab: Catalog */}
            {activeTab === 'catalog' && (
              <div>
                <div className="flex gap-3 mb-4">
                  <input
                    type="text"
                    placeholder="Buscar proteína..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <select
                    value={catalogCategory}
                    onChange={(e) => setCatalogCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    <option value="all">Todas</option>
                    {categories.slice(1).map(c => (
                      <option key={c} value={c}>{getCategoryLabel(c)}</option>
                    ))}
                  </select>
                </div>

                {proteinsQuery.isLoading && (
                  <div className="text-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
                    <p className="text-gray-400 text-sm mt-3">Cargando catálogo...</p>
                    <p className="text-gray-300 text-xs mt-1">El servidor puede tardar ~30s</p>
                  </div>
                )}

                {proteinsQuery.data && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {proteinsQuery.data.map((p) => (
                      <button
                        key={p.protein_id}
                        onClick={() => loadFromCatalog(p.protein_id)}
                        className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-primary/40 hover:shadow-sm transition-all group"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-xl">{getCategoryIcon(p.category)}</span>
                          <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{p.length} aa</span>
                        </div>
                        <h3 className="font-semibold text-sm text-secondary group-hover:text-primary">{p.protein_name}</h3>
                        <p className="text-xs text-gray-400 italic">{p.organism}</p>
                        <p className="text-xs text-gray-400 mt-1.5 line-clamp-2">{p.description}</p>
                        <div className="flex gap-1.5 mt-2">
                          <span className="text-xs px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">{p.uniprot_id}</span>
                          <span className="text-xs px-1.5 py-0.5 bg-green-50 text-green-600 rounded">PDB:{p.pdb_id}</span>
                          <span className="text-xs px-1.5 py-0.5 bg-purple-50 text-purple-600 rounded">{getCategoryLabel(p.category)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: History */}
            {activeTab === 'history' && (
              <div>
                {historyEntries.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Clock className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">Sin historial aún</p>
                    <p className="text-sm mt-1">Los trabajos que envíes aparecerán aquí</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {historyEntries.map((entry) => (
                      <button
                        key={entry.job_id}
                        onClick={() => navigate(entry.status === 'COMPLETED' ? `/results/${entry.job_id}` : `/job/${entry.job_id}`)}
                        className="w-full flex items-center gap-3 bg-white rounded-xl border border-gray-200 p-3.5 hover:border-primary/30 hover:shadow-sm transition-all text-left"
                      >
                        {entry.status === 'COMPLETED' ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" /> :
                         entry.status === 'FAILED' ? <XCircle className="w-4 h-4 text-red-500 shrink-0" /> :
                         entry.status === 'RUNNING' ? <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" /> :
                         <Clock className="w-4 h-4 text-yellow-500 shrink-0" />}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-secondary truncate">{entry.protein_name || entry.fasta_filename}</p>
                          <p className="text-xs text-gray-400 font-mono">{entry.job_id}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            entry.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                            entry.status === 'FAILED' ? 'bg-red-100 text-red-700' :
                            entry.status === 'RUNNING' ? 'bg-blue-100 text-blue-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>{statusLabels[entry.status] || entry.status}</span>
                          <p className="text-xs text-gray-400 mt-0.5">{new Date(entry.submitted_at).toLocaleString('es-ES')}</p>
                        </div>
                        <Eye className="w-4 h-4 text-gray-300 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Quick Info */}
          <div className="space-y-4">
            {/* System Status */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-secondary mb-3 flex items-center gap-2">
                <Wifi className="w-4 h-4 text-green-500" /> Estado del sistema
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Servidor</span>
                  <span className="text-green-600 font-medium">CESGA FT3 Mock</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">GPU disponibles</span>
                  <span className="font-medium">NVIDIA A100</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Motor de predicción</span>
                  <span className="font-medium">AlphaFold2</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Proteínas en catálogo</span>
                  <span className="font-medium">22 (datos reales)</span>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-secondary mb-3">Tu actividad</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{historyEntries.length}</p>
                  <p className="text-xs text-blue-500">Jobs totales</p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{historyEntries.filter(h => h.status === 'COMPLETED').length}</p>
                  <p className="text-xs text-green-500">Completados</p>
                </div>
                <div className="text-center p-3 bg-yellow-50 rounded-lg">
                  <p className="text-2xl font-bold text-yellow-600">{activeJobs.length}</p>
                  <p className="text-xs text-yellow-500">Activos</p>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <p className="text-2xl font-bold text-red-600">{historyEntries.filter(h => h.status === 'FAILED').length}</p>
                  <p className="text-xs text-red-500">Errores</p>
                </div>
              </div>
            </div>

            {/* Completed Jobs - Quick Access */}
            {historyEntries.filter(h => h.status === 'COMPLETED').length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-secondary mb-3">Resultados recientes</h3>
                <div className="space-y-2">
                  {historyEntries
                    .filter((h) => h.status === 'COMPLETED')
                    .slice(0, 5)
                    .map((h) => (
                      <button
                        key={h.job_id}
                        onClick={() => navigate(`/results/${h.job_id}`)}
                        className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                        <span className="text-xs text-gray-700 truncate flex-1">{h.protein_name || h.fasta_filename}</span>
                        <ArrowRight className="w-3 h-3 text-gray-400" />
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Help Box */}
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/20 p-5">
              <h3 className="text-sm font-semibold text-primary mb-2">¿Cómo funciona?</h3>
              <ol className="text-xs text-gray-600 space-y-2">
                <li className="flex gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-xs shrink-0">1</span>
                  <span>Pega una secuencia FASTA o elige del catálogo</span>
                </li>
                <li className="flex gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-xs shrink-0">2</span>
                  <span>La predicción se encola en el supercomputador CESGA</span>
                </li>
                <li className="flex gap-2">
                  <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-xs shrink-0">3</span>
                  <span>Explora la estructura 3D, métricas y datos biológicos</span>
                </li>
              </ol>
              <div className="mt-3 p-2 bg-white/50 rounded-lg text-xs text-gray-500">
                <strong>pLDDT:</strong> Confianza local (0-100). &gt;70 = fiable.<br/>
                <strong>PAE:</strong> Error entre residuos. Azul = bien definido.<br/>
                <strong>FASTA:</strong> Formato estándar (empieza con &gt;header).
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
