import { prisma } from '@/lib/db'
import type { Metadata } from 'next'
import CreatorStudio from '@/components/creator/CreatorStudio'
import type { IdeaDTO, ProfileDTO, SnapshotDTO } from '@/components/creator/config'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Creator Studio — Project Hanh',
  description: 'Track follower growth across platforms, and generate fresh content ideas.',
}

export default async function CreatorPage() {
  const user = await prisma.user.findFirst().catch(() => null)
  if (!user) return <div style={{ padding: 24 }}>No user found.</div>

  const [snapshots, ideas, profile] = await Promise.all([
    prisma.followerSnapshot.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } }),
    prisma.contentIdea.findMany({ where: { userId: user.id, status: { not: 'archived' } }, orderBy: { createdAt: 'desc' } }),
    prisma.creatorProfile.findUnique({ where: { userId: user.id } }),
  ])

  const snapDTOs: SnapshotDTO[] = snapshots.map((s) => ({
    id: s.id, platform: s.platform, date: s.date.toISOString(), followers: s.followers,
  }))
  const ideaDTOs: IdeaDTO[] = ideas.map((i) => ({
    id: i.id, title: i.title, angle: i.angle, platform: i.platform, format: i.format,
    description: i.description, status: i.status, source: i.source, createdAt: i.createdAt.toISOString(),
  }))
  const profileDTO: ProfileDTO | null = profile
    ? {
        niche: profile.niche,
        audience: profile.audience,
        platforms: profile.platforms ? (JSON.parse(profile.platforms) as string[]) : null,
      }
    : null

  return (
    <CreatorStudio
      userId={user.id}
      initialSnapshots={snapDTOs}
      initialIdeas={ideaDTOs}
      initialProfile={profileDTO}
    />
  )
}
