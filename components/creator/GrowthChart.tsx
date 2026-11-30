'use client'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { PLATFORMS, platformConf, fmtNum, type SnapshotDTO } from './config'

export default function GrowthChart({ snapshots }: { snapshots: SnapshotDTO[] }) {
  if (snapshots.length === 0) {
    return (
      <p style={{ fontSize: 13, color: '#6E6E76' }}>
        No follower history yet. Add a count below to start the growth chart.
      </p>
    )
  }

  const platforms = PLATFORMS.filter((p) => snapshots.some((s) => s.platform === p.id))
  const byDate = new Map<string, Record<string, number | string>>()
  for (const s of snapshots) {
    const key = s.date.slice(0, 10)
    if (!byDate.has(key)) byDate.set(key, { date: key })
    byDate.get(key)![s.platform] = s.followers
  }
  const data = Array.from(byDate.values()).sort((a, b) => String(a.date).localeCompare(String(b.date)))

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#6E6E76', fontSize: 11 }}
            tickFormatter={(d: string) => d.slice(5)}
            stroke="rgba(255,255,255,0.1)"
          />
          <YAxis tick={{ fill: '#6E6E76', fontSize: 11 }} tickFormatter={(v: number) => fmtNum(v)} stroke="rgba(255,255,255,0.1)" width={44} />
          <Tooltip
            contentStyle={{ background: '#1A1A1E', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
            labelStyle={{ color: '#9E9EA6' }}
            formatter={(v, name) => [fmtNum(Number(v)), platformConf(String(name)).label]}
          />
          <Legend formatter={(v) => <span style={{ color: '#9E9EA6', fontSize: 12 }}>{platformConf(String(v)).label}</span>} />
          {platforms.map((p) => (
            <Line
              key={p.id}
              type="monotone"
              dataKey={p.id}
              stroke={p.text}
              strokeWidth={2}
              dot={{ r: 2, fill: p.text }}
              connectNulls
              isAnimationActive
              animationDuration={900}
              animationEasing="ease-out"
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
