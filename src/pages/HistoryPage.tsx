import { Link } from 'react-router-dom';
import { getHistory, clearHistory } from '../utils';
import { Eye, Trash2, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { HistoryEntry } from '../types';

const statusIcons: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-4 h-4 text-yellow-500" />,
  RUNNING: <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />,
  COMPLETED: <CheckCircle2 className="w-4 h-4 text-green-500" />,
  FAILED: <XCircle className="w-4 h-4 text-red-500" />,
};

const statusLabels: Record<string, string> = {
  PENDING: 'En cola',
  RUNNING: 'Ejecutando',
  COMPLETED: 'Completado',
  FAILED: 'Error',
  CANCELLED: 'Cancelado',
};

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>(getHistory());

  const handleClear = () => {
    if (confirm('¿Borrar todo el historial?')) {
      clearHistory();
      setHistory([]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Historial de trabajos</h1>
          <p className="text-gray-500 mt-1">Todos tus jobs enviados en esta sesión</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Limpiar
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Clock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-lg font-medium">Sin historial</p>
          <p className="text-sm mt-1">Los trabajos que envíes aparecerán aquí</p>
          <Link
            to="/submit"
            className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary-dark"
          >
            Enviar primera predicción
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((entry) => (
            <Link
              key={entry.job_id}
              to={
                entry.status === 'COMPLETED'
                  ? `/results/${entry.job_id}`
                  : `/job/${entry.job_id}`
              }
              className="flex items-center gap-4 bg-white rounded-xl border border-gray-200 p-4 hover:border-primary/30 hover:shadow-sm transition-all"
            >
              {statusIcons[entry.status] || statusIcons.PENDING}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-secondary truncate">
                  {entry.protein_name || entry.fasta_filename}
                </p>
                <p className="text-xs text-gray-400 font-mono">{entry.job_id}</p>
              </div>
              <div className="text-right shrink-0">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  entry.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                  entry.status === 'FAILED' ? 'bg-red-100 text-red-700' :
                  entry.status === 'RUNNING' ? 'bg-blue-100 text-blue-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>
                  {statusLabels[entry.status] || entry.status}
                </span>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(entry.submitted_at).toLocaleString('es-ES')}
                </p>
              </div>
              <Eye className="w-4 h-4 text-gray-400 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
