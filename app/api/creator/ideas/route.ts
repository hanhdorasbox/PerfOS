import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
  const ideas = await prisma.contentIdea.findMany({
    where: { userId, status: { not: 'archived' } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ ideas })
}

export async function POST(req: NextRequest) {
  try {
    const d = await req.json()
    if (!d.userId || !d.title) return NextResponse.json({ error: 'userId and title required' }, { status: 400 })
    const idea = await prisma.contentIdea.create({
      data: {
        userId: d.userId,
        title: String(d.title),
        angle: d.angle || null,
        platform: d.platform || null,
        format: d.format || null,
        description: d.description || null,
        source: d.source === 'manual' ? 'manual' : 'ai',
        status: 'saved',
      },
    })
    return NextResponse.json({ idea })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
