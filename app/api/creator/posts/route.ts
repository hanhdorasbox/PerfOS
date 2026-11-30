import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10)
  return Number.isFinite(n) ? n : fallback
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
  const posts = await prisma.socialPost.findMany({
    where: { userId },
    orderBy: { publishedAt: 'desc' },
  })
  return NextResponse.json({ posts })
}

export async function POST(req: NextRequest) {
  try {
    const d = await req.json()
    if (!d.userId || !d.platform) return NextResponse.json({ error: 'userId and platform required' }, { status: 400 })
    const post = await prisma.socialPost.create({
      data: {
        userId: d.userId,
        platform: String(d.platform),
        title: d.title || null,
        url: d.url || null,
        publishedAt: d.publishedAt ? new Date(d.publishedAt) : new Date(),
        format: d.format || null,
        topic: d.topic || null,
        hook: d.hook || null,
        views: num(d.views),
        likes: num(d.likes),
        comments: num(d.comments),
        shares: num(d.shares),
        saves: num(d.saves),
        followersGained: d.followersGained == null || d.followersGained === '' ? null : num(d.followersGained),
        watchTimeSec: d.watchTimeSec == null || d.watchTimeSec === '' ? null : num(d.watchTimeSec),
        notes: d.notes || null,
      },
    })
    return NextResponse.json({ post })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
