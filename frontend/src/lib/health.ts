export interface HealthStatus {
  ok: true
  version: string
  runtime: string
  environment: string
  ogMode: string
  geoCronEnabled: boolean
  providers: {
    geminiConfigured: boolean
    firmsConfigured: boolean
    supabaseConfigured: boolean
    geeConfigured: boolean
    geoKvConfigured: boolean
    geoTilesConfigured: boolean
  }
}

export async function fetchHealthStatus(signal?: AbortSignal): Promise<HealthStatus | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 2500)
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  try {
    const response = await fetch('/api/health', { signal: controller.signal, headers: { accept: 'application/json' } })
    if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return null
    const value: unknown = await response.json()
    if (!value || typeof value !== 'object') return null
    const body = value as Partial<HealthStatus>
    if (body.ok !== true || !body.providers || typeof body.providers !== 'object') return null
    return body as HealthStatus
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
