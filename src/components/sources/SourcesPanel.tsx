import { useState, useRef, useCallback } from 'react';
import {
  Upload,
  Database,
  FileText,
  Beaker,
  Sparkles,
} from 'lucide-react';
import DocumentChip, { type UploadedDoc, type DocStatus } from './DocumentChip';
import AiChat from '../AiChat';
import type { Confidence, BiologicalData } from '../../types';

interface SourcesPanelProps {
  confidence: Confidence;
  biologicalData: BiologicalData;
  proteinName?: string;
}

/** Simulate the upload → analyze → ready pipeline */
function simulateIngestion(
  id: string,
  setDocs: React.Dispatch<React.SetStateAction<UploadedDoc[]>>,
) {
  const advance = (from: DocStatus, to: DocStatus, delay: number) =>
    setTimeout(() => {
      setDocs((prev) =>
        prev.map((d) => (d.id === id && d.status === from ? { ...d, status: to } : d)),
      );
    }, delay);

  advance('uploading', 'analyzing', 1500);
  advance('analyzing', 'ready', 3500);
}

let docCounter = 0;

export default function SourcesPanel({
  confidence,
  biologicalData,
  proteinName,
}: SourcesPanelProps) {
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      const newDocs: UploadedDoc[] = [];
      for (const file of Array.from(files)) {
        if (file.type !== 'application/pdf') continue;
        const id = `doc-${++docCounter}-${Date.now()}`;
        newDocs.push({ id, name: file.name, size: file.size, status: 'uploading' });
        // fire simulation for each doc
        simulateIngestion(id, setDocs);
      }
      setDocs((prev) => [...prev, ...newDocs]);
    },
    [],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  const handleRemove = useCallback((id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const readyCount = docs.filter((d) => d.status === 'ready').length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 mt-6">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-gray-100">
        <Beaker className="w-4.5 h-4.5 text-primary" />
        <h2 className="text-sm font-semibold text-secondary">Laboratorio de Investigación</h2>
        <span className="ml-auto text-xs text-gray-400">
          {docs.length} fuente{docs.length !== 1 ? 's' : ''} cargada{docs.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-0 divide-x divide-gray-100">
        {/* ──── Source A: JSON / Quick Stats ──── */}
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Database className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Fuente A — Datos de predicción
            </span>
          </div>

          <div className="bg-gradient-to-br from-blue-50/60 to-indigo-50/60 rounded-lg border border-blue-100 p-4">
            {proteinName && (
              <p className="text-sm font-semibold text-secondary mb-3">{proteinName}</p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <QuickStat
                label="pLDDT medio"
                value={confidence.plddt_mean.toFixed(1)}
                color={confidence.plddt_mean >= 70 ? 'text-green-600' : 'text-amber-600'}
              />
              <QuickStat
                label="PAE medio"
                value={`${confidence.mean_pae.toFixed(1)} Å`}
                color={confidence.mean_pae <= 5 ? 'text-green-600' : 'text-amber-600'}
              />
              <QuickStat
                label="Solubilidad"
                value={biologicalData.solubility_score.toString()}
                color={
                  biologicalData.solubility_score >= 70
                    ? 'text-green-600'
                    : biologicalData.solubility_score >= 40
                      ? 'text-amber-600'
                      : 'text-red-500'
                }
              />
              <QuickStat
                label="Estabilidad"
                value={biologicalData.stability_status}
                color={
                  biologicalData.instability_index < 40 ? 'text-green-600' : 'text-amber-600'
                }
              />
            </div>

            <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-blue-100">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs text-blue-600">
                La IA ya leyó estos datos. Puedes preguntar sobre ellos en el chat.
              </span>
            </div>
          </div>
        </div>

        {/* ──── Source B: PDF Upload ──── */}
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Fuente B — Documentos de referencia
            </span>
          </div>

          {/* Drop zone */}
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-all duration-200 ${
              isDragOver
                ? 'border-primary bg-blue-50 scale-[1.01]'
                : 'border-gray-200 bg-gray-50/50 hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Upload
              className={`w-7 h-7 ${isDragOver ? 'text-primary' : 'text-gray-400'} transition-colors`}
            />
            <p className="text-sm text-gray-600 text-center">
              <span className="font-medium text-primary">Haz clic</span> o arrastra PDFs aquí
            </p>
            <p className="text-xs text-gray-400">
              Artículos, papers o documentación sobre tu proteína
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              multiple
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Document chips */}
          {docs.length > 0 && (
            <div className="mt-3 space-y-2">
              {docs.map((doc) => (
                <DocumentChip key={doc.id} doc={doc} onRemove={handleRemove} />
              ))}
              {readyCount > 0 && (
                <p className="text-xs text-green-600 flex items-center gap-1 mt-2">
                  <Sparkles className="w-3 h-3" />
                  {readyCount} documento{readyCount !== 1 ? 's' : ''} indexado
                  {readyCount !== 1 ? 's' : ''}.
                </p>
              )}
            </div>
          )}

          {readyCount > 0 && (
            <div className="mt-4">
              <AiChat />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── tiny helper ─── */
function QuickStat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-white/70 rounded-md px-3 py-2 border border-white">
      <p className="text-[10px] uppercase tracking-wide text-gray-400 font-medium">{label}</p>
      <p className={`text-lg font-bold ${color} mt-0.5 leading-tight`}>{value}</p>
    </div>
  );
}
