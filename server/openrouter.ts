/** $0.10 / $0.50 per million tokens on OpenRouter, $0.0001-0.0002 per answer (2026-12-20). Override with OPENROUTER_MODEL. */
export const DEFAULT_MODEL = 'openai/gpt-6-luna'
const TIMEOUT_MS = 18_000

interface Question {
  name: string
  schema: object
  maxTokens: number
  system: string
  messages: { role: 'user' | 'assistant'; content: string }[]
}

/** One structured answer. The caller still has to check its fields. */
export async function askModel(question: Question, apiKey: string, model = DEFAULT_MODEL, request = fetch) {
  const res = await request('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model,
      max_tokens: question.maxTokens,
      reasoning: { enabled: false },
      provider: { data_collection: 'deny', require_parameters: true },
      response_format: { type: 'json_schema', json_schema: { name: question.name, strict: true, schema: question.schema } },
      messages: [{ role: 'system', content: question.system }, ...question.messages],
    }),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`)
  const body = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
    usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number }
  }
  return { data: JSON.parse(body.choices?.[0]?.message?.content ?? 'null') as unknown, usage: body.usage }
}
