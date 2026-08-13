import OpenAI from 'openai'
import type { Branch } from './types'

export function createOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY')
  return new OpenAI({ apiKey })
}

function fallbackBranch(prompt: string, input: unknown): Branch {
  const haystack = `${prompt}\n${typeof input === 'string' ? input : JSON.stringify(input)}`.toLowerCase()
  return /support|help|account|bug|issue|ticket/.test(haystack) ? 'YES' : 'NO'
}

export async function classifyYesNo(prompt: string, input: unknown): Promise<Branch> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return fallbackBranch(prompt, input)

  const openai = createOpenAI()
  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    max_tokens: 3,
    messages: [
      {
        role: 'system',
        content: 'You classify workflow branches. Reply with exactly YES or NO. No punctuation or extra words.',
      },
      {
        role: 'user',
        content: `Decision prompt:\n${prompt}\n\nInput:\n${typeof input === 'string' ? input : JSON.stringify(input)}`,
      },
    ],
  })

  const text = (res.choices[0]?.message?.content || '').trim().toUpperCase()
  if (text === 'YES' || text.startsWith('YES')) return 'YES'
  if (text === 'NO' || text.startsWith('NO')) return 'NO'
  throw new Error(`Invalid model output: ${text || '(empty)'}`)
}
