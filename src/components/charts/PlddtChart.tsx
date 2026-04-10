import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface PlddtChartProps {
  plddtPerResidue: number[];
}

export default function PlddtChart({ plddtPerResidue }: PlddtChartProps) {
  const data = plddtPerResidue.map((val, i) => ({
    residue: i + 1,
    plddt: val,
  }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis
          dataKey="residue"
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          label={{ value: 'Residuo', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#94a3b8' }}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          label={{ value: 'pLDDT', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#94a3b8' }}
        />
        <Tooltip
          formatter={(value: unknown) => [`${Number(value).toFixed(1)}`, 'pLDDT']}
          labelFormatter={(label) => `Residuo ${label}`}
          contentStyle={{ borderRadius: 8, fontSize: 12, border: '1px solid #e2e8f0' }}
        />
        <ReferenceLine y={90} stroke="#0053d6" strokeDasharray="3 3" strokeOpacity={0.5} />
        <ReferenceLine y={70} stroke="#65cbf3" strokeDasharray="3 3" strokeOpacity={0.5} />
        <ReferenceLine y={50} stroke="#ffdb13" strokeDasharray="3 3" strokeOpacity={0.5} />
        <defs>
          <linearGradient id="plddtGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#2563eb" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="plddt"
          stroke="#2563eb"
          strokeWidth={1.5}
          fill="url(#plddtGradient)"
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
