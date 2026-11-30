import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { createAnthropicClient } from '@/lib/anthropic'
import { jsonrepair } from 'jsonrepair'

export const maxDuration = 60

function buildPrompt(opts: {
  niche?: string | null
  audience?: string | null
  platforms?: string[]
  avoid: string[]
  count: number
}): string {
  const niche = opts.niche?.trim() || 'a general lifestyle / entertainment creator (niche not specified)'
  const platforms = opts.platforms?.length ? opts.platforms.join(', ') : 'TikTok, Instagram, YouTube, Twitch/Kick'
  const avoidList = opts.avoid.length
    ? `\n\nDo NOT repeat or lightly reword any of these ideas the creator already has:\n${opts.avoid.map((t) => `- ${t}`).join('\n')}`
    : ''
  return `You are a sharp, trend-literate content strategist. Generate ${opts.count} ORIGINAL content ideas for this creator.

Creator niche: ${niche}
Audience: ${opts.audience?.trim() || 'not specified'}
Platforms: ${platforms}

Hard rules:
- Every idea must be genuinely FRESH and NOT already established on the scene. Avoid formats that are already saturated or clichéd (generic "day in my life", standard "get ready with me", copy-paste trend-hops, generic listicles) unless you give them a truly novel twist.
- Favour under-explored angles, contrarian takes, unusual formats, unexpected cross-overs, and ideas that would make someone stop scrolling because they haven't seen it before.
- Keep each idea concretely doable by one creator (no big budgets/teams).
- Make them specific to the niche, not generic.${avoidList}

Return ONLY a JSON array, no prose, of exactly ${opts.count} objects:
[{"title": string, "angle": string, "platform": string, "format": string}]
- title: punchy, specific (max ~12 words).
- angle: one sentence on why this is fresh / the hook (why it hasn't been done to death).
- platform: the single best platform for it (from the creator's list).
- format: e.g. short, reel, longform, carousel, stream, series.`
}

export async function POST(req: NextRequest) {
  try {
    const d = (await req.json()) as {
      userId?: string
      niche?: string
      audience?: string
      platforms?: string[]
      count?: number
    }
    if (!d.userId) return NextResponse.json({ error: 'userId required' }, { status: 400 })
    const count = Math.min(10, Math.max(3, d.count ?? 6))

    // Avoid repeating ideas the creator already keeps.
    const existing = await prisma.contentIdea.findMany({
      where: { userId: d.userId, status: { not: 'archived' } },
      select: { title: true },
      take: 60,
      orderBy: { createdAt: 'desc' },
    })

    const client = createAnthropicClient()
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1400,
      temperature: 1,
      messages: [
        {
          role: 'user',
          content: buildPrompt({
            niche: d.niche,
            audience: d.audience,
            platforms: d.platforms,
            avoid: existing.map((e) => e.title),
            count,
          }),
        },
      ],
    })

    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
    const open = text.indexOf('[')
    const close = text.lastIndexOf(']')
    if (open < 0 || close < 0) return NextResponse.json({ error: 'Could not generate ideas, try again.' }, { status: 502 })
    const parsed = JSON.parse(jsonrepair(text.slice(open, close + 1))) as unknown
    const ideas = (Array.isArray(parsed) ? parsed : [])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .map((x) => ({
        title: String(x.title ?? '').trim(),
        angle: String(x.angle ?? '').trim(),
        platform: String(x.platform ?? '').trim(),
        format: String(x.format ?? '').trim(),
      }))
      .filter((x) => x.title)
    if (ideas.length === 0) return NextResponse.json({ error: 'No ideas came back, try again.' }, { status: 502 })
    return NextResponse.json({ ideas })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
