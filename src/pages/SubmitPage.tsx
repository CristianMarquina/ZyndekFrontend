import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Send, ToggleLeft, ToggleRight, AlertCircle, CheckCircle2, Loader2, Info, Zap } from 'lucide-react';
import { submitJob, getProteinSamples } from '../api/client';
import { validateFasta } from '../utils';
import { addToHistory } from '../utils';
import type { JobSubmitRequest } from '../types';

export default function SubmitPage() {
  const navigate = useNavigate();
  const [fastaInput, setFastaInput] = useState('');
  const [filename, setFilename] = useState('proteina.fasta');
  const [expertMode, setExpertMode] = useState(false);
  const [gpus, setGpus] = useState(1);
  const [cpus, setCpus] = useState(8);
  const [memoryGb, setMemoryGb] = useState(32);
  const [maxRuntime, setMaxRuntime] = useState(3600);

  const validation = fastaInput.trim() ? validateFasta(fastaInput) : null;

  const samplesQuery = useQuery({
    queryKey: ['protein-samples'],
    queryFn: getProteinSamples,
  });

  const submitMutation = useMutation({
    mutationFn: (data: JobSubmitRequest) => submitJob(data),
    onSuccess: (data) => {
      addToHistory({
        job_id: data.job_id,
        fasta_filename: filename,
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
      fasta_filename: filename,
      gpus,
      cpus,
      memory_gb: memoryGb,
      max_runtime_seconds: maxRuntime,
    });
  };

  const loadSample = (fasta: string, name: string) => {
    setFastaInput(fasta);
    setFilename(`${name.toLowerCase().replace(/\s+/g, '_')}.fasta`);
  };

  const sequenceLength = fastaInput.trim()
    ? fastaInput
        .split('\n')
        .slice(1)
        .join('')
        .replace(/\s/g, '').length
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary">Predecir estructura</h1>
        <p className="text-gray-500 mt-1">
          Introduce una secuencia FASTA para predecir su estructura 3D con AlphaFold2
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* FASTA Input */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <label className="text-sm font-semibold text-secondary">
              Secuencia FASTA
            </label>
            <div className="flex items-center gap-2">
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
          </div>

          <textarea
            value={fastaInput}
            onChange={(e) => setFastaInput(e.target.value)}
            placeholder={`>sp|P0CG47|UBQ_HUMAN Ubiquitin OS=Homo sapiens\nMQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG`}
            className="w-full h-40 px-4 py-3 border border-gray-300 rounded-lg font-mono text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            spellCheck={false}
          />

          {/* Quick samples */}
          {samplesQuery.data && (
            <div className="mt-4">
              <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                <Zap className="w-3 h-3" /> Ejemplos rápidos:
              </p>
              <div className="flex flex-wrap gap-2">
                {samplesQuery.data.map((s) => (
                  <button
                    key={s.protein_id}
                    type="button"
                    onClick={() => loadSample(s.fasta_sequence, s.protein_name)}
                    className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-primary-light hover:text-primary transition-colors"
                  >
                    {s.protein_name} ({s.length} aa)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Filename */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <label className="text-sm font-semibold text-secondary block mb-2">
            Nombre del archivo
          </label>
          <input
            type="text"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>

        {/* Mode toggle */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-secondary">Modo de configuración</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {expertMode
                  ? 'Parámetros avanzados de HPC visibles'
                  : 'Configuración simplificada — perfecto para empezar'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpertMode(!expertMode)}
              className="flex items-center gap-2 text-sm"
            >
              {expertMode ? (
                <ToggleRight className="w-8 h-8 text-primary" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-gray-400" />
              )}
              <span className={`font-medium ${expertMode ? 'text-primary' : 'text-gray-500'}`}>
                {expertMode ? 'Experto' : 'Novato'}
              </span>
            </button>
          </div>

          {expertMode && (
            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">GPUs (0-4)</label>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={gpus}
                  onChange={(e) => setGpus(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">CPUs (1-64)</label>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={cpus}
                  onChange={(e) => setCpus(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">Memoria (GB)</label>
                <input
                  type="number"
                  min={1}
                  max={256}
                  value={memoryGb}
                  onChange={(e) => setMemoryGb(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">Tiempo máx. (s)</label>
                <input
                  type="number"
                  min={60}
                  max={86400}
                  value={maxRuntime}
                  onChange={(e) => setMaxRuntime(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          )}

          {!expertMode && (
            <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Se usará 1 GPU NVIDIA A100, 8 CPUs y 32 GB de RAM. Activa el modo Experto para personalizar.
              </span>
            </div>
          )}
        </div>

        {/* Submit */}
        {submitMutation.isError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Error al enviar el trabajo</p>
              <p className="mt-1">{(submitMutation.error as Error).message}</p>
              <p className="mt-1 text-xs text-red-500">
                Si es la primera petición, el servidor puede tardar ~30 segundos en despertar. Inténtalo de nuevo.
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!validation?.valid || submitMutation.isPending}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitMutation.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
          ) : (
            <><Send className="w-4 h-4" /> Predecir estructura</>
          )}
        </button>
      </form>
    </div>
  );
}
