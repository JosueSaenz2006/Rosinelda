'use client'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatUSD } from '@/lib/money'

export function SalesChart({ data }: { data: { label: string; cents: number; count: number }[] }) {
  const rows = data.map((d) => ({ ...d, usd: d.cents / 100 }))
  return (
    <div className="h-64 w-full" role="img" aria-label="Ventas por período">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#61340E14" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#875C38', fontSize: 12 }} interval="preserveStartEnd" minTickGap={8} />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: '#875C38', fontSize: 12 }} tickFormatter={(v: number) => `$${v}`} />
          <Tooltip
            cursor={{ fill: '#D9C09033' }}
            contentStyle={{ borderRadius: 12, border: '1px solid #61340E1a', fontSize: 13 }}
            formatter={(_v, _n, item) => [`${formatUSD(item.payload.cents)} · ${item.payload.count} ventas`, 'Ventas']}
            labelStyle={{ color: '#61340E', fontWeight: 600 }}
          />
          <Bar dataKey="usd" fill="#61340E" radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
