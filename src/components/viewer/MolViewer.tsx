import { useEffect, useRef, useState, useCallback } from 'react';
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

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
  const [spinning, setSpinning] = useState(true);

  const toggleSpin = useCallback(() => {
    if (!viewerRef.current) return;
    if (spinning) {
      viewerRef.current.spin(false);
    } else {
      viewerRef.current.spin('y', 0.4);
    }
    setSpinning(!spinning);
  }, [spinning]);

  const resetView = useCallback(() => {
    if (!viewerRef.current) return;
    viewerRef.current.zoomTo();
    viewerRef.current.render();
  }, []);

  const zoomIn = useCallback(() => {
    if (!viewerRef.current) return;
    viewerRef.current.zoom(1.3);
    viewerRef.current.render();
  }, []);

  const zoomOut = useCallback(() => {
    if (!viewerRef.current) return;
    viewerRef.current.zoom(0.7);
    viewerRef.current.render();
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!pdbData && !pdbId) return;

    let cancelled = false;

    const init = async () => {
      setLoading(true);
      setError(null);

      try {
        // Wait until container has actual dimensions to avoid WebGL framebuffer errors
        if (containerRef.current && (containerRef.current.clientWidth === 0 || containerRef.current.clientHeight === 0)) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (cancelled || !containerRef.current || containerRef.current.clientWidth === 0) return;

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

        // Strip CRYST1/SCALE/ORIGX records that trigger broken symmetry handling in 3Dmol.js
        data = data.split('\n').filter((line: string) =>
          !line.startsWith('CRYST1') &&
          !line.startsWith('SCALE') &&
          !line.startsWith('ORIGX') &&
          !line.startsWith('MTRIX')
        ).join('\n');

        const viewer = $3Dmol.createViewer(containerRef.current!, {
          backgroundColor: '#ffffff',
          antialias: true,
          disableFog: true,
        });
        viewerRef.current = viewer;

        viewer.addModel(data, data.trimStart().startsWith('data_') ? 'cif' : 'pdb');

        if (style === 'plddt' && plddtPerResidue && plddtPerResidue.length > 0) {
          const getColor = (plddt: number): string => {
            if (plddt > 90) return '#0053d6';
            if (plddt > 70) return '#65cbf3';
            if (plddt > 50) return '#ffdb13';
            return '#ff7d45';
          };

          // Build a residue→color map to avoid colorfunc (which can crash on symmetries)
          const colorMap: Record<number, string> = {};
          plddtPerResidue.forEach((plddt, i) => {
            colorMap[i + 1] = getColor(plddt);
          });

          viewer.setStyle({}, {
            cartoon: {
              colorscheme: { prop: 'resi', map: colorMap },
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
        viewer.spin('y', 0.4);
        setSpinning(true);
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
        viewerRef.current.spin(false);
        viewerRef.current.clear();
        viewerRef.current = null;
      }
    };
  }, [pdbData, plddtPerResidue, pdbId, style]);

  return (
    <div className="relative w-full rounded-xl border border-gray-200/60 overflow-hidden bg-gradient-to-b from-gray-50 to-white group" style={{ height: height || '100%', minHeight: height || 400, position: 'relative' }}>
      <div ref={containerRef} className="w-full h-full" />
      
      {/* pLDDT Legend overlay - only show when we have pLDDT data */}
      {plddtPerResidue && plddtPerResidue.length > 0 && !loading && !error && (
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/60 shadow-lg px-3 py-2.5 pointer-events-none">
          <p className="text-[9px] font-bold text-gray-600 uppercase tracking-wider mb-1.5">pLDDT Confianza</p>
          <div className="space-y-1">
            {[
              { color: '#0053d6', label: 'Alta', range: '>90' },
              { color: '#65cbf3', label: 'Buena', range: '70-90' },
              { color: '#ffdb13', label: 'Media', range: '50-70' },
              { color: '#ff7d45', label: 'Baja', range: '<50' },
            ].map((item) => (
              <div key={item.color} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0 shadow-sm" style={{ backgroundColor: item.color }} />
                <span className="text-[10px] text-gray-600">{item.label}</span>
                <span className="text-[9px] text-gray-400 ml-auto">{item.range}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Viewer controls */}
      {!loading && !error && (
        <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={toggleSpin} className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/60 shadow-sm hover:bg-gray-50 transition-colors" title={spinning ? 'Pausar rotación' : 'Reanudar rotación'}>
            {spinning ? <Pause className="w-3.5 h-3.5 text-gray-600" /> : <Play className="w-3.5 h-3.5 text-gray-600" />}
          </button>
          <button onClick={zoomIn} className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/60 shadow-sm hover:bg-gray-50 transition-colors" title="Acercar">
            <ZoomIn className="w-3.5 h-3.5 text-gray-600" />
          </button>
          <button onClick={zoomOut} className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/60 shadow-sm hover:bg-gray-50 transition-colors" title="Alejar">
            <ZoomOut className="w-3.5 h-3.5 text-gray-600" />
          </button>
          <button onClick={resetView} className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/60 shadow-sm hover:bg-gray-50 transition-colors" title="Restablecer vista">
            <RotateCcw className="w-3.5 h-3.5 text-gray-600" />
          </button>
        </div>
      )}

      {/* Controls hint */}
      {!loading && !error && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <p className="text-[9px] text-white">Arrastra para rotar · Scroll para zoom · Click derecho para mover</p>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-gray-500 mt-3 font-medium">Cargando estructura 3D...</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Renderizando modelo molecular</p>
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80">
          <div className="text-center">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-2">
              <span className="text-red-500 text-lg">!</span>
            </div>
            <p className="text-xs text-red-500 font-medium">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
