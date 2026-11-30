import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

const numOrUndef = (v: unknown): number | undefined => {
  if (v === undefined) return undefined
  const n = typeof v === 'number' ? v : parseInt(String(v), 10)
  return Number.isFinite(n) ? n : undefined
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const d = await req.json()
    const post = await prisma.socialPost.update({
      where: { id },
      data: {
        platform: d.platform ?? undefined,
        title: d.title ?? undefined,
        url: d.url ?? undefined,
        publishedAt: d.publishedAt ? new Date(d.publishedAt) : undefined,
        format: d.format ?? undefined,
        topic: d.topic ?? undefined,
        hook: d.hook ?? undefined,
        views: numOrUndef(d.views),
        likes: numOrUndef(d.likes),
        comments: numOrUndef(d.comments),
        shares: numOrUndef(d.shares),
        saves: numOrUndef(d.saves),
        followersGained: numOrUndef(d.followersGained),
        watchTimeSec: numOrUndef(d.watchTimeSec),
        notes: d.notes ?? undefined,
      },
    })
    return NextResponse.json({ post })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await prisma.socialPost.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
