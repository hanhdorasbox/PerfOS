import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/** Normalise to a day boundary so one count per platform per day upserts cleanly. */
function dayStart(input?: string): Date {
  const d = input ? new Date(input) : new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
  const snapshots = await prisma.followerSnapshot.findMany({
    where: { userId },
    orderBy: { date: 'asc' },
  })
  return NextResponse.json({ snapshots })
}

export async function POST(req: NextRequest) {
  try {
    const d = await req.json()
    if (!d.userId || !d.platform) return NextResponse.json({ error: 'userId and platform required' }, { status: 400 })
    const followers = parseInt(String(d.followers), 10)
    if (!Number.isFinite(followers)) return NextResponse.json({ error: 'followers must be a number' }, { status: 400 })
    const date = dayStart(d.date)
    const snapshot = await prisma.followerSnapshot.upsert({
      where: { userId_platform_date: { userId: d.userId, platform: String(d.platform), date } },
      update: { followers },
      create: { userId: d.userId, platform: String(d.platform), date, followers },
    })
    return NextResponse.json({ snapshot })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  try {
    await prisma.followerSnapshot.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
