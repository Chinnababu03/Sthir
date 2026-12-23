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
            <PolarGrid stroke="#ece0cd" />
            <PolarAngleAxis dataKey="area" tick={{ fill: '#6b5544', fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fdfbf7',
                borderColor: '#ece0cd',
                borderRadius: '14px',
                fontSize: '12px',
                color: '#4f3f33',
              }}
            />
            <Radar
              name="Balance"
              dataKey="value"
              stroke="#7f9a6a"
              fill="#9caf88"
              fillOpacity={0.45}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
