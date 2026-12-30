export function healthStatus(env: NodeJS.ProcessEnv = process.env) {
  return {
    openaiVoice: Boolean(env.OPENAI_API_KEY?.trim()),
    browserVoice: false as const,
    ttsModel: 'gpt-realtime-2.1-mini' as const,
  }
}
