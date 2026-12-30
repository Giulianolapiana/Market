import { useQuery } from '@tanstack/react-query'

const POLL_INTERVAL_MS = 10_000
const REQUEST_TIMEOUT_MS = 5_000

export const healthKeys = {
  all: ['health'] as const,
}

function isHealthy(body: unknown): boolean {
  return typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok'
}

async function fetchHealth(): Promise<true> {
  const response = await fetch('/health', { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`)
  }

  const body: unknown = await response.json()
  if (!isHealthy(body)) {
    throw new Error('Health check returned an unexpected body')
  }
  return true
}

export function useHealth() {
  const { status, errorUpdateCount } = useQuery({
    queryKey: healthKeys.all,
    queryFn: fetchHealth,
    retry: false,
    refetchInterval: POLL_INTERVAL_MS,
    // The API runs on the local network, so it must be checked even without internet.
    networkMode: 'always',
  })

  // Refetching without cached data goes back to 'pending'; keep the last known failure instead.
  const isRetryingAfterError = status === 'pending' && errorUpdateCount > 0
  return { status: isRetryingAfterError ? 'error' : status } as const
}
