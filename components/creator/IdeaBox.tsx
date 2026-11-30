'use client'
// AI content-idea box: generate a batch of ORIGINAL ideas on demand (never
// auto-regenerates), keep the ones you like, expand any into a brief.

import { useState } from 'react'
import { platformConf, type IdeaDTO } from './config'
import PlatformIcon, { hasPlatformIcon } from './PlatformIcon'

interface Candidate {
  title: string
  angle: string
  platform: string
  format: string
  description?: string
  expanding?: boolean
}

export default function IdeaBox({
  userId,
  initialIdeas,
  niche: initialNiche,
  platforms,
}: {
  userId: string
  initialIdeas: IdeaDTO[]
  niche: string | null
  platforms: string[] | null
}) {
  const [ideas, setIdeas] = useState<IdeaDTO[]>(initialIdeas)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [niche, setNiche] = useState(initialNiche ?? '')
  const [nicheSaved, setNicheSaved] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandingId, setExpandingId] = useState<string | null>(null)

  async function saveNiche() {
    try {
      await fetch('/api/creator/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, niche, platforms }),
      })
      setNicheSaved(true)
    } catch {
      /* non-fatal */
    }
  }

  async function generate() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/creator/ideas/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, niche, platforms }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || 'Generation failed.')
        return
      }
      setCandidates(json.ideas as Candidate[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  async function keep(idx: number) {
    const c = candidates[idx]
    try {
      const res = await fetch('/api/creator/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, title: c.title, angle: c.angle, platform: c.platform, format: c.format, description: c.description }),
      })
      const json = await res.json()
      if (res.ok && json.idea) {
        setIdeas((prev) => [json.idea as IdeaDTO, ...prev])
        setCandidates((prev) => prev.filter((_, i) => i !== idx))
      }
    } catch {
      /* ignore */
    }
  }

  function dismiss(idx: number) {
    setCandidates((prev) => prev.filter((_, i) => i !== idx))
  }

  async function expandCandidate(idx: number) {
    const c = candidates[idx]
    setCandidates((prev) => prev.map((x, i) => (i === idx ? { ...x, expanding: true } : x)))
    try {
      const res = await fetch('/api/creator/ideas/expand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, title: c.title, angle: c.angle, platform: c.platform, niche }),
      })
      const json = await res.json()
      setCandidates((prev) => prev.map((x, i) => (i === idx ? { ...x, expanding: false, description: res.ok ? json.description : x.description } : x)))
    } catch {
      setCandidates((prev) => prev.map((x, i) => (i === idx ? { ...x, expanding: false } : x)))
    }
  }

  async function expandSaved(idea: IdeaDTO) {
    setExpandingId(idea.id)
    try {
      const res = await fetch('/api/creator/ideas/expand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, title: idea.title, angle: idea.angle, platform: idea.platform, niche }),
      })
      const json = await res.json()
      if (res.ok && json.description) {
        await fetch(`/api/creator/ideas/${idea.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ description: json.description }),
        })
        setIdeas((prev) => prev.map((x) => (x.id === idea.id ? { ...x, description: json.description } : x)))
      }
    } finally {
      setExpandingId(null)
    }
  }

  async function removeIdea(id: string) {
    setIdeas((prev) => prev.filter((x) => x.id !== id))
    await fetch(`/api/creator/ideas/${id}`, { method: 'DELETE' }).catch(() => {})
  }

  return (
    <div>
      {/* niche */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <input
          value={niche}
          onChange={(e) => { setNiche(e.target.value); setNicheSaved(false) }}
          placeholder="Your niche — e.g. “cosy gaming + study-with-me, for Gen-Z students”"
          style={{
            flex: '1 1 260px', fontSize: 13, padding: '8px 11px', borderRadius: 9,
            background: 'var(--bg-inset, rgba(255,255,255,0.03))', color: '#EEEEF2',
            border: '1px solid var(--border, rgba(255,255,255,0.1))',
          }}
        />
        {!nicheSaved && niche.trim() && (
          <button onClick={saveNiche} style={chip}>Save niche</button>
        )}
      </div>

      <button onClick={generate} disabled={loading} className="cr-cta" style={{
        padding: '10px 18px', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: loading ? 'default' : 'pointer',
        border: '1px solid rgba(160,133,255,0.4)', background: 'linear-gradient(180deg, rgba(160,133,255,0.26), rgba(255,86,123,0.14))',
        color: '#c9bcff', boxShadow: loading ? 'none' : '0 6px 22px -12px rgba(160,133,255,0.9)',
        animation: loading ? 'pulse 1.3s ease-in-out infinite' : 'none',
      }}>
        {loading ? '✨ Thinking of fresh ideas…' : candidates.length ? '🔄 Generate another batch' : '✨ Generate content ideas'}
      </button>
      {error && <p style={{ color: '#ff8263', fontSize: 12.5, marginTop: 8 }}>{error}</p>}
      <p style={{ fontSize: 11.5, color: '#6E6E76', marginTop: 8 }}>
        Aimed at original, not-yet-saturated ideas. Keep the ones you like; the rest vanish and nothing regenerates until you ask.
      </p>

      {/* candidates */}
      {candidates.length > 0 && (
        <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
          {candidates.map((c, i) => (
            <div key={i} className="cr-tile cr-rise" style={{ ...cardStyle, animationDelay: `${i * 0.06}s` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    {c.platform && <Pill platform={c.platform} />}
                    {c.format && <span style={{ fontSize: 10.5, color: '#6E6E76' }}>{c.format}</span>}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#F5F5F7', marginTop: 5 }}>{c.title}</div>
                  {c.angle && <div style={{ fontSize: 12.5, color: '#9E9EA6', marginTop: 3 }}>{c.angle}</div>}
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button onClick={() => keep(i)} title="Add to my ideas" className="cr-cta" style={{ ...iconBtn, color: '#64f0aa', borderColor: 'rgba(100,240,170,0.35)' }}>＋ Keep</button>
                  <button onClick={() => dismiss(i)} title="Dismiss" className="cr-cta" style={{ ...iconBtn, color: '#9E9EA6' }}>✕</button>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <button onClick={() => expandCandidate(i)} disabled={c.expanding} className="cr-cta" style={expandBtn}>
                  {c.expanding ? 'Expanding…' : c.description ? 'Re-expand' : '↳ Expand (brief + directions)'}
                </button>
              </div>
              {c.description && <Brief text={c.description} />}
            </div>
          ))}
        </div>
      )}

      {/* saved ideas */}
      <div style={{ marginTop: candidates.length ? 20 : 14 }}>
        <div style={{ fontSize: 12, color: '#6E6E76', marginBottom: 8 }}>
          Saved ideas {ideas.length > 0 && `(${ideas.length})`}
        </div>
        {ideas.length === 0 ? (
          <p style={{ fontSize: 12.5, color: '#6E6E76' }}>None yet — generate some and keep the good ones.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {ideas.map((idea) => (
              <div key={idea.id} className="cr-tile" style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      {idea.platform && <Pill platform={idea.platform} />}
                      {idea.format && <span style={{ fontSize: 10.5, color: '#6E6E76' }}>{idea.format}</span>}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#F5F5F7', marginTop: 5 }}>{idea.title}</div>
                    {idea.angle && <div style={{ fontSize: 12.5, color: '#9E9EA6', marginTop: 3 }}>{idea.angle}</div>}
                  </div>
                  <button onClick={() => removeIdea(idea.id)} title="Delete" className="cr-cta" style={{ ...iconBtn, color: '#9E9EA6' }}>✕</button>
                </div>
                <div style={{ marginTop: 8 }}>
                  <button onClick={() => expandSaved(idea)} disabled={expandingId === idea.id} className="cr-cta" style={expandBtn}>
                    {expandingId === idea.id ? 'Expanding…' : idea.description ? 'Re-expand' : '↳ Expand (brief + directions)'}
                  </button>
                </div>
                {idea.description && <Brief text={idea.description} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Brief({ text }: { text: string }) {
  return (
    <pre className="animate-fade-in" style={{
      marginTop: 8, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 12.5, lineHeight: 1.6,
      color: '#C9C9D0', background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border, rgba(255,255,255,0.07))',
      borderRadius: 8, padding: '10px 12px',
    }}>{text}</pre>
  )
}

function Pill({ platform }: { platform: string }) {
  const id = platform.toLowerCase()
  const c = platformConf(id)
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: c.text, background: c.bg, border: `1px solid ${c.border}`, borderRadius: 6, padding: '2px 8px' }}>
      {hasPlatformIcon(id) && <PlatformIcon platform={id} size={11} color={c.text} />}
      {c.label}
    </span>
  )
}

const cardStyle: React.CSSProperties = {
  padding: '12px 14px', borderRadius: 12, border: '1px solid var(--border, rgba(255,255,255,0.08))', background: 'rgba(255,255,255,0.02)',
}
const chip: React.CSSProperties = {
  padding: '7px 11px', borderRadius: 8, fontSize: 12.5, cursor: 'pointer',
  border: '1px solid rgba(100,240,170,0.35)', background: 'rgba(100,240,170,0.1)', color: '#64f0aa',
}
const iconBtn: React.CSSProperties = {
  padding: '5px 9px', borderRadius: 8, fontSize: 12, cursor: 'pointer',
  border: '1px solid var(--border, rgba(255,255,255,0.12))', background: 'rgba(255,255,255,0.03)',
}
const expandBtn: React.CSSProperties = {
  padding: '5px 9px', borderRadius: 7, fontSize: 11.5, cursor: 'pointer',
  border: '1px solid var(--border, rgba(255,255,255,0.1))', background: 'transparent', color: '#9E9EA6',
}
