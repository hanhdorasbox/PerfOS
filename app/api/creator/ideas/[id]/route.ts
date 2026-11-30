import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const d = await req.json()
    const idea = await prisma.contentIdea.update({
      where: { id },
      data: {
        title: d.title ?? undefined,
        angle: d.angle ?? undefined,
        platform: d.platform ?? undefined,
        format: d.format ?? undefined,
        description: d.description ?? undefined,
        status: d.status ?? undefined,
      },
    })
    return NextResponse.json({ idea })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await prisma.contentIdea.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
