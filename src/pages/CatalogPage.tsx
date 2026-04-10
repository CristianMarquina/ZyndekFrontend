import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Filter } from 'lucide-react';
import { getProteins } from '../api/client';
import { getCategoryIcon, getCategoryLabel } from '../utils';

const categories = [
  'all', 'enzyme', 'transport', 'signaling', 'immune',
  'hormone', 'reporter', 'structural', 'oncology', 'dna-replication',
];

export default function CatalogPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const { data: proteins, isLoading, error } = useQuery({
    queryKey: ['proteins', category, search],
    queryFn: () =>
      getProteins({
        category: category === 'all' ? undefined : category,
        search: search || undefined,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary">Catálogo de proteínas</h1>
        <p className="text-gray-500 mt-1">
          22 proteínas con metadata real (UniProt, PDB) listas para predecir
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, organismo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              <option value="all">Todas las categorías</option>
              {categories.slice(1).map((c) => (
                <option key={c} value={c}>
                  {getCategoryIcon(c)} {getCategoryLabel(c)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {isLoading && (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="text-gray-500 mt-4 text-sm">Cargando catálogo...</p>
          <p className="text-gray-400 mt-1 text-xs">El servidor puede tardar ~30s en despertar</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          Error cargando catálogo: {(error as Error).message}
        </div>
      )}

      {proteins && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {proteins.map((p) => (
            <button
              key={p.protein_id}
              onClick={() => navigate(`/dashboard?protein=${p.protein_id}`)}
              className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:border-primary/40 hover:shadow-sm transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-2xl">{getCategoryIcon(p.category)}</span>
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                  {p.length} aa
                </span>
              </div>
              <h3 className="font-semibold text-secondary group-hover:text-primary transition-colors">
                {p.protein_name}
              </h3>
              <p className="text-xs text-gray-500 mt-1 italic">{p.organism}</p>
              <p className="text-xs text-gray-400 mt-2 line-clamp-2">{p.description}</p>
              <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded">
                  {p.uniprot_id}
                </span>
                <span className="px-2 py-0.5 bg-green-50 text-green-600 rounded">
                  PDB: {p.pdb_id}
                </span>
                <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded">
                  {getCategoryLabel(p.category)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
