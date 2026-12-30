import { useHealth } from './useHealth'

const STATUS_LABELS = {
  pending: 'Verificando…',
  success: 'API en línea',
  error: 'API sin conexión',
}

export function HealthStatus() {
  // A failed refetch sets status to 'error' even when cached data remains.
  const { status } = useHealth()

  return <p role="status">{STATUS_LABELS[status]}</p>
}
