'use client'
import { useMemo, useState } from 'react'
import {
  PLATFORMS, platformConf, engagementRate, fmtNum,
  type SocialPostDTO, type SnapshotDTO, type IdeaDTO, type ProfileDTO,
} from './config'
import GrowthChart from './GrowthChart'
import ContentLog from './ContentLog'
import IdeaBox from './IdeaBox'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CreatorStudio({
  userId, initialPosts, initialSnapshots, initialIdeas, initialProfile,
}: {
  userId: string
  initialPosts: SocialPostDTO[]
  initialSnapshots: SnapshotDTO[]
  initialIdeas: IdeaDTO[]
  initialProfile: ProfileDTO | null
}) {
  const [posts, setPosts] = useState<SocialPostDTO[]>(initialPosts)
  const [snapshots, setSnapshots] = useState<SnapshotDTO[]>(initialSnapshots)

  // Follower logging form
  const [fPlatform, setFPlatform] = useState('tiktok')
  const [fCount, setFCount] = useState('')
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10))
  const [savingF, setSavingF] = useState(false)

  const overview = useMemo(() => {
    return PLATFORMS.map((p) => {
      const snaps = snapshots.filter((s) => s.platform === p.id).sort((a, b) => a.date.localeCompare(b.date))
      const pPosts = posts.filter((x) => x.platform === p.id)
      if (snaps.length === 0 && pPosts.length === 0) return null
      const followers = snaps.length ? snaps[snaps.length - 1].followers : null
      const growth = snaps.length >= 2 ? snaps[snaps.length - 1].followers - snaps[0].followers : null
      const totalViews = pPosts.reduce((s, x) => s + x.views, 0)
      const avgEng = pPosts.length ? pPosts.reduce((s, x) => s + engagementRate(x), 0) / pPosts.length : 0
      return { conf: p, followers, growth, posts: pPosts.length, totalViews, avgEng }
    }).filter(Boolean) as Array<{ conf: typeof PLATFORMS[number]; followers: number | null; growth: number | null; posts: number; totalViews: number; avgEng: number }>
  }, [snapshots, posts])

  const bestPost = useMemo(() => (posts.length ? [...posts].sort((a, b) => b.views - a.views)[0] : null), [posts])

  async function logFollowers() {
    const n = parseInt(fCount, 10)
    if (!Number.isFinite(n)) return
    setSavingF(true)
    try {
      const res = await fetch('/api/creator/followers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, platform: fPlatform, followers: n, date: fDate }),
      })
      const json = await res.json()
      if (res.ok && json.snapshot) {
        const snap = json.snapshot as SnapshotDTO
        setSnapshots((prev) => {
          const without = prev.filter((s) => s.id !== snap.id && !(s.platform === snap.platform && s.date.slice(0, 10) === snap.date.slice(0, 10)))
          return [...without, snap].sort((a, b) => a.date.localeCompare(b.date))
        })
        setFCount('')
      }
    } finally {
      setSavingF(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#F5F5F7', letterSpacing: '-0.02em' }}>Creator Studio</h1>
        <p style={{ color: '#9E9EA6', fontSize: 14, marginTop: 6, maxWidth: 680 }}>
          Track how your content performs and how you’re growing across platforms — and spin up fresh, original ideas when you’re stuck.
        </p>
      </div>

      {/* OVERVIEW */}
      <Card>
        <SectionTitle title="Overview" />
        {overview.length === 0 ? (
          <p style={{ fontSize: 13, color: '#6E6E76' }}>Log a follower count or a post below and your platform stats appear here.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            {overview.map((o) => (
              <div key={o.conf.id} style={{ padding: 14, borderRadius: 12, border: `1px solid ${o.conf.border}`, background: o.conf.bg }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: o.conf.text }}>{o.conf.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#F5F5F7', marginTop: 6 }}>
                  {o.followers != null ? fmtNum(o.followers) : '—'}
                  <span style={{ fontSize: 11, color: '#9E9EA6', fontWeight: 500 }}> followers</span>
                </div>
                {o.growth != null && (
                  <div style={{ fontSize: 11.5, color: o.growth >= 0 ? '#64f0aa' : '#ff8263', marginTop: 2 }}>
                    {o.growth >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(o.growth))} tracked
                  </div>
                )}
                <div style={{ fontSize: 11.5, color: '#9E9EA6', marginTop: 8 }}>
                  {o.posts} posts · {fmtNum(o.totalViews)} views · {(o.avgEng * 100).toFixed(1)}% eng
                </div>
              </div>
            ))}
          </div>
        )}
        {bestPost && (
          <div style={{ marginTop: 12, fontSize: 12.5, color: '#9E9EA6' }}>
            🏆 Best post: <b style={{ color: '#EEEEF2' }}>{bestPost.title || bestPost.topic || '(untitled)'}</b>{' '}
            <span style={{ color: platformConf(bestPost.platform).text }}>{platformConf(bestPost.platform).label}</span> · {fmtNum(bestPost.views)} views
          </div>
        )}
      </Card>

      {/* IDEAS */}
      <Card>
        <SectionTitle title="Content ideas" sub="Out of ideas? Generate a fresh batch, keep the good ones, expand any into a brief." />
        <IdeaBox userId={userId} initialIdeas={initialIdeas} niche={initialProfile?.niche ?? null} platforms={initialProfile?.platforms ?? null} />
      </Card>

      {/* GROWTH */}
      <Card>
        <SectionTitle title="Follower growth" />
        <GrowthChart snapshots={snapshots} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap', marginTop: 12 }}>
          <label style={{ fontSize: 10.5, color: '#9E9EA6' }}>Platform
            <select value={fPlatform} onChange={(e) => setFPlatform(e.target.value)} style={{ ...inp, cursor: 'pointer', display: 'block', marginTop: 4 }}>
              {PLATFORMS.map((p) => <option key={p.id} value={p.id} style={{ background: '#1A1A1E' }}>{p.label}</option>)}
            </select>
          </label>
          <label style={{ fontSize: 10.5, color: '#9E9EA6' }}>Followers
            <input inputMode="numeric" value={fCount} onChange={(e) => setFCount(e.target.value)} placeholder="e.g. 12400" style={{ ...inp, display: 'block', marginTop: 4, width: 120 }} />
          </label>
          <label style={{ fontSize: 10.5, color: '#9E9EA6' }}>Date
            <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} style={{ ...inp, display: 'block', marginTop: 4 }} />
          </label>
          <button onClick={logFollowers} disabled={savingF || !fCount} style={{ padding: '7px 13px', borderRadius: 9, fontSize: 13, cursor: 'pointer', border: '1px solid rgba(100,240,170,0.35)', background: 'rgba(100,240,170,0.1)', color: '#64f0aa' }}>
            {savingF ? 'Saving…' : 'Log count'}
          </button>
        </div>
      </Card>

      {/* CONTENT LOG */}
      <Card>
        <SectionTitle title="Content log" sub="Log each post with its numbers to build up your history." />
        <ContentLog userId={userId} posts={posts} setPosts={setPosts} />
      </Card>

      {/* WHAT WORKS */}
      <Card>
        <SectionTitle title="What works" sub="Patterns from your logged posts (needs a few posts to be meaningful)." />
        <WhatWorks posts={posts} />
      </Card>
    </div>
  )
}

