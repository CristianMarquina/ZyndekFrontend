import type { ProteinMetadata } from '../../types';
import { ExternalLink } from 'lucide-react';

export default function ProteinInfoCard({ metadata }: { metadata: ProteinMetadata }) {
  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-blue-600 font-medium mb-1">Proteína identificada</p>
          <h2 className="text-xl font-bold text-secondary">{metadata.protein_name}</h2>
          <p className="text-sm text-gray-500 mt-1 italic">{metadata.organism}</p>
          <p className="text-sm text-gray-500 mt-2">{metadata.description}</p>
        </div>
        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full whitespace-nowrap">
          {metadata.data_source === 'precomputed_database' ? 'Datos reales' : 'Sintético'}
        </span>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <a
          href={`https://www.uniprot.org/uniprot/${metadata.uniprot_id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs bg-white px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 transition-colors"
        >
          UniProt: {metadata.uniprot_id} <ExternalLink className="w-3 h-3" />
        </a>
        <a
          href={`https://www.rcsb.org/structure/${metadata.pdb_id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs bg-white px-3 py-1.5 rounded-lg border border-green-200 text-green-700 hover:bg-green-50 transition-colors"
        >
          PDB: {metadata.pdb_id} <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
