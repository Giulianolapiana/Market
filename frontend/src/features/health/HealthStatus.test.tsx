import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { HealthStatus } from './HealthStatus'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

function renderWithClient(ui: ReactElement) {
  // Un QueryClient nuevo por test. No se configura retry: el hook define retry: false.
  const queryClient = new QueryClient()
  const result = render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
  return { ...result, queryClient }
}

function stubFetch(implementation: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(() => implementation())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('HealthStatus', () => {
  afterEach(() => {
    // Timers y spies se restauran siempre, aunque el test falle.
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('f01: shows "Verificando…" while the health request is pending', () => {
    const fetchMock = stubFetch(() => new Promise<Response>(() => {}))

    renderWithClient(<HealthStatus />)

    expect(screen.getByRole('status')).toHaveTextContent(/^Verificando…$/)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/health')
  })

  it('f01: shows "API en línea" when /health answers 200 with {"status":"ok"}', async () => {
    const fetchMock = stubFetch(() => Promise.resolve(jsonResponse({ status: 'ok' })))

    renderWithClient(<HealthStatus />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/^API en línea$/)
    })
    expect(fetchMock).toHaveBeenCalled()
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/health')
  })

  const offlineCases = [
    {
      name: 'the network request rejects',
      respond: () => Promise.reject(new TypeError('Failed to fetch')),
    },
    {
      name: 'the status is 500 even though the body says {"status":"ok"}',
      respond: () => Promise.resolve(jsonResponse({ status: 'ok' }, 500)),
    },
    {
      name: 'the 200 body is unexpected JSON {"status":"down"}',
      respond: () => Promise.resolve(jsonResponse({ status: 'down' })),
    },
    {
      name: 'the 200 body is JSON null',
      respond: () => Promise.resolve(jsonResponse(null)),
    },
    {
      name: 'the 200 body is not JSON',
      respond: () =>
        Promise.resolve(
          new Response('ok, pero no es JSON', {
            status: 200,
            headers: { 'Content-Type': 'text/plain' },
          }),
        ),
    },
  ]

  it.each(offlineCases)('f01: shows "API sin conexión" when $name', async ({ respond }) => {
    stubFetch(respond)

    renderWithClient(<HealthStatus />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/^API sin conexión$/)
    })
  })

  describe('when the browser reports no internet connection', () => {
    afterEach(() => {
      // Se restaura siempre, aunque el test falle, para no contaminar los demás.
      onlineManager.setOnline(true)
    })

    it('f01: still shows "API en línea" because the local API is checked anyway', async () => {
      onlineManager.setOnline(false)
      stubFetch(() => Promise.resolve(jsonResponse({ status: 'ok' })))

      renderWithClient(<HealthStatus />)

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(/^API en línea$/)
      })
    })
  })

  it('f01: shows "API sin conexión" when a refetch fails after a previous success', async () => {
    const fetchMock = vi.fn<typeof fetch>()
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'ok' }))
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    const { queryClient } = renderWithClient(<HealthStatus />)

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/^API en línea$/)
    })

    await queryClient.refetchQueries()

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/^API sin conexión$/)
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  describe('when the API accepts the connection but never answers', () => {
    it('f01: shows "API sin conexión" when the 5 s timeout aborts the request', async () => {
      const controller = new AbortController()
      const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
      const fetchMock = vi.fn<typeof fetch>(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            const signal = init?.signal
            signal?.addEventListener('abort', () => {
              reject(new DOMException('The operation timed out.', 'TimeoutError'))
            })
          }),
      )
      vi.stubGlobal('fetch', fetchMock)

      renderWithClient(<HealthStatus />)

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1)
      })
      expect(timeoutSpy).toHaveBeenCalledWith(5000)
      expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controller.signal)

      act(() => {
        controller.abort()
      })

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(/^API sin conexión$/)
      })
    })
  })

  describe('polling every 10 seconds', () => {
    it('f01: recovers to "API en línea" on the next poll without user action', async () => {
      vi.useFakeTimers()
      const fetchMock = vi.fn<typeof fetch>()
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
      fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'ok' }))
      vi.stubGlobal('fetch', fetchMock)

      renderWithClient(<HealthStatus />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      expect(screen.getByRole('status')).toHaveTextContent(/^API sin conexión$/)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(9_999)
      })
      expect(fetchMock).toHaveBeenCalledTimes(1)

      await act(async () => {
        // One extra ms: TanStack Query notifies React in a setTimeout(0) after the response.
        await vi.advanceTimersByTimeAsync(2)
      })
      expect(screen.getByRole('status')).toHaveTextContent(/^API en línea$/)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('f01: keeps "API sin conexión" while the retry is in flight, never "Verificando…"', async () => {
      vi.useFakeTimers()
      const fetchMock = vi.fn<typeof fetch>()
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
      fetchMock.mockImplementation(() => new Promise<Response>(() => {}))
      vi.stubGlobal('fetch', fetchMock)

      renderWithClient(<HealthStatus />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_001)
      })

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(screen.getByRole('status')).toHaveTextContent(/^API sin conexión$/)
    })
  })
})
