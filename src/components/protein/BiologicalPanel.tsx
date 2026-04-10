import type { BiologicalData } from '../../types';
import { Shield, Droplets, Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface BiologicalPanelProps {
  data: BiologicalData;
}

function TrafficLight({ value, thresholdGood, thresholdBad, invert = false }: {
  value: number;
  thresholdGood: number;
  thresholdBad: number;
  invert?: boolean;
}) {
  let color = 'bg-green-500';
  if (invert) {
    if (value > thresholdBad) color = 'bg-red-500';
    else if (value > thresholdGood) color = 'bg-yellow-500';
  } else {
    if (value < thresholdBad) color = 'bg-red-500';
    else if (value < thresholdGood) color = 'bg-yellow-500';
  }
  return <span className={`w-3 h-3 rounded-full ${color}`} />;
}

export default function BiologicalPanel({ data }: BiologicalPanelProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-secondary mb-4">
        Datos biológicos — Salud de la proteína
      </h2>

      <div className="grid grid-cols-2 gap-4">
        {/* Solubility */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Droplets className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-medium text-gray-600">Solubilidad</span>
            <TrafficLight value={data.solubility_score} thresholdGood={50} thresholdBad={30} />
          </div>
          <p className="text-lg font-bold text-secondary">{data.solubility_score.toFixed(1)}/100</p>
          <p className="text-xs text-gray-400 capitalize">{data.solubility_prediction}</p>
        </div>

        {/* Stability */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-purple-500" />
            <span className="text-xs font-medium text-gray-600">Estabilidad</span>
            <TrafficLight value={data.instability_index} thresholdGood={40} thresholdBad={60} invert />
          </div>
          <p className="text-lg font-bold text-secondary">{data.instability_index.toFixed(1)}</p>
          <p className="text-xs text-gray-400 capitalize">{data.stability_status}</p>
        </div>

        {/* Toxicity */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-medium text-gray-600">Toxicidad</span>
            {data.toxicity_alerts.length > 0 ? (
              <span className="w-3 h-3 rounded-full bg-yellow-500" />
            ) : (
              <span className="w-3 h-3 rounded-full bg-green-500" />
            )}
          </div>
          {data.toxicity_alerts.length > 0 ? (
            <ul className="text-xs text-amber-700 mt-1 space-y-0.5">
              {data.toxicity_alerts.map((a, i) => (
                <li key={i}>⚠ {a}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Sin alertas
            </p>
          )}
        </div>

        {/* Allergenicity */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-red-500" />
            <span className="text-xs font-medium text-gray-600">Alergenicidad</span>
            {data.allergenicity_alerts.length > 0 ? (
              <span className="w-3 h-3 rounded-full bg-red-500" />
            ) : (
              <span className="w-3 h-3 rounded-full bg-green-500" />
            )}
          </div>
          {data.allergenicity_alerts.length > 0 ? (
            <ul className="text-xs text-red-700 mt-1 space-y-0.5">
              {data.allergenicity_alerts.map((a, i) => (
                <li key={i}>⚠ {a}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Sin alertas
            </p>
          )}
        </div>
      </div>

      {/* Secondary structure */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <h3 className="text-xs font-semibold text-gray-600 mb-3">Estructura secundaria predicha</h3>
        <div className="space-y-2">
          {[
            { label: 'α-Hélice', pct: data.secondary_structure_prediction.helix_percent, color: '#ef4444' },
            { label: 'β-Lámina', pct: data.secondary_structure_prediction.strand_percent, color: '#3b82f6' },
            { label: 'Coil / Loop', pct: data.secondary_structure_prediction.coil_percent, color: '#a3a3a3' },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="text-xs text-gray-600 w-20">{s.label}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-2.5">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                />
              </div>
              <span className="text-xs text-gray-500 w-12 text-right">{s.pct.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
