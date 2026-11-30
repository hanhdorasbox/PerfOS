'use client'
import { useState } from 'react'
import { PLATFORMS, platformConf, FORMATS, engagementRate, fmtNum, type SocialPostDTO } from './config'
import PlatformIcon, { hasPlatformIcon } from './PlatformIcon'

const todayISO = () => new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  platform: 'tiktok', publishedAt: todayISO(), title: '', url: '', format: 'short', topic: '',
  views: '', likes: '', comments: '', shares: '', saves: '', followersGained: '', hook: '', notes: '',
})

export default function ContentLog({
  userId,
  posts,
  setPosts,
}: {
  userId: string
  posts: SocialPostDTO[]
  setPosts: React.Dispatch<React.SetStateAction<SocialPostDTO[]>>
}) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [filter, setFilter] = useState<string>('all')
  const [saving, setSaving] = useState(false)

  const shown = filter === 'all' ? posts : posts.filter((p) => p.platform === filter)
  const activePlatforms = PLATFORMS.filter((p) => posts.some((x) => x.platform === p.id))

  function set<K extends keyof ReturnType<typeof emptyForm>>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function add() {
    setSaving(true)
    try {
      const res = await fetch('/api/creator/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...form }),
      })
      const json = await res.json()
      if (res.ok && json.post) {
        setPosts((prev) => [json.post as SocialPostDTO, ...prev])
        setForm(emptyForm())
        setOpen(false)
      }
    } finally {
      setSaving(false)
    }
  }

  async function del(id: string) {
    setPosts((prev) => prev.filter((p) => p.id !== id))
    await fetch(`/api/creator/posts/${id}`, { method: 'DELETE' }).catch(() => {})
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <FilterBtn active={filter === 'all'} onClick={() => setFilter('all')}>All</FilterBtn>
          {activePlatforms.map((p) => (
            <FilterBtn key={p.id} active={filter === p.id} onClick={() => setFilter(p.id)} color={p.text}>{p.label}</FilterBtn>
          ))}
        </div>
        <button onClick={() => setOpen((o) => !o)} style={addToggle}>{open ? 'Close' : '＋ Log a post'}</button>
      </div>

      {open && (
        <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border, rgba(255,255,255,0.08))', background: 'rgba(255,255,255,0.015)', marginBottom: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
            <Field label="Platform"><Select value={form.platform} onChange={(v) => set('platform', v)} options={PLATFORMS.map((p) => [p.id, p.label])} /></Field>
            <Field label="Published"><input type="date" value={form.publishedAt} onChange={(e) => set('publishedAt', e.target.value)} style={inp} /></Field>
            <Field label="Format"><Select value={form.format} onChange={(v) => set('format', v)} options={FORMATS.map((f) => [f, f])} /></Field>
            <Field label="Topic / niche"><input value={form.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. study tips" style={inp} /></Field>
            <Field label="Title"><input value={form.title} onChange={(e) => set('title', e.target.value)} style={inp} /></Field>
            <Field label="Link"><input value={form.url} onChange={(e) => set('url', e.target.value)} placeholder="https://" style={inp} /></Field>
            <Field label="Views"><input inputMode="numeric" value={form.views} onChange={(e) => set('views', e.target.value)} style={inp} /></Field>
            <Field label="Likes"><input inputMode="numeric" value={form.likes} onChange={(e) => set('likes', e.target.value)} style={inp} /></Field>
            <Field label="Comments"><input inputMode="numeric" value={form.comments} onChange={(e) => set('comments', e.target.value)} style={inp} /></Field>
            <Field label="Shares"><input inputMode="numeric" value={form.shares} onChange={(e) => set('shares', e.target.value)} style={inp} /></Field>
            <Field label="Saves"><input inputMode="numeric" value={form.saves} onChange={(e) => set('saves', e.target.value)} style={inp} /></Field>
            <Field label="Followers gained"><input inputMode="numeric" value={form.followersGained} onChange={(e) => set('followersGained', e.target.value)} style={inp} /></Field>
            <Field label="Hook used"><input value={form.hook} onChange={(e) => set('hook', e.target.value)} style={inp} /></Field>
          </div>
          <button onClick={add} disabled={saving} style={{ ...addToggle, marginTop: 12, color: '#64f0aa', borderColor: 'rgba(100,240,170,0.35)', background: 'rgba(100,240,170,0.1)' }}>
            {saving ? 'Saving…' : 'Save post'}
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <p style={{ fontSize: 13, color: '#6E6E76' }}>No posts logged yet. Add one to start tracking what works.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {shown.map((p) => {
            const c = platformConf(p.platform)
            const er = engagementRate(p)
            return (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border, rgba(255,255,255,0.06))', background: 'rgba(255,255,255,0.015)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700, color: c.text, background: c.bg, border: `1px solid ${c.border}`, borderRadius: 6, padding: '2px 8px', flexShrink: 0 }}>
                  {hasPlatformIcon(p.platform) && <PlatformIcon platform={p.platform} size={11} color={c.text} />}
                  {c.label}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13, color: '#EEEEF2', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: '#EEEEF2', textDecoration: 'none' }}>{p.title || p.topic || '(untitled)'}</a> : (p.title || p.topic || '(untitled)')}
                  </div>
                  <div style={{ fontSize: 11, color: '#6E6E76' }}>{p.publishedAt.slice(0, 10)}{p.format ? ` · ${p.format}` : ''}</div>
                </div>
                <div className="hide-mobile" style={{ display: 'flex', gap: 14, fontSize: 12, color: '#9E9EA6', flexShrink: 0 }}>
                  <Metric label="views" value={fmtNum(p.views)} />
                  <Metric label="likes" value={fmtNum(p.likes)} />
                  <Metric label="comm" value={fmtNum(p.comments)} />
                  <Metric label="eng" value={(er * 100).toFixed(1) + '%'} />
                </div>
                <button onClick={() => del(p.id)} title="Delete" style={{ ...addToggle, padding: '4px 8px', fontSize: 12, color: '#9E9EA6' }}>✕</button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ textAlign: 'right' }}>
      <div style={{ color: '#EEEEF2', fontWeight: 600 }}>{value}</div>
      <div style={{ fontSize: 9.5, color: '#52525A' }}>{label}</div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={{ display: 'block' }}><div style={{ fontSize: 10.5, color: '#9E9EA6', marginBottom: 4 }}>{label}</div>{children}</label>
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
      {options.map(([v, l]) => <option key={v} value={v} style={{ background: '#1A1A1E' }}>{l}</option>)}
    </select>
  )
}

function FilterBtn({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button onClick={onClick} style={{
      padding: '4px 10px', borderRadius: 7, fontSize: 12, cursor: 'pointer',
      border: `1px solid ${active ? (color ? color + '66' : 'rgba(255,255,255,0.2)') : 'var(--border, rgba(255,255,255,0.08))'}`,
      background: active ? 'rgba(255,255,255,0.06)' : 'transparent', color: active ? (color ?? '#EEEEF2') : '#9E9EA6',
    }}>{children}</button>
  )
}

const inp: React.CSSProperties = {
  width: '100%', fontSize: 13, padding: '6px 9px', borderRadius: 8,
  background: 'var(--bg-inset, rgba(255,255,255,0.03))', color: '#EEEEF2', border: '1px solid var(--border, rgba(255,255,255,0.1))',
}
const addToggle: React.CSSProperties = {
  padding: '7px 12px', borderRadius: 9, fontSize: 13, cursor: 'pointer',
  border: '1px solid var(--border, rgba(255,255,255,0.12))', background: 'rgba(255,255,255,0.04)', color: '#EEEEF2',
}
