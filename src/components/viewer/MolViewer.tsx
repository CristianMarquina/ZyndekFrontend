import { useEffect, useRef, useState } from 'react';

interface MolViewerProps {
  pdbData?: string;
  plddtPerResidue?: number[];
  pdbId?: string;
  height?: number;
  style?: 'plddt' | 'spectrum' | 'chain';
}

export default function MolViewer({ pdbData, plddtPerResidue, pdbId, height = 400, style = 'plddt' }: MolViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!pdbData && !pdbId) return;

    let cancelled = false;

    const init = async () => {
      setLoading(true);
      setError(null);

      try {
        const $3Dmol = await import('3dmol');

        let data = pdbData || '';

        if (!data && pdbId) {
          const res = await fetch(`https://files.rcsb.org/download/${pdbId}.pdb`);
          if (!res.ok) throw new Error(`No se pudo cargar PDB ${pdbId}`);
          data = await res.text();
        }

        if (cancelled || !containerRef.current) return;

        if (viewerRef.current) {
          viewerRef.current.clear();
        }

        const viewer = $3Dmol.createViewer(containerRef.current!, {
          backgroundColor: '#f8fafc',
        });
        viewerRef.current = viewer;

        viewer.addModel(data, 'pdb');

        if (style === 'plddt' && plddtPerResidue && plddtPerResidue.length > 0) {
          const model = viewer.getModel(0);
          const atoms = model.selectedAtoms({});

          const getColor = (plddt: number): string => {
            if (plddt > 90) return '#0053d6';
            if (plddt > 70) return '#65cbf3';
            if (plddt > 50) return '#ffdb13';
            return '#ff7d45';
          };

          atoms.forEach((atom: any) => {
            const residueIdx = atom.resi - 1;
            if (residueIdx >= 0 && residueIdx < plddtPerResidue.length) {
              atom.color = getColor(plddtPerResidue[residueIdx]);
            }
          });

          viewer.setStyle({}, {
            cartoon: {
              colorfunc: (atom: any) => atom.color || '#cccccc',
            },
          });
        } else if (style === 'spectrum') {
          viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
        } else if (style === 'chain') {
          viewer.setStyle({}, { cartoon: { colorscheme: 'chain' } });
        } else {
          viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
        }

        viewer.zoomTo();
        viewer.render();
        viewer.spin('y', 0.5);
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Error al cargar la estructura');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    return () => {
      cancelled = true;
      if (viewerRef.current) {
        viewerRef.current.clear();
        viewerRef.current = null;
      }
    };
  }, [pdbData, plddtPerResidue, pdbId, style]);

  return (
    <div className="relative w-full rounded-lg border border-gray-100 overflow-hidden" style={{ height, position: 'relative' }}>
      <div ref={containerRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80">
          <div className="text-center">
            <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-400 mt-2">Cargando estructura 3D...</p>
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80">
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}
    </div>
  );
}