function WhatWorks({ posts }: { posts: SocialPostDTO[] }) {
  const byFormat = groupAvg(posts, (p) => p.format || '—')
  const byTopic = groupAvg(posts.filter((p) => p.topic), (p) => p.topic!.toLowerCase())
  const byDay = groupAvg(posts, (p) => WEEKDAYS[new Date(p.publishedAt).getUTCDay()])

  if (posts.length < 3) {
    return <p style={{ fontSize: 13, color: '#6E6E76' }}>Log at least 3 posts and this fills with your best formats, topics and posting days.</p>
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
      <Ranked title="Best formats" rows={byFormat} />
      <Ranked title="Best topics" rows={byTopic} />
      <Ranked title="Best days to post" rows={byDay} />
    </div>
  )
}

function groupAvg(posts: SocialPostDTO[], keyOf: (p: SocialPostDTO) => string) {
  const m = new Map<string, { views: number; eng: number; n: number }>()
  for (const p of posts) {
    const k = keyOf(p)
    const cur = m.get(k) ?? { views: 0, eng: 0, n: 0 }
    cur.views += p.views
    cur.eng += engagementRate(p)
    cur.n += 1
    m.set(k, cur)
  }
  return Array.from(m.entries())
    .map(([k, v]) => ({ key: k, avgViews: v.views / v.n, avgEng: v.eng / v.n, n: v.n }))
    .sort((a, b) => b.avgViews - a.avgViews)
    .slice(0, 5)
}

function Ranked({ title, rows }: { title: string; rows: Array<{ key: string; avgViews: number; avgEng: number; n: number }> }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: '#6E6E76', marginBottom: 8 }}>{title}</div>
      {rows.length === 0 ? <div style={{ fontSize: 12, color: '#52525A' }}>—</div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {rows.map((r) => (
            <div key={r.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
              <span style={{ color: '#EEEEF2', textTransform: 'capitalize', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.key} <span style={{ color: '#52525A' }}>×{r.n}</span></span>
              <span style={{ color: '#9E9EA6', flexShrink: 0 }}>{fmtNum(r.avgViews)} · {(r.avgEng * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <section style={{ background: 'var(--bg-card, #1A1A1E)', border: '1px solid var(--border, rgba(255,255,255,0.07))', borderRadius: 16, padding: 18 }}>{children}</section>
}

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <span style={{ fontSize: 16, fontWeight: 700, color: '#F5F5F7' }}>{title}</span>
      {sub && <p style={{ color: '#9E9EA6', fontSize: 13, marginTop: 4 }}>{sub}</p>}
    </div>
  )
}

const inp: React.CSSProperties = {
  fontSize: 13, padding: '6px 9px', borderRadius: 8,
  background: 'var(--bg-inset, rgba(255,255,255,0.03))', color: '#EEEEF2', border: '1px solid var(--border, rgba(255,255,255,0.1))',
}
