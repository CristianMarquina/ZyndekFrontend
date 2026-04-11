import { FileText, CheckCircle2, Loader2, X, AlertCircle } from 'lucide-react';

export type DocStatus = 'uploading' | 'analyzing' | 'ready' | 'error';

export interface UploadedDoc {
  id: string;
  name: string;
  size: number;
  status: DocStatus;
}

const statusConfig: Record<DocStatus, { label: string; color: string; icon: React.ReactNode }> = {
  uploading: {
    label: 'Leyendo documento...',
    color: 'border-blue-300 bg-blue-50',
    icon: <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />,
  },
  analyzing: {
    label: 'Analizando secuencias...',
    color: 'border-amber-300 bg-amber-50',
    icon: <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />,
  },
  ready: {
    label: 'Listo para analizar',
    color: 'border-green-300 bg-green-50',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />,
  },
  error: {
    label: 'Error al procesar',
    color: 'border-red-300 bg-red-50',
    icon: <AlertCircle className="w-3.5 h-3.5 text-red-500" />,
  },
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentChip({
  doc,
  onRemove,
}: {
  doc: UploadedDoc;
  onRemove: (id: string) => void;
}) {
  const cfg = statusConfig[doc.status];

  return (
    <div
      className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-lg border ${cfg.color} transition-all duration-200 hover:shadow-sm`}
    >
      <FileText className="w-5 h-5 text-gray-500 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800 truncate">{doc.name}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          {cfg.icon}
          <span className="text-xs text-gray-500">
            {cfg.label} · {formatSize(doc.size)}
          </span>
        </div>
      </div>
      <button
        onClick={() => onRemove(doc.id)}
        className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -right-1.5 w-5 h-5 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm hover:bg-red-50 hover:border-red-300 transition-all"
        aria-label="Eliminar documento"
      >
        <X className="w-3 h-3 text-gray-400 hover:text-red-500" />
      </button>
    </div>
  );
}
