import { prisma } from '@/lib/db'
import type { Metadata } from 'next'
import CreatorStudio from '@/components/creator/CreatorStudio'
import type { IdeaDTO, ProfileDTO, SnapshotDTO, SocialPostDTO } from '@/components/creator/config'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Creator Studio — Project Hanh',
  description: 'Track social-media performance and growth, and generate fresh content ideas.',
}

export default async function CreatorPage() {
  const user = await prisma.user.findFirst().catch(() => null)
  if (!user) return <div style={{ padding: 24 }}>No user found.</div>

  const [posts, snapshots, ideas, profile] = await Promise.all([
    prisma.socialPost.findMany({ where: { userId: user.id }, orderBy: { publishedAt: 'desc' } }),
    prisma.followerSnapshot.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } }),
    prisma.contentIdea.findMany({ where: { userId: user.id, status: { not: 'archived' } }, orderBy: { createdAt: 'desc' } }),
    prisma.creatorProfile.findUnique({ where: { userId: user.id } }),
  ])

  const postDTOs: SocialPostDTO[] = posts.map((p) => ({
    id: p.id, platform: p.platform, title: p.title, url: p.url,
    publishedAt: p.publishedAt.toISOString(), format: p.format, topic: p.topic, hook: p.hook,
    views: p.views, likes: p.likes, comments: p.comments, shares: p.shares, saves: p.saves,
    followersGained: p.followersGained, watchTimeSec: p.watchTimeSec, notes: p.notes,
  }))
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
    <div className="animate-entrance">
      <CreatorStudio
        userId={user.id}
        initialPosts={postDTOs}
        initialSnapshots={snapDTOs}
        initialIdeas={ideaDTOs}
        initialProfile={profileDTO}
      />
    </div>
  )
}
