import { Download } from 'lucide-react';

interface DownloadPanelProps {
  pdbData: string;
  cifData: string;
  jobId: string;
}

function downloadFile(content: string, filename: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DownloadPanel({ pdbData, cifData, jobId }: DownloadPanelProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-secondary mb-4">Descargar archivos</h2>
      <div className="space-y-2">
        <button
          onClick={() => downloadFile(pdbData, `${jobId}.pdb`)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
        >
          <Download className="w-4 h-4 text-primary" />
          <div>
            <p className="text-sm font-medium text-secondary">Estructura PDB</p>
            <p className="text-xs text-gray-400">Formato estándar para PyMOL, Chimera, Mol*</p>
          </div>
        </button>
        <button
          onClick={() => downloadFile(cifData, `${jobId}.cif`)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-left"
        >
          <Download className="w-4 h-4 text-primary" />
          <div>
            <p className="text-sm font-medium text-secondary">Estructura mmCIF</p>
            <p className="text-xs text-gray-400">Formato moderno, usado por AlphaFold DB</p>
          </div>
        </button>
      </div>
    </div>
  );
}
