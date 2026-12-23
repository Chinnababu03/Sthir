import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Card, CardSubtitle, CardTitle } from '@/components/ui/card'
import { useSanctuary } from '@/store/SanctuaryContext'

export function LifeBalanceWidget() {
  const { meta } = useSanctuary()

  return (
    <Card className="col-span-12 lg:col-span-6">
      <CardTitle>Life Balance</CardTitle>
      <CardSubtitle>Body · Mind · Relationships · Growth (live)</CardSubtitle>

      <div className="mt-2 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={meta.lifeBalance} outerRadius="74%">
            <PolarGrid stroke="var(--color-cream-300)" />
            <PolarAngleAxis dataKey="area" tick={{ fill: 'var(--ink-muted)', fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-cream-50)',
                borderColor: 'var(--color-cream-300)',
                borderRadius: '14px',
                fontSize: '12px',
                color: 'var(--color-brown-700)',
              }}
            />
            <Radar
              name="Balance"
              dataKey="value"
              stroke="var(--accent-main)"
              fill="var(--accent-mid)"
              fillOpacity={0.45}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
