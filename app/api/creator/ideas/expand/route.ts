import { NextRequest, NextResponse } from 'next/server'
import { createAnthropicClient } from '@/lib/anthropic'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const d = (await req.json()) as {
      userId?: string
      title?: string
      angle?: string
      platform?: string
      niche?: string
    }
    if (!d.title) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const prompt = `A content creator wants to develop this idea further.

Niche: ${d.niche?.trim() || 'not specified'}
Idea: "${d.title}"${d.angle ? `\nAngle: ${d.angle}` : ''}${d.platform ? `\nPlatform: ${d.platform}` : ''}

Write a short, practical brief. Keep it fresh and specific — push for angles that are NOT already done to death. Use this structure, plain text with these exact headers:

Concept:
<2-3 sentences describing the idea concretely>

Directions it could go:
- <direction 1>
- <direction 2>
- <direction 3>
- <direction 4>

Hook ideas:
- <scroll-stopping opening line 1>
- <scroll-stopping opening line 2>

Keep the whole thing under ~180 words. No preamble, start at "Concept:".`

    const client = createAnthropicClient()
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 700,
      temperature: 0.9,
      messages: [{ role: 'user', content: prompt }],
    })
    const description = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim()
    if (!description) return NextResponse.json({ error: 'No details came back, try again.' }, { status: 502 })
    return NextResponse.json({ description })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
