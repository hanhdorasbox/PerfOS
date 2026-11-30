// Shared Creator Studio types + platform config (colours match the app palette).

export interface SocialPostDTO {
  id: string
  platform: string
  title: string | null
  url: string | null
  publishedAt: string
  format: string | null
  topic: string | null
  hook: string | null
  views: number
  likes: number
  comments: number
  shares: number
  saves: number
  followersGained: number | null
  watchTimeSec: number | null
  notes: string | null
}

export interface SnapshotDTO {
  id: string
  platform: string
  date: string
  followers: number
}

export interface IdeaDTO {
  id: string
  title: string
  angle: string | null
  platform: string | null
  format: string | null
  description: string | null
  status: string
  source: string
  createdAt: string
}

export interface ProfileDTO {
  niche: string | null
  audience: string | null
  platforms: string[] | null
}

export interface PlatformConf {
  id: string
  label: string
  short: string
  text: string
  bg: string
  border: string
  glow: string
}

export const PLATFORMS: PlatformConf[] = [
  { id: 'tiktok', label: 'TikTok', short: 'TT', text: '#61adff', bg: 'rgba(97,173,255,0.12)', border: 'rgba(97,173,255,0.42)', glow: 'rgba(97,173,255,0.5)' },
  { id: 'instagram', label: 'Instagram', short: 'IG', text: '#ff567b', bg: 'rgba(255,86,123,0.12)', border: 'rgba(255,86,123,0.42)', glow: 'rgba(255,86,123,0.5)' },
  { id: 'youtube', label: 'YouTube', short: 'YT', text: '#ff5c5c', bg: 'rgba(255,92,92,0.12)', border: 'rgba(255,92,92,0.42)', glow: 'rgba(255,92,92,0.5)' },
  { id: 'twitch', label: 'Twitch', short: 'TW', text: '#a085ff', bg: 'rgba(160,133,255,0.12)', border: 'rgba(160,133,255,0.42)', glow: 'rgba(160,133,255,0.5)' },
  { id: 'kick', label: 'Kick', short: 'KK', text: '#64f0aa', bg: 'rgba(100,240,170,0.12)', border: 'rgba(100,240,170,0.42)', glow: 'rgba(100,240,170,0.5)' },
  { id: 'other', label: 'Other', short: '••', text: '#ffc648', bg: 'rgba(255,198,72,0.12)', border: 'rgba(255,198,72,0.42)', glow: 'rgba(255,198,72,0.5)' },
]

/** The five "real" platforms always shown in the overview grid. */
export const CORE_PLATFORMS = PLATFORMS.filter((p) => p.id !== 'other')

export function platformConf(id: string): PlatformConf {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[PLATFORMS.length - 1]
}

export const FORMATS = ['short', 'reel', 'longform', 'post', 'carousel', 'story', 'stream', 'series', 'other']

export function engagementRate(p: { views: number; likes: number; comments: number; shares: number; saves: number }): number {
  if (p.views <= 0) return 0
  return (p.likes + p.comments + p.shares + p.saves) / p.views
}

export function fmtNum(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k'
  return String(Math.round(n))
}
