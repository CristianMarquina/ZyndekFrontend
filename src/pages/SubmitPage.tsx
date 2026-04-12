import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Send, AlertCircle, CheckCircle2, Loader2, Zap, HelpCircle, X, Cpu, Clock, Gauge, BookOpen } from 'lucide-react';
import { submitJob, getProteins, getProteinDetail } from '../api/client';
import { validateFasta } from '../utils';
import { addToHistory } from '../utils';
import type { JobSubmitRequest } from '../types';

const PRESETS = [
  {
    id: 'fast',
    label: 'Vista rápida',
    desc: 'Resultado en minutos — menor precisión',
    specs: '1 GPU · 4 CPUs · 16 GB · 30 min',
    gpus: 1,
    cpus: 4,
    memoryGb: 16,
    maxRuntime: 1800,
    icon: Zap,
  },
  {
    id: 'standard',
    label: 'Estándar',
    desc: 'Balance entre velocidad y calidad',
    specs: '1 GPU · 8 CPUs · 32 GB · 60 min',
    gpus: 1,
    cpus: 8,
    memoryGb: 32,
    maxRuntime: 3600,
    icon: Gauge,
  },
  {
    id: 'high',
    label: 'Alta precisión',
    desc: 'Máxima calidad — más tiempo de cómputo',
    specs: '2 GPU · 16 CPUs · 64 GB · 120 min',
    gpus: 2,
    cpus: 16,
    memoryGb: 64,
    maxRuntime: 7200,
    icon: Cpu,
  },
] as const;

