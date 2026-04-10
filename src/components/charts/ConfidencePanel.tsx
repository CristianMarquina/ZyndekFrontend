import type { Confidence } from '../../types';
import { getPlddtColor, getPlddtLabel } from '../../utils';
import { Info } from 'lucide-react';

interface ConfidencePanelProps {
  confidence: Confidence;
}

const ranges = [
  { key: 'very_high', label: 'Muy alta (>90)', color: '#0053d6', desc: 'Estructura casi segura' },
  { key: 'high', label: 'Alta (70-90)', color: '#65cbf3', desc: 'Generalmente correcta' },
  { key: 'medium', label: 'Media (50-70)', color: '#ffdb13', desc: 'Tomar con cautela' },
  { key: 'low', label: 'Baja (<50)', color: '#ff7d45', desc: 'Probablemente desordenada' },
] as const;

export default function ConfidencePanel({ confidence }: ConfidencePanelProps) {
  const total = Object.values(confidence.plddt_histogram).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-secondary mb-4 flex items-center gap-2">
        Confianza del modelo
        <span className="text-xs font-normal text-gray-400">(pLDDT)</span>
      </h2>

      {/* Mean pLDDT */}
      <div className="flex items-center gap-4 mb-6 p-4 rounded-lg bg-gray-50">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg"
          style={{ backgroundColor: getPlddtColor(confidence.plddt_mean) }}
        >
          {confidence.plddt_mean.toFixed(0)}
        </div>
        <div>
          <p className="font-semibold text-secondary">
            pLDDT medio: {confidence.plddt_mean.toFixed(1)}
          </p>
          <p className="text-sm text-gray-500">
            Confianza {getPlddtLabel(confidence.plddt_mean).toLowerCase()} · PAE medio: {confidence.mean_pae.toFixed(1)} Å
          </p>
        </div>
      </div>

      {/* Histogram bars */}
      <div className="space-y-3">
        {ranges.map((r) => {
          const count = confidence.plddt_histogram[r.key];
          const pct = total > 0 ? (count / total) * 100 : 0;
          return (
            <div key={r.key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  <span className="text-gray-600">{r.label}</span>
                </span>
                <span className="text-gray-500">
                  {count} residuos ({pct.toFixed(0)}%)
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: r.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tip */}
      {confidence.plddt_mean > 70 ? (
        <div className="mt-4 p-3 bg-green-50 rounded-lg text-xs text-green-700 flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>pLDDT &gt; 70: la estructura global es fiable para análisis.</span>
        </div>
      ) : (
        <div className="mt-4 p-3 bg-amber-50 rounded-lg text-xs text-amber-700 flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>pLDDT &lt; 70: la estructura tiene regiones de baja confianza. Las zonas naranjas pueden ser regiones intrínsecamente desordenadas.</span>
        </div>
      )}
    </div>
  );
}
