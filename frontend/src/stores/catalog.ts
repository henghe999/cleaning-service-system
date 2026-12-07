import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  fetchServiceCatalog,
  fetchServiceDetail,
  fetchServicePricing,
  requestServiceQuote
} from '@/api/catalogApi'
import {
  CatalogApiError,
  type QuoteRequest,
  type QuoteResponse,
  type RequestTelemetry,
  type ServicePricing,
  type ServiceType,
  type TransportMode
} from '@/types/catalog'

const STORAGE_TRANSPORT_KEY = 'housekeeping_transport_mode'
const STORAGE_ORIGIN_KEY = 'housekeeping_direct_origin'

function readStoredTransport(): TransportMode {
  try {
    const val = localStorage.getItem(STORAGE_TRANSPORT_KEY)
    return val === 'direct' ? 'direct' : 'proxy'
  } catch {
    return 'proxy'
  }
}

function readStoredOrigin(): string {
  try {
    return localStorage.getItem(STORAGE_ORIGIN_KEY) || 'http://127.0.0.1:8080'
  } catch {
    return 'http://127.0.0.1:8080'
  }
}

export type ConnectionStatus = 'idle' | 'checking' | 'connected' | 'offline'

export const useCatalogStore = defineStore('catalog', () => {
  const services = ref<ServiceType[]>([])
  const listLoading = ref(false)
  const listError = ref<CatalogApiError | null>(null)
  const lastSyncedAt = ref<string | null>(null)

  const transport = ref<TransportMode>(readStoredTransport())
  const directOrigin = ref<string>(readStoredOrigin())
  const connectionStatus = ref<ConnectionStatus>('idle')
  const latestLatencyMs = ref<number | null>(null)
  const telemetryLog = ref<RequestTelemetry[]>([])
  const inspectorOpen = ref(false)

  let activeListController: AbortController | null = null

  const activeEndpointLabel = computed(() =>
    transport.value === 'proxy'
      ? 'Vite 代理 (/api → 后端)'
      : `CORS 直连 (${directOrigin.value})`
  )

  function recordTelemetry(entry: RequestTelemetry) {
    telemetryLog.value = [entry, ...telemetryLog.value].slice(0, 24)
    latestLatencyMs.value = entry.durationMs
    if (entry.ok || entry.errorKind === 'NOT_FOUND' || entry.errorKind === 'BAD_REQUEST') {
      connectionStatus.value = 'connected'
    } else if (entry.errorKind === 'NETWORK_UNREACHABLE') {
      connectionStatus.value = 'offline'
    }
  }

  function getClientConfig() {
    return {
      transport: transport.value,
      directOrigin: directOrigin.value,
      onTelemetry: recordTelemetry
    }
  }

  function setTransport(mode: TransportMode) {
    transport.value = mode
    try {
      localStorage.setItem(STORAGE_TRANSPORT_KEY, mode)
    } catch {
      // ignore storage errors
    }
  }

  function setDirectOrigin(origin: string) {
    const cleaned = origin.trim() || 'http://127.0.0.1:8080'
    directOrigin.value = cleaned
    try {
      localStorage.setItem(STORAGE_ORIGIN_KEY, cleaned)
    } catch {
      // ignore storage errors
    }
  }

  function clearTelemetry() {
    telemetryLog.value = []
  }

  function toggleInspector(force?: boolean) {
    inspectorOpen.value = typeof force === 'boolean' ? force : !inspectorOpen.value
  }

  async function loadServices(options?: { force?: boolean }): Promise<ServiceType[]> {
    if (!options?.force && services.value.length > 0 && !listError.value) {
      return services.value
    }

    if (activeListController) {
      activeListController.abort()
    }
    const controller = new AbortController()
    activeListController = controller

    listLoading.value = true
    listError.value = null
    if (connectionStatus.value === 'idle') {
      connectionStatus.value = 'checking'
    }

    try {
      const { data } = await fetchServiceCatalog(getClientConfig(), controller.signal)
      services.value = data
      lastSyncedAt.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      connectionStatus.value = 'connected'
      return data
    } catch (err) {
      if (err instanceof CatalogApiError) {
        if (err.kind === 'ABORTED') return services.value
        listError.value = err
        if (err.kind === 'NETWORK_UNREACHABLE') {
          connectionStatus.value = 'offline'
        }
      } else {
        listError.value = new CatalogApiError({
          kind: 'SERVER_ERROR',
          message: err instanceof Error ? err.message : '未知错误',
          endpoint: '/api/v1/services'
        })
      }
      return []
    } finally {
      if (activeListController === controller) {
        listLoading.value = false
        activeListController = null
      }
    }
  }

  async function loadServiceByCode(
    code: string,
    signal?: AbortSignal
  ): Promise<ServiceType> {
    const { data } = await fetchServiceDetail(code, getClientConfig(), signal)
    return data
  }

  async function loadServicePricing(
    code: string,
    signal?: AbortSignal
  ): Promise<ServicePricing> {
    const { data } = await fetchServicePricing(code, getClientConfig(), signal)
    return data
  }

  async function calculateServiceQuote(
    code: string,
    payload: QuoteRequest,
    signal?: AbortSignal
  ): Promise<QuoteResponse> {
    const { data } = await requestServiceQuote(code, payload, getClientConfig(), signal)
    return data
  }

  return {
    services,
    listLoading,
    listError,
    lastSyncedAt,
    transport,
    directOrigin,
    connectionStatus,
    latestLatencyMs,
    telemetryLog,
    inspectorOpen,
    activeEndpointLabel,
    getClientConfig,
    setTransport,
    setDirectOrigin,
    clearTelemetry,
    toggleInspector,
    loadServices,
    loadServiceByCode,
    loadServicePricing,
    calculateServiceQuote
  }
})