export default function SubmitPage() {
  const navigate = useNavigate();
  const [fastaInput, setFastaInput] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string>('standard');
  const [showModal, setShowModal] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');

  const preset = PRESETS.find((p) => p.id === selectedPreset)!;
  const validation = fastaInput.trim() ? validateFasta(fastaInput) : null;

  // Auto-generate filename from FASTA header
  const autoFilename = (() => {
    const header = fastaInput.trim().split('\n')[0];
    if (header?.startsWith('>')) {
      const name = header.slice(1).split(/\s/)[0].replace(/[^a-zA-Z0-9_.-]/g, '_');
      return name ? `${name}.fasta` : 'proteina.fasta';
    }
    return 'proteina.fasta';
  })();

  const catalogQuery = useQuery({
    queryKey: ['catalog-proteins', catalogSearch],
    queryFn: () => getProteins(catalogSearch ? { search: catalogSearch } : undefined),
    enabled: showCatalog,
  });

  const submitMutation = useMutation({
    mutationFn: (data: JobSubmitRequest) => submitJob(data),
    onSuccess: (data) => {
      addToHistory({
        job_id: data.job_id,
        fasta_filename: autoFilename,
        submitted_at: new Date().toISOString(),
        status: 'PENDING',
      });
      navigate(`/job/${data.job_id}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation?.valid) return;

    submitMutation.mutate({
      fasta_sequence: fastaInput.trim(),
      fasta_filename: autoFilename,
      config_id: preset.id,
      gpus: preset.gpus,
      cpus: preset.cpus,
      memory_gb: preset.memoryGb,
      max_runtime_seconds: preset.maxRuntime,
    });
  };

  const sequenceLength = fastaInput.trim()
    ? fastaInput
        .split('\n')
        .slice(1)
        .join('')
        .replace(/\s/g, '').length
    : 0;

  return (
    <>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-xl font-bold text-secondary">Nueva predicción de estructura</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Introduce una secuencia FASTA para predecir su estructura 3D con AlphaFold2
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Cómo funciona
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* FASTA Input */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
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
              placeholder={`>sp|P0CG47|UBQ_HUMAN Ubiquitin OS=Homo sapiens\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIF...`}
              className="w-full h-32 px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              spellCheck={false}
            />

            {/* Catalog search button */}
            <div className="mt-3 pt-3 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setShowCatalog(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
              >
                <BookOpen className="w-3 h-3" /> Buscar en catálogo
              </button>
            </div>
          </div>

          {/* Prediction mode */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-secondary mb-1">Modo de predicción</h3>
            <p className="text-xs text-gray-400 mb-3">
              Elige la calidad según tus necesidades — no necesitas configurar nada más
            </p>

            <div className="grid grid-cols-3 gap-3">
              {PRESETS.map((p) => {
                const Icon = p.icon;
                const active = selectedPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPreset(p.id)}
                    className={`relative flex flex-col items-center text-center p-3 rounded-lg border-2 transition-all ${
                      active
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-1.5 ${active ? 'text-primary' : 'text-gray-400'}`} />
                    <span className={`text-xs font-semibold ${active ? 'text-primary' : 'text-secondary'}`}>
                      {p.label}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-0.5 leading-tight">{p.desc}</span>
                    <span className={`mt-2 inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                      active ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <Clock className="w-2.5 h-2.5" />
                      {p.specs}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error */}
          {submitMutation.isError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Error al enviar el trabajo</p>
                <p className="mt-0.5 text-xs">{(submitMutation.error as Error).message}</p>
                <p className="mt-0.5 text-xs text-red-500">
                  Si es la primera petición, el servidor puede tardar ~30 s en despertar.
                </p>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={!validation?.valid || submitMutation.isPending}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitMutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
            ) : (
              <><Send className="w-4 h-4" /> Predecir estructura 3D</>
            )}
          </button>
        </form>
      </div>

      {/* Modal - Cómo funciona */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-secondary mb-4">¿Cómo funciona?</h2>

            <div className="space-y-4 text-sm text-gray-600">
              <div className="flex gap-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">1</span>
                <div>
                  <p className="font-semibold text-secondary">Introduce tu secuencia</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Pega una secuencia en formato FASTA con el encabezado (&gt;) y la secuencia de aminoácidos.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">2</span>
                <div>
                  <p className="font-semibold text-secondary">Elige el modo de predicción</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Selecciona entre Vista rápida, Estándar o Alta precisión según cuánta calidad y tiempo necesites.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">3</span>
                <div>
                  <p className="font-semibold text-secondary">Enviamos el trabajo al clúster HPC</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Tu secuencia se procesa con AlphaFold2 en GPUs NVIDIA A100 a través de Slurm, asignando los recursos del modo elegido.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-xs shrink-0">4</span>
                <div>
                  <p className="font-semibold text-secondary">Visualiza los resultados</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Obtén la estructura 3D interactiva, métricas de confianza (pLDDT, PAE) y descarga los archivos PDB/CIF.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
              <strong>Tip:</strong> Si no sabes qué secuencia usar, prueba uno de los ejemplos rápidos del catálogo.
            </div>

            <button
              onClick={() => setShowModal(false)}
              className="mt-4 w-full py-2 text-sm font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Modal - Buscar en catálogo */}
      {showCatalog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCatalog(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto">
            <button
              onClick={() => setShowCatalog(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-secondary mb-1">Catálogo de proteínas</h2>
            <p className="text-xs text-gray-400 mb-3">proteínas con metadata real (UniProt, PDB) — click para cargar</p>

            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Buscar proteína..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary mb-3"
              autoFocus
            />

            <div className="space-y-1 max-h-[50vh] overflow-y-auto">
              {catalogQuery.isLoading && (
                <div className="flex items-center justify-center py-8 text-gray-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Cargando catálogo...
                </div>
              )}
              {catalogQuery.data?.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-6">No se encontraron proteínas</p>
              )}
              {catalogQuery.data?.map((p) => (
                <button
                  key={p.protein_id}
                  type="button"
                  onClick={async () => {
                    try {
                      const detail = await getProteinDetail(p.protein_id);
                      setFastaInput(detail.fasta_ready);
                    } catch {
                      if (p.fasta_ready) {
                        setFastaInput(p.fasta_ready);
                      }
                    }
                    setShowCatalog(false);
                    setCatalogSearch('');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-primary/5 border border-transparent hover:border-gray-200 transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-secondary group-hover:text-primary truncate">{p.protein_name}</p>
                      <p className="text-[11px] text-gray-400 truncate">{p.organism} · {p.category}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {p.uniprot_id && <span className="text-[9px] font-mono bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">{p.uniprot_id}</span>}
                      {p.pdb_id && <span className="text-[9px] font-mono bg-green-50 text-green-600 px-1.5 py-0.5 rounded">{p.pdb_id}</span>}
                      <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">{p.length} aa</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
