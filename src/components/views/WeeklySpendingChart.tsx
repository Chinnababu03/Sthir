import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '@/lib/format'

interface WeeklySpendingChartProps {
  data: { week: string; amount: number }[]
}

export function WeeklySpendingChart({ data }: WeeklySpendingChartProps) {
  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <XAxis
            dataKey="week"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: 'var(--ink-muted)' }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(120,124,134,0.08)' }}
            formatter={(value) => formatINR(Number(value ?? 0))}
            contentStyle={{
              backgroundColor: 'var(--color-cream-50)',
              borderColor: 'var(--color-cream-300)',
              borderRadius: '14px',
              fontSize: '12px',
              color: 'var(--color-brown-700)',
            }}
          />
          <Bar dataKey="amount" fill="var(--pill-active-bg)" radius={[8, 8, 4, 4]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
