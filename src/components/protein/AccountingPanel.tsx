import type { JobAccountingResponse } from '../../types';
import { Cpu, Clock, Gauge, HardDrive } from 'lucide-react';

interface AccountingPanelProps {
  data: JobAccountingResponse;
}

function EfficiencyBar({ label, value, icon: Icon }: { label: string; value: number; icon: any }) {
  const color = value > 80 ? 'bg-green-500' : value > 50 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="flex items-center gap-1.5 text-gray-600">
          <Icon className="w-3.5 h-3.5" /> {label}
        </span>
        <span className="font-medium text-gray-700">{value.toFixed(1)}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function AccountingPanel({ data }: AccountingPanelProps) {
  const acc = data.accounting;
  const seq = data.sequence_properties;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-sm font-semibold text-secondary mb-4">
        Contabilidad HPC — Recursos utilizados
      </h2>

      {/* Resource usage */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 bg-blue-50 rounded-lg text-center">
          <Cpu className="w-5 h-5 text-blue-600 mx-auto mb-1" />
          <p className="text-lg font-bold text-blue-700">{acc.cpu_hours.toFixed(4)}</p>
          <p className="text-xs text-blue-500">CPU-hours</p>
        </div>
        <div className="p-3 bg-purple-50 rounded-lg text-center">
          <Gauge className="w-5 h-5 text-purple-600 mx-auto mb-1" />
          <p className="text-lg font-bold text-purple-700">{acc.gpu_hours.toFixed(4)}</p>
          <p className="text-xs text-purple-500">GPU-hours</p>
        </div>
        <div className="p-3 bg-green-50 rounded-lg text-center">
          <HardDrive className="w-5 h-5 text-green-600 mx-auto mb-1" />
          <p className="text-lg font-bold text-green-700">{acc.memory_gb_hours.toFixed(3)}</p>
          <p className="text-xs text-green-500">Memoria GB·h</p>
        </div>
        <div className="p-3 bg-amber-50 rounded-lg text-center">
          <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
          <p className="text-lg font-bold text-amber-700">{acc.total_wall_time_seconds}s</p>
          <p className="text-xs text-amber-500">Tiempo real</p>
        </div>
      </div>

      {/* Efficiency */}
      <h3 className="text-xs font-semibold text-gray-600 mb-3">Eficiencia de recursos</h3>
      <div className="space-y-3 mb-4">
        <EfficiencyBar label="CPU" value={acc.cpu_efficiency_percent} icon={Cpu} />
        <EfficiencyBar label="Memoria" value={acc.memory_efficiency_percent} icon={HardDrive} />
        <EfficiencyBar label="GPU" value={acc.gpu_efficiency_percent} icon={Gauge} />
      </div>

      {/* Sequence properties */}
      <div className="pt-4 border-t border-gray-100">
        <h3 className="text-xs font-semibold text-gray-600 mb-2">Propiedades de la secuencia</h3>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">{seq.length}</p>
            <p className="text-gray-400">Longitud</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">{seq.molecular_weight_kda} kDa</p>
            <p className="text-gray-400">Peso mol.</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">{seq.aromatic_residues}</p>
            <p className="text-gray-400">Aromáticos</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">+{seq.positive_charges}</p>
            <p className="text-gray-400">Cargas +</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">-{seq.negative_charges}</p>
            <p className="text-gray-400">Cargas -</p>
          </div>
          <div className="text-center p-2 bg-gray-50 rounded">
            <p className="font-bold text-gray-700">{seq.cysteine_residues}</p>
            <p className="text-gray-400">Cisteínas</p>
          </div>
        </div>
      </div>
    </div>
  );
}
