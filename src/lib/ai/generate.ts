import {
  AiError,
  type AiConfig,
  type AiUsage,
  type ChatMessage,
  type GenerateResult,
} from './types'
import { HANDOFF_SENTINEL, aiRequestTimeoutMs } from './defaults'
import { generateOpenAi } from './providers/openai'
import { generateOpenAiCompatible } from './providers/openai-compatible'
import { generateAnthropic } from './providers/anthropic'

export interface GenerateArgs {
  config: AiConfig
  /** Fully-built system prompt (see `buildSystemPrompt`). */
  systemPrompt: string
  /** Recent conversation turns, oldest first. */
  messages: ChatMessage[]
  /**
   * Retry with `config.fallbackModel` when the primary call fails.
   * Defaults to true. Validation passes false so "Test key" checks the
   * exact model it was given instead of masking a bad primary model
   * behind a working fallback.
   */
  allowFallback?: boolean
}

/**
 * Generate the next reply from the account's configured provider.
 *
 * Tries the primary model first. If that provider call throws an
 * `AiError` (rejected model, rate limit, timeout, upstream failure) and
 * the account configured a different `fallbackModel`, retries once
 * with that model using the same provider/key/base URL. When both
 * fail, throws an `AiError` with code `all_models_failed` so callers
 * can apply their own last-resort behaviour (the auto-reply bot sends
 * a pre-written canned answer).
 */
export async function generateReply(args: GenerateArgs): Promise<GenerateResult> {
  const { config, systemPrompt, messages, allowFallback = true } = args

  try {
    return await generateWithConfig(config, systemPrompt, messages)
  } catch (primaryErr) {
    const fallbackModel = config.fallbackModel?.trim()
    const canFallback =
      allowFallback &&
      !!fallbackModel &&
      fallbackModel !== config.model.trim()

    if (!(primaryErr instanceof AiError) || !canFallback) throw primaryErr

    console.warn(
      `[ai] primary model ${config.model} failed (${primaryErr.code}); retrying with fallback model ${fallbackModel}`,
    )

    try {
      const result = await generateWithConfig(
        { ...config, model: fallbackModel, fallbackModel: null },
        systemPrompt,
        messages,
      )
      // Tag the result so usage logging records the model that actually
      // answered, not the primary one.
      return { ...result, fallbackModel }
    } catch (fallbackErr) {
      if (!(fallbackErr instanceof AiError)) throw fallbackErr
      throw new AiError(
        `Primary model failed (${primaryErr.message}). Fallback model failed (${fallbackErr.message}).`,
        { code: 'all_models_failed', status: fallbackErr.status },
      )
    }
  }
}

async function generateWithConfig(
  config: AiConfig,
  systemPrompt: string,
  messages: ChatMessage[],
): Promise<GenerateResult> {
  const timeoutMs = aiRequestTimeoutMs()
  const providerArgs = {
    apiKey: config.apiKey,
    model: config.model,
    systemPrompt,
    messages,
    timeoutMs,
    baseUrl: config.baseUrl,
  }

  let result: { text: string; usage: AiUsage | null }
  switch (config.provider) {
    case 'openai':
      result = await generateOpenAi(providerArgs)
      break
    case 'openai_compatible':
      result = await generateOpenAiCompatible(providerArgs)
      break
    case 'anthropic':
      result = await generateAnthropic(providerArgs)
      break
    default:
      throw new AiError(`Unsupported AI provider: ${config.provider}`, {
        code: 'unsupported_provider',
        status: 400,
      })
  }

  return parseGeneration(result.text, result.usage)
}

/**
 * Split the raw model output into `{ text, handoff, usage }`. The
 * sentinel can appear alone or trailing a partial reply; either way we
 * treat the turn as a handoff and strip the marker from any remaining
 * text. `usage` is passed straight through (null when the provider
 * didn't report it).
 */
export function parseGeneration(
  raw: string,
  usage: AiUsage | null = null,
): GenerateResult {
  const handoff = raw.includes(HANDOFF_SENTINEL)
  const text = raw.split(HANDOFF_SENTINEL).join('').trim()
  return { text, handoff, usage }
}
