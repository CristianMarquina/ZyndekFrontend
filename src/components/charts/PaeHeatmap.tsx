import { useMemo, useRef, useState, useCallback } from 'react';

interface PaeHeatmapProps {
  paeMatrix: number[][];
}

export default function PaeHeatmap({ paeMatrix }: PaeHeatmapProps) {
  const canvasSize = 300;
  const imgRef = useRef<HTMLImageElement>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; rI: number; rJ: number; val: number } | null>(null);

  // Safe max that doesn't blow the stack on large matrices
  const maxVal = useMemo(() => {
    if (!paeMatrix || paeMatrix.length === 0) return 0;
    let m = 0;
    for (let i = 0; i < paeMatrix.length; i++) {
      for (let j = 0; j < paeMatrix[i].length; j++) {
        if (paeMatrix[i][j] > m) m = paeMatrix[i][j];
      }
    }
    return m;
  }, [paeMatrix]);

  const imageData = useMemo(() => {
    if (!paeMatrix || paeMatrix.length === 0) return null;

    const n = paeMatrix.length;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(n, n);

    const safeMax = Math.max(maxVal, 1);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = paeMatrix[i][j];
        const norm = val / safeMax;
        const idx = (i * n + j) * 4;

        // Blue (low PAE = good) to white to red (high PAE = bad)
        if (norm < 0.5) {
          const t = norm / 0.5;
          imgData.data[idx] = Math.round(25 + t * 230);
          imgData.data[idx + 1] = Math.round(100 + t * 155);
          imgData.data[idx + 2] = Math.round(200 - t * 50);
        } else {
          const t = (norm - 0.5) / 0.5;
          imgData.data[idx] = Math.round(255);
          imgData.data[idx + 1] = Math.round(255 - t * 180);
          imgData.data[idx + 2] = Math.round(150 - t * 150);
        }
        imgData.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL();
  }, [paeMatrix, maxVal]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLImageElement>) => {
    if (!imgRef.current || !paeMatrix || paeMatrix.length === 0) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const n = paeMatrix.length;
    const rJ = Math.floor((x / rect.width) * n);
    const rI = Math.floor((y / rect.height) * n);
    if (rI >= 0 && rI < n && rJ >= 0 && rJ < n) {
      setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, rI, rJ, val: paeMatrix[rI][rJ] });
    }
  }, [paeMatrix]);

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  if (!imageData) {
    return <div className="text-sm text-gray-400 text-center py-8">Matriz PAE no disponible</div>;
  }

  const getConfidenceLabel = (val: number) => {
    if (val < 5) return { text: 'Excelente', color: 'text-blue-600' };
    if (val < 10) return { text: 'Buena', color: 'text-cyan-600' };
    if (val < 20) return { text: 'Media', color: 'text-amber-600' };
    return { text: 'Baja', color: 'text-red-600' };
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <img
          ref={imgRef}
          src={imageData}
          alt="PAE Heatmap"
          className="rounded-lg border border-gray-200 cursor-crosshair"
          style={{
            width: canvasSize,
            height: canvasSize,
            imageRendering: 'pixelated',
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        <div className="absolute -left-6 top-1/2 -translate-y-1/2 -rotate-90 text-xs text-gray-400">
          Residuo alineado
        </div>
        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs text-gray-400">
          Residuo puntuado
        </div>

        {/* Interactive tooltip */}
        {tooltip && (
          <div
            className="absolute z-20 pointer-events-none bg-gray-900/95 backdrop-blur-sm text-white rounded-lg px-3 py-2 shadow-xl border border-gray-700/50"
            style={{
              left: Math.min(tooltip.x + 12, canvasSize - 140),
              top: Math.max(tooltip.y - 60, 0),
            }}
          >
            <p className="text-[10px] font-medium text-gray-300 mb-1">Par de residuos</p>
            <p className="text-xs font-bold">Res {tooltip.rI + 1} → Res {tooltip.rJ + 1}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold">{tooltip.val.toFixed(1)} Å</span>
              <span className={`text-[10px] font-medium ${getConfidenceLabel(tooltip.val).color}`}>
                {getConfidenceLabel(tooltip.val).text}
              </span>
            </div>
          </div>
        )}

        {/* Axis ticks */}
        <div className="absolute top-0 left-0 right-0 flex justify-between pointer-events-none px-0.5" style={{ transform: 'translateY(-14px)' }}>
          <span className="text-[8px] text-gray-400">1</span>
          <span className="text-[8px] text-gray-400">{Math.round(paeMatrix.length / 2)}</span>
          <span className="text-[8px] text-gray-400">{paeMatrix.length}</span>
        </div>
        <div className="absolute top-0 bottom-0 left-0 flex flex-col justify-between pointer-events-none py-0.5" style={{ transform: 'translateX(-14px)' }}>
          <span className="text-[8px] text-gray-400">1</span>
          <span className="text-[8px] text-gray-400">{Math.round(paeMatrix.length / 2)}</span>
          <span className="text-[8px] text-gray-400">{paeMatrix.length}</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-8 text-xs text-gray-500">
        <span>0 Å (alta confianza)</span>
        <div className="w-32 h-3 rounded-full" style={{
          background: 'linear-gradient(to right, #1964c8, #ffffff, #ff4b00)',
        }} />
        <span>{maxVal.toFixed(0)} Å (baja confianza)</span>
      </div>

      <p className="text-xs text-gray-400 mt-2 text-center max-w-xs">
        Pasa el cursor sobre la matriz para ver el error de alineación entre pares de residuos. Bloques azules = dominios bien definidos.
      </p>
    </div>
  );
}
