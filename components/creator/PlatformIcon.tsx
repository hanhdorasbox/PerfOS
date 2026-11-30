// Brand platform logos (react-icons / simple-icons), tinted to the app colour.
import { SiTiktok, SiInstagram, SiYoutube, SiTwitch, SiKick } from 'react-icons/si'
import type { IconType } from 'react-icons'

const MAP: Record<string, IconType> = {
  tiktok: SiTiktok,
  instagram: SiInstagram,
  youtube: SiYoutube,
  twitch: SiTwitch,
  kick: SiKick,
}

export function hasPlatformIcon(platform: string): boolean {
  return platform in MAP
}

export default function PlatformIcon({ platform, size = 15, color }: { platform: string; size?: number; color?: string }) {
  const Icon = MAP[platform]
  if (!Icon) return null
  return <Icon size={size} color={color} style={{ display: 'block' }} />
}
