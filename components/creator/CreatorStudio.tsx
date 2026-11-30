'use client'
import { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, Sparkles, TrendingUp, ClipboardList, Trophy, Clapperboard } from 'lucide-react'
import {
  PLATFORMS, CORE_PLATFORMS, platformConf, engagementRate, fmtNum,
  type SocialPostDTO, type SnapshotDTO, type IdeaDTO, type ProfileDTO, type PlatformConf,
} from './config'
import PlatformIcon, { hasPlatformIcon } from './PlatformIcon'
import GrowthChart from './GrowthChart'
import ContentLog from './ContentLog'
import IdeaBox from './IdeaBox'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Tone { text: string; bg: string; border: string; glow: string }
const TONES: Record<string, Tone> = {
  blue: { text: '#61adff', bg: 'rgba(97,173,255,0.12)', border: 'rgba(97,173,255,0.28)', glow: 'rgba(97,173,255,0.4)' },
  purple: { text: '#a085ff', bg: 'rgba(160,133,255,0.12)', border: 'rgba(160,133,255,0.28)', glow: 'rgba(160,133,255,0.4)' },
  mint: { text: '#64f0aa', bg: 'rgba(100,240,170,0.11)', border: 'rgba(100,240,170,0.28)', glow: 'rgba(100,240,170,0.4)' },
  peach: { text: '#ff8f53', bg: 'rgba(255,143,83,0.11)', border: 'rgba(255,143,83,0.28)', glow: 'rgba(255,143,83,0.4)' },
  amber: { text: '#ffc648', bg: 'rgba(255,198,72,0.11)', border: 'rgba(255,198,72,0.28)', glow: 'rgba(255,198,72,0.4)' },
}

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

  const [fPlatform, setFPlatform] = useState('tiktok')
  const [fCount, setFCount] = useState('')
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10))
  const [savingF, setSavingF] = useState(false)

  const perPlatform = useMemo(() => {
    const map = new Map<string, { followers: number | null; growth: number | null; posts: number; totalViews: number; avgEng: number }>()
    for (const p of PLATFORMS) {
      const snaps = snapshots.filter((s) => s.platform === p.id).sort((a, b) => a.date.localeCompare(b.date))
      const pPosts = posts.filter((x) => x.platform === p.id)
      map.set(p.id, {
        followers: snaps.length ? snaps[snaps.length - 1].followers : null,
        growth: snaps.length >= 2 ? snaps[snaps.length - 1].followers - snaps[0].followers : null,
        posts: pPosts.length,
        totalViews: pPosts.reduce((s, x) => s + x.views, 0),
        avgEng: pPosts.length ? pPosts.reduce((s, x) => s + engagementRate(x), 0) / pPosts.length : 0,
      })
    }
    return map
  }, [snapshots, posts])

  const tiles = CORE_PLATFORMS.concat(PLATFORMS.filter((p) => p.id === 'other' && (perPlatform.get('other')?.posts || perPlatform.get('other')?.followers)))
  const totalFollowers = CORE_PLATFORMS.reduce((s, p) => s + (perPlatform.get(p.id)?.followers ?? 0), 0)
  const totalViews = posts.reduce((s, p) => s + p.views, 0)
  const bestPost = useMemo(() => (posts.length ? [...posts].sort((a, b) => b.views - a.views)[0] : null), [posts])

  async function logFollowers() {
    const n = parseInt(fCount, 10)
    if (!Number.isFinite(n)) return
    setSavingF(true)
    try {
      const res = await fetch('/api/creator/followers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        .cr-rise { animation: fadeSlideUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .cr-tile { transition: transform .2s cubic-bezier(0.22,1,0.36,1), box-shadow .2s ease, border-color .2s ease; }
        .cr-tile:hover { transform: translateY(-4px); }
        .cr-cta { transition: transform .14s ease, box-shadow .2s ease, background .15s ease, border-color .15s ease; }
        .cr-cta:hover { transform: translateY(-1px); }
        .cr-cta:active { transform: translateY(0) scale(0.98); }
        .cr-bar > span { transform: scaleX(0); transform-origin: left; animation: progressGrow 0.9s cubic-bezier(0.22,1,0.36,1) 0.15s both; }
        .cr-bento { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr); gap: 18px; align-items: start; }
        .cr-stack { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
        @media (max-width: 940px) { .cr-bento { grid-template-columns: 1fr; } }
        @media (prefers-reduced-motion: reduce) {
          .cr-rise, .cr-bar > span { animation: none; }
          .cr-tile { transition: none; }
        }
      `}</style>

      {/* HERO */}
      <div className="cr-rise" style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, padding: '22px 22px 20px', border: '1px solid var(--border, rgba(255,255,255,0.08))', background: 'linear-gradient(135deg, rgba(160,133,255,0.10), rgba(255,86,123,0.06) 45%, rgba(97,173,255,0.08))' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 140% at 0% 0%, rgba(160,133,255,0.18), transparent 50%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 42, height: 42, borderRadius: 13, display: 'grid', placeItems: 'center', color: '#fff', background: 'linear-gradient(135deg, #a085ff, #ff567b)', boxShadow: '0 6px 20px -8px rgba(160,133,255,0.8)' }}>
              <Clapperboard size={22} strokeWidth={1.8} />
            </span>
            <div>
              <h1 className="hero-enter" style={{ fontSize: 24, fontWeight: 800, color: '#F7F7FA', letterSpacing: '-0.02em' }}>Creator Studio</h1>
              <p style={{ color: '#B6B6BE', fontSize: 13.5, marginTop: 2 }}>Track your performance & growth — and spin up fresh, original ideas when you’re stuck.</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <StatPill label="Total followers" value={totalFollowers} dashIfZero tone={TONES.mint} />
            <StatPill label="Total views" value={totalViews} dashIfZero tone={TONES.blue} />
            <StatPill label="Posts logged" value={posts.length} tone={TONES.peach} />
            <StatPill label="Saved ideas" value={initialIdeas.length} tone={TONES.purple} />
          </div>
        </div>
      </div>

      {/* OVERVIEW */}
      <SectionCard tone={TONES.blue} icon={<LayoutGrid size={17} strokeWidth={1.9} />} delay={1} title="Overview" sub="Your platforms at a glance. Log a follower count or a post and these light up.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          {tiles.map((p, i) => <PlatformTile key={p.id} conf={p} data={perPlatform.get(p.id)!} index={i} />)}
        </div>
        {bestPost && (
          <div style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#9E9EA6', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,198,72,0.07)', border: '1px solid rgba(255,198,72,0.18)' }}>
            <Trophy size={14} color="#ffc648" />
            Best post: <b style={{ color: '#EEEEF2' }}>{bestPost.title || bestPost.topic || '(untitled)'}</b>
            <span style={{ color: platformConf(bestPost.platform).text }}>{platformConf(bestPost.platform).label}</span> · {fmtNum(bestPost.views)} views
          </div>
        )}
      </SectionCard>

      {/* BENTO — interactive (wide, left) + analytics (compact, right) */}
      <div className="cr-bento">
        <div className="cr-stack">
          {/* IDEAS */}
          <SectionCard tone={TONES.purple} icon={<Sparkles size={17} strokeWidth={1.9} />} delay={2} title="Content ideas" sub="Out of ideas? Generate a fresh, original batch — keep the good ones, expand any into a brief.">
            <IdeaBox userId={userId} initialIdeas={initialIdeas} niche={initialProfile?.niche ?? null} platforms={initialProfile?.platforms ?? null} />
          </SectionCard>

          {/* CONTENT LOG */}
          <SectionCard tone={TONES.peach} icon={<ClipboardList size={17} strokeWidth={1.9} />} delay={4} title="Content log" sub="Log each post with its numbers to build up your history.">
            <ContentLog userId={userId} posts={posts} setPosts={setPosts} />
          </SectionCard>
        </div>

        <div className="cr-stack">
          {/* GROWTH */}
          <SectionCard tone={TONES.mint} icon={<TrendingUp size={17} strokeWidth={1.9} />} delay={3} title="Follower growth">
            <GrowthChart snapshots={snapshots} />
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap', marginTop: 14, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border, rgba(255,255,255,0.06))' }}>
              <label style={lbl}>Platform
                <select value={fPlatform} onChange={(e) => setFPlatform(e.target.value)} style={{ ...inp, cursor: 'pointer', display: 'block', marginTop: 4 }}>
                  {PLATFORMS.map((p) => <option key={p.id} value={p.id} style={{ background: '#1A1A1E' }}>{p.label}</option>)}
                </select>
              </label>
              <label style={lbl}>Followers
                <input inputMode="numeric" value={fCount} onChange={(e) => setFCount(e.target.value)} placeholder="e.g. 12400" style={{ ...inp, display: 'block', marginTop: 4, width: 110 }} />
              </label>
              <label style={lbl}>Date
                <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} style={{ ...inp, display: 'block', marginTop: 4 }} />
              </label>
              <button onClick={logFollowers} disabled={savingF || !fCount} className="cr-cta" style={{ padding: '8px 15px', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: savingF || !fCount ? 'default' : 'pointer', border: '1px solid rgba(100,240,170,0.4)', background: 'linear-gradient(180deg, rgba(100,240,170,0.2), rgba(100,240,170,0.1))', color: '#64f0aa', opacity: !fCount ? 0.5 : 1 }}>
                {savingF ? 'Saving…' : 'Log count'}
              </button>
            </div>
          </SectionCard>

          {/* WHAT WORKS */}
          <SectionCard tone={TONES.amber} icon={<Trophy size={17} strokeWidth={1.9} />} delay={5} title="What works" sub="Patterns from your logged posts.">
            <WhatWorks posts={posts} />
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

function PlatformTile({ conf, data, index = 0 }: { conf: PlatformConf; data: { followers: number | null; growth: number | null; posts: number; totalViews: number; avgEng: number }; index?: number }) {
  const empty = data.followers == null && data.posts === 0
  return (
    <div className="cr-tile cr-rise" style={{
      animationDelay: `${0.12 + index * 0.06}s`,
      position: 'relative', overflow: 'hidden', padding: '15px 16px', borderRadius: 16,
      border: `1px solid ${conf.border}`, background: `linear-gradient(160deg, ${conf.bg}, rgba(255,255,255,0.012))`,
      boxShadow: empty ? 'none' : `0 0 34px -22px ${conf.glow}`, opacity: empty ? 0.74 : 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 28, height: 28, borderRadius: 9, display: 'grid', placeItems: 'center', color: conf.text, background: conf.bg, border: `1px solid ${conf.border}`, fontSize: 11, fontWeight: 800 }}>
          {hasPlatformIcon(conf.id) ? <PlatformIcon platform={conf.id} size={15} color={conf.text} /> : conf.short}
        </span>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: conf.text }}>{conf.label}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, color: '#F5F5F7', marginTop: 10, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
        {data.followers != null ? <CountFmt value={data.followers} /> : '—'}
      </div>
      <div style={{ fontSize: 11, color: '#9E9EA6', marginTop: 1 }}>
        followers
        {data.growth != null && <span style={{ color: data.growth >= 0 ? '#64f0aa' : '#ff8263', marginLeft: 5 }}>{data.growth >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(data.growth))}</span>}
      </div>
      <div style={{ fontSize: 11, color: '#6E6E76', marginTop: 9 }}>
        {data.posts} posts · {fmtNum(data.totalViews)} views{data.posts > 0 ? ` · ${(data.avgEng * 100).toFixed(1)}%` : ''}
      </div>
      {empty && <div style={{ fontSize: 10.5, color: conf.text, opacity: 0.85, marginTop: 8 }}>Add your first count ↓</div>}
    </div>
  )
}

/** Count-up that formats with k/M; respects reduced motion. */
function CountFmt({ value }: { value: number }) {
  const [d, setD] = useState(0)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const dur = 900
    let raf = 0
    const tick = (now: number) => {
      if (reduce) { setD(value); return }
      const t = Math.min(1, (now - start) / dur)
      setD(Math.round(value * (1 - Math.pow(1 - t, 3))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{fmtNum(d)}</>
}

function WhatWorks({ posts }: { posts: SocialPostDTO[] }) {
  const byFormat = groupAvg(posts, (p) => p.format || '—')
  const byTopic = groupAvg(posts.filter((p) => p.topic), (p) => p.topic!.toLowerCase())
  const byDay = groupAvg(posts, (p) => WEEKDAYS[new Date(p.publishedAt).getUTCDay()])

  if (posts.length < 3) {
    return <EmptyHint icon={<Trophy size={18} strokeWidth={1.9} />} text="Log at least 3 posts and this fills with your best formats, topics and posting days." />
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
    cur.views += p.views; cur.eng += engagementRate(p); cur.n += 1
    m.set(k, cur)
  }
  return Array.from(m.entries())
    .map(([k, v]) => ({ key: k, avgViews: v.views / v.n, avgEng: v.eng / v.n, n: v.n }))
    .sort((a, b) => b.avgViews - a.avgViews)
    .slice(0, 5)
}

function Ranked({ title, rows }: { title: string; rows: Array<{ key: string; avgViews: number; avgEng: number; n: number }> }) {
  const max = rows.length ? rows[0].avgViews || 1 : 1
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: '#9E9EA6', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{title}</div>
      {rows.length === 0 ? <div style={{ fontSize: 12, color: '#52525A' }}>—</div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((r) => (
            <div key={r.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5, marginBottom: 3 }}>
                <span style={{ color: '#EEEEF2', textTransform: 'capitalize', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.key} <span style={{ color: '#52525A' }}>×{r.n}</span></span>
                <span style={{ color: '#9E9EA6', flexShrink: 0 }}>{fmtNum(r.avgViews)} · {(r.avgEng * 100).toFixed(1)}%</span>
              </div>
              <div className="cr-bar" style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${Math.max(6, (r.avgViews / max) * 100)}%`, borderRadius: 3, background: 'linear-gradient(90deg, #ffc648, #ff8f53)' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Shared presentational ──────────────────────────────────────────────────

function SectionCard({ tone, icon, title, sub, children, delay = 0 }: { tone: Tone; icon: React.ReactNode; title: string; sub?: string; children: React.ReactNode; delay?: number }) {
  return (
    <section className="cr-rise" style={{ animationDelay: `${0.05 + delay * 0.07}s`, position: 'relative', overflow: 'hidden', background: 'var(--bg-card, #16161b)', border: '1px solid var(--border, rgba(255,255,255,0.07))', borderRadius: 18, padding: 18, boxShadow: '0 8px 30px -22px rgba(0,0,0,0.8)' }}>
      <div style={{ position: 'absolute', top: 0, left: 18, right: 18, height: 1.5, background: `linear-gradient(90deg, transparent, ${tone.text}, transparent)`, opacity: 0.55 }} />
      <header style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
        <span style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', color: tone.text, background: tone.bg, border: `1px solid ${tone.border}`, boxShadow: `0 0 20px -8px ${tone.glow}`, flexShrink: 0 }}>{icon}</span>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#F5F5F7', letterSpacing: '-0.01em' }}>{title}</div>
          {sub && <div style={{ color: '#9E9EA6', fontSize: 12.5, marginTop: 1 }}>{sub}</div>}
        </div>
      </header>
      {children}
    </section>
  )
}

function StatPill({ label, value, tone, dashIfZero }: { label: string; value: number; tone: Tone; dashIfZero?: boolean }) {
  return (
    <div className="cr-tile" style={{ flex: '1 1 130px', minWidth: 120, padding: '11px 14px', borderRadius: 14, border: `1px solid ${tone.border}`, background: tone.bg }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#F7F7FA', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
        {dashIfZero && value === 0 ? '—' : <CountFmt value={value} />}
      </div>
      <div style={{ fontSize: 11, color: tone.text, marginTop: 2, opacity: 0.9 }}>{label}</div>
    </div>
  )
}

function EmptyHint({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10, padding: '22px 16px' }}>
      <span className="empty-icon empty-icon-breath" style={{ width: 40, height: 40 }}>{icon}</span>
      <p style={{ fontSize: 13, color: '#9E9EA6', maxWidth: 420 }}>{text}</p>
    </div>
  )
}

const inp: React.CSSProperties = {
  fontSize: 13, padding: '7px 10px', borderRadius: 9,
  background: 'var(--bg-inset, rgba(255,255,255,0.03))', color: '#EEEEF2', border: '1px solid var(--border, rgba(255,255,255,0.1))',
}
const lbl: React.CSSProperties = { fontSize: 10.5, color: '#9E9EA6' }
