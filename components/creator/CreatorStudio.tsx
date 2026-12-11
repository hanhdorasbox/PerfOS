'use client'
import { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, Sparkles, TrendingUp, Clapperboard } from 'lucide-react'
import {
  PLATFORMS, CORE_PLATFORMS, platformConf, fmtNum,
  type SnapshotDTO, type IdeaDTO, type ProfileDTO, type PlatformConf,
} from './config'
import PlatformIcon, { hasPlatformIcon } from './PlatformIcon'
import GrowthChart from './GrowthChart'
import IdeaBox from './IdeaBox'

interface Tone { text: string; bg: string; border: string; glow: string }
const TONES: Record<string, Tone> = {
  blue: { text: '#61adff', bg: 'rgba(97,173,255,0.12)', border: 'rgba(97,173,255,0.28)', glow: 'rgba(97,173,255,0.4)' },
  purple: { text: '#a085ff', bg: 'rgba(160,133,255,0.12)', border: 'rgba(160,133,255,0.28)', glow: 'rgba(160,133,255,0.4)' },
  mint: { text: '#64f0aa', bg: 'rgba(100,240,170,0.11)', border: 'rgba(100,240,170,0.28)', glow: 'rgba(100,240,170,0.4)' },
}

export default function CreatorStudio({
  userId, initialSnapshots, initialIdeas, initialProfile,
}: {
  userId: string
  initialSnapshots: SnapshotDTO[]
  initialIdeas: IdeaDTO[]
  initialProfile: ProfileDTO | null
}) {
  const [snapshots, setSnapshots] = useState<SnapshotDTO[]>(initialSnapshots)

  const [fPlatform, setFPlatform] = useState('tiktok')
  const [fCount, setFCount] = useState('')
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10))
  const [savingF, setSavingF] = useState(false)

  const perPlatform = useMemo(() => {
    const map = new Map<string, { followers: number | null; growth: number | null }>()
    for (const p of PLATFORMS) {
      const snaps = snapshots.filter((s) => s.platform === p.id).sort((a, b) => a.date.localeCompare(b.date))
      map.set(p.id, {
        followers: snaps.length ? snaps[snaps.length - 1].followers : null,
        growth: snaps.length >= 2 ? snaps[snaps.length - 1].followers - snaps[0].followers : null,
      })
    }
    return map
  }, [snapshots])

  const totalFollowers = CORE_PLATFORMS.reduce((s, p) => s + (perPlatform.get(p.id)?.followers ?? 0), 0)
  const totalGrowth = CORE_PLATFORMS.reduce((s, p) => s + (perPlatform.get(p.id)?.growth ?? 0), 0)
  const tiles = CORE_PLATFORMS.concat(PLATFORMS.filter((p) => p.id === 'other' && perPlatform.get('other')?.followers != null))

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

  async function deleteSnapshot(id: string) {
    setSnapshots((prev) => prev.filter((s) => s.id !== id))
    await fetch(`/api/creator/followers?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {})
  }

  const loggedCounts = [...snapshots].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        .cr-rise { animation: fadeSlideUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .cr-tile { transition: transform .2s cubic-bezier(0.22,1,0.36,1), box-shadow .2s ease, border-color .2s ease; }
        .cr-tile:hover { transform: translateY(-4px); }
        .cr-cta { transition: transform .14s ease, box-shadow .2s ease, background .15s ease, border-color .15s ease; }
        .cr-cta:hover { transform: translateY(-1px); }
        .cr-cta:active { transform: translateY(0) scale(0.98); }
        .cr-bento { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr); gap: 18px; align-items: start; }
        .cr-stack { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
        @media (max-width: 940px) { .cr-bento { grid-template-columns: 1fr; } }
        @media (prefers-reduced-motion: reduce) { .cr-rise { animation: none; } .cr-tile { transition: none; } }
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
              <p style={{ color: '#B6B6BE', fontSize: 13.5, marginTop: 2 }}>Track your growth across platforms — and spin up fresh, original ideas when you’re stuck.</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <StatPill label="Total followers" value={totalFollowers} dashIfZero tone={TONES.mint} />
            <StatPill label="Growth tracked" value={totalGrowth} prefixPlus tone={TONES.blue} />
            <StatPill label="Saved ideas" value={initialIdeas.length} tone={TONES.purple} />
          </div>
        </div>
      </div>

      {/* OVERVIEW */}
      <SectionCard tone={TONES.blue} icon={<LayoutGrid size={17} strokeWidth={1.9} />} delay={1} title="Overview" sub="Your platforms at a glance. Log a follower count and these light up.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          {tiles.map((p, i) => <PlatformTile key={p.id} conf={p} data={perPlatform.get(p.id)!} index={i} />)}
        </div>
      </SectionCard>

      {/* BENTO — ideas (wide) + growth (compact) */}
      <div className="cr-bento">
        <div className="cr-stack">
          <SectionCard tone={TONES.purple} icon={<Sparkles size={17} strokeWidth={1.9} />} delay={2} title="Content ideas" sub="Out of ideas? Generate a fresh, original batch — keep the good ones, expand any into a brief.">
            <IdeaBox userId={userId} initialIdeas={initialIdeas} niche={initialProfile?.niche ?? null} platforms={initialProfile?.platforms ?? null} />
          </SectionCard>
        </div>

        <div className="cr-stack">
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

            {loggedCounts.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 11, color: '#6E6E76', marginBottom: 7 }}>Logged counts</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 220, overflowY: 'auto' }}>
                  {loggedCounts.map((s) => {
                    const c = platformConf(s.platform)
                    return (
                      <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 9px', borderRadius: 9, border: '1px solid var(--border, rgba(255,255,255,0.06))', background: 'rgba(255,255,255,0.015)' }}>
                        <span style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', color: c.text, background: c.bg, border: `1px solid ${c.border}`, flexShrink: 0, fontSize: 9, fontWeight: 800 }}>
                          {hasPlatformIcon(s.platform) ? <PlatformIcon platform={s.platform} size={12} color={c.text} /> : c.short}
                        </span>
                        <span style={{ fontSize: 12, color: '#9E9EA6', width: 78, flexShrink: 0 }}>{s.date.slice(0, 10)}</span>
                        <span style={{ fontSize: 13, color: '#EEEEF2', fontWeight: 600, flex: 1 }}>{fmtNum(s.followers)}</span>
                        <button onClick={() => deleteSnapshot(s.id)} title="Delete this count" className="cr-cta" style={{ padding: '3px 8px', borderRadius: 7, fontSize: 12, cursor: 'pointer', border: '1px solid var(--border, rgba(255,255,255,0.1))', background: 'rgba(255,255,255,0.03)', color: '#9E9EA6', flexShrink: 0 }}>✕</button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

function PlatformTile({ conf, data, index = 0 }: { conf: PlatformConf; data: { followers: number | null; growth: number | null }; index?: number }) {
  const empty = data.followers == null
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
      {empty && <div style={{ fontSize: 10.5, color: conf.text, opacity: 0.85, marginTop: 10 }}>Add your first count ↓</div>}
    </div>
  )
}

/** Count-up that formats with k/M; respects reduced motion. */
function CountFmt({ value, prefixPlus }: { value: number; prefixPlus?: boolean }) {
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
  return <>{prefixPlus && d > 0 ? '+' : ''}{fmtNum(d)}</>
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

function StatPill({ label, value, tone, dashIfZero, prefixPlus }: { label: string; value: number; tone: Tone; dashIfZero?: boolean; prefixPlus?: boolean }) {
  return (
    <div className="cr-tile" style={{ flex: '1 1 130px', minWidth: 120, padding: '11px 14px', borderRadius: 14, border: `1px solid ${tone.border}`, background: tone.bg }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#F7F7FA', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
        {dashIfZero && value === 0 ? '—' : <CountFmt value={value} prefixPlus={prefixPlus} />}
      </div>
      <div style={{ fontSize: 11, color: tone.text, marginTop: 2, opacity: 0.9 }}>{label}</div>
    </div>
  )
}

const inp: React.CSSProperties = {
  fontSize: 13, padding: '7px 10px', borderRadius: 9,
  background: 'var(--bg-inset, rgba(255,255,255,0.03))', color: '#EEEEF2', border: '1px solid var(--border, rgba(255,255,255,0.1))',
}
const lbl: React.CSSProperties = { fontSize: 10.5, color: '#9E9EA6' }
