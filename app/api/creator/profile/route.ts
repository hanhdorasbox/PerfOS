import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
  const profile = await prisma.creatorProfile.findUnique({ where: { userId } })
  return NextResponse.json({ profile })
}

export async function PUT(req: NextRequest) {
  try {
    const d = await req.json()
    if (!d.userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
    const data = {
      niche: d.niche ?? null,
      audience: d.audience ?? null,
      platforms: Array.isArray(d.platforms) ? JSON.stringify(d.platforms) : (d.platforms ?? null),
    }
    const profile = await prisma.creatorProfile.upsert({
      where: { userId: d.userId },
      update: data,
      create: { userId: d.userId, ...data },
    })
    return NextResponse.json({ profile })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
