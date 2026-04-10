import { useMemo } from 'react';

interface PaeHeatmapProps {
  paeMatrix: number[][];
}

export default function PaeHeatmap({ paeMatrix }: PaeHeatmapProps) {
  const canvasSize = 300;

  const imageData = useMemo(() => {
    if (!paeMatrix || paeMatrix.length === 0) return null;

    const n = paeMatrix.length;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(n, n);

    const maxVal = Math.max(...paeMatrix.flat());

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = paeMatrix[i][j];
        const norm = val / Math.max(maxVal, 1);
        const idx = (i * n + j) * 4;

        // Blue (low PAE = good) to white to red (high PAE = bad)
        if (norm < 0.5) {
          const t = norm / 0.5;
          imgData.data[idx] = Math.round(25 + t * 230);     // R
          imgData.data[idx + 1] = Math.round(100 + t * 155); // G
          imgData.data[idx + 2] = Math.round(200 - t * 50);  // B
        } else {
          const t = (norm - 0.5) / 0.5;
          imgData.data[idx] = Math.round(255);               // R
          imgData.data[idx + 1] = Math.round(255 - t * 180); // G
          imgData.data[idx + 2] = Math.round(150 - t * 150); // B
        }
        imgData.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL();
  }, [paeMatrix]);

  if (!imageData) {
    return <div className="text-sm text-gray-400 text-center py-8">Matriz PAE no disponible</div>;
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <img
          src={imageData}
          alt="PAE Heatmap"
          className="rounded-lg border border-gray-200"
          style={{
            width: canvasSize,
            height: canvasSize,
            imageRendering: 'pixelated',
          }}
        />
        <div className="absolute -left-6 top-1/2 -translate-y-1/2 -rotate-90 text-xs text-gray-400">
          Residuo alineado
        </div>
        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs text-gray-400">
          Residuo puntuado
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-8 text-xs text-gray-500">
        <span>0 Å (alta confianza)</span>
        <div className="w-32 h-3 rounded-full" style={{
          background: 'linear-gradient(to right, #1964c8, #ffffff, #ff4b00)',
        }} />
        <span>{Math.max(...paeMatrix.flat()).toFixed(0)} Å (baja confianza)</span>
      </div>

      <p className="text-xs text-gray-400 mt-2 text-center max-w-xs">
        Bloques azules indican dominios bien definidos. Colores cálidos entre dominios sugieren flexibilidad.
      </p>
    </div>
  );
}
