import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getJobOutputs, getJobAccounting } from '../api/client';
import { Loader2, AlertTriangle } from 'lucide-react';
import MolViewer from '../components/viewer/MolViewer';
import PlddtChart from '../components/charts/PlddtChart';
import PaeHeatmap from '../components/charts/PaeHeatmap';
import ConfidencePanel from '../components/charts/ConfidencePanel';
import BiologicalPanel from '../components/protein/BiologicalPanel';
import AccountingPanel from '../components/protein/AccountingPanel';
import ProteinInfoCard from '../components/protein/ProteinInfoCard';
import DownloadPanel from '../components/protein/DownloadPanel';
import SourcesPanel from '../components/sources/SourcesPanel';

export default function ResultsPage() {
  const { jobId } = useParams<{ jobId: string }>();

  const outputsQuery = useQuery({
    queryKey: ['job-outputs', jobId],
    queryFn: () => getJobOutputs(jobId!),
    enabled: !!jobId,
  });

  const accountingQuery = useQuery({
    queryKey: ['job-accounting', jobId],
    queryFn: () => getJobAccounting(jobId!),
    enabled: !!jobId,
  });

  if (!jobId) return <div className="p-8">Job ID no proporcionado</div>;

  if (outputsQuery.isLoading) {
    return (
      <div className="text-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
        <p className="text-gray-500 mt-4">Cargando resultados...</p>
      </div>
    );
  }

  if (outputsQuery.error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Error al cargar resultados</p>
            <p className="mt-1">{(outputsQuery.error as Error).message}</p>
          </div>
        </div>
      </div>
    );
  }

  const outputs = outputsQuery.data!;
  const accounting = accountingQuery.data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-secondary">Resultados de la predicción</h1>
        <p className="text-gray-500 mt-1 font-mono text-sm">{jobId}</p>
      </div>

      {/* Protein metadata */}
      {outputs.protein_metadata && (
        <ProteinInfoCard metadata={outputs.protein_metadata} />
      )}

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* 3D Viewer */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="text-sm font-semibold text-secondary mb-3">
            Estructura 3D — coloreada por pLDDT
          </h2>
          <MolViewer
            pdbData={outputs.structural_data.pdb_file}
            plddtPerResidue={outputs.structural_data.confidence.plddt_per_residue}
          />
          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 justify-center">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-[#0053d6]"></span> Muy alta (&gt;90)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-[#65cbf3]"></span> Alta (70-90)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-[#ffdb13]"></span> Media (50-70)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-[#ff7d45]"></span> Baja (&lt;50)
            </span>
          </div>
        </div>

        {/* Confidence summary */}
        <div className="space-y-6">
          <ConfidencePanel confidence={outputs.structural_data.confidence} />
          <DownloadPanel
            pdbData={outputs.structural_data.pdb_file}
            cifData={outputs.structural_data.cif_file}
            jobId={jobId}
          />
        </div>
      </div>

      {/* Sources Panel — Protein Research Lab */}
      <SourcesPanel
        confidence={outputs.structural_data.confidence}
        biologicalData={outputs.biological_data}
        proteinName={outputs.protein_metadata?.protein_name}
      />

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="text-sm font-semibold text-secondary mb-3">pLDDT por residuo</h2>
          <PlddtChart plddtPerResidue={outputs.structural_data.confidence.plddt_per_residue} />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h2 className="text-sm font-semibold text-secondary mb-3">
            PAE — Error de alineación predicho
          </h2>
          <PaeHeatmap paeMatrix={outputs.structural_data.confidence.pae_matrix} />
        </div>
      </div>

      {/* Biological data & accounting */}
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <BiologicalPanel data={outputs.biological_data} />
        {accounting && <AccountingPanel data={accounting} />}
      </div>
    </div>
  );
}
