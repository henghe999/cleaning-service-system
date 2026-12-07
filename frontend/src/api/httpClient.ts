import {
  CatalogApiError,
  isApiErrorPayload,
  isLegacyServicePricing,
  type RequestTelemetry,
  type TransportMode
} from '@/types/catalog'

export interface HttpClientConfig {
  transport: TransportMode
  directOrigin: string
  timeoutMs?: number
  fetchImpl?: typeof fetch
  onTelemetry?: (entry: RequestTelemetry) => void
}

const DEFAULT_TIMEOUT_MS = 6500

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '')
}

function nowTimeString(): string {
  return new Date().toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export function buildRequestUrl(
  path: string,
  transport: TransportMode,
  directOrigin: string
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  if (transport === 'direct') {
    return `${normalizeOrigin(directOrigin)}${normalizedPath}`
  }
  return normalizedPath
}

export async function requestJson<T>(
  path: string,
  config: HttpClientConfig,
  options: {
    method?: 'GET' | 'POST'
    body?: unknown
    signal?: AbortSignal
    validate: (data: unknown) => data is T
  }
): Promise<{ data: T; telemetry: RequestTelemetry }> {
  const fetchFn = config.fetchImpl ?? globalThis.fetch
  const method = options.method ?? 'GET'
  const resolvedUrl = buildRequestUrl(path, config.transport, config.directOrigin)
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS

  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onExternalAbort = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timeoutId)
      throw new CatalogApiError({
        kind: 'ABORTED',
        message: '请求已取消',
        endpoint: resolvedUrl
      })
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  const startedAt = performance.now()
  const telemetryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

  const emitTelemetry = (entry: RequestTelemetry) => {
    config.onTelemetry?.(entry)
    return entry
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json'
    }
    let bodyStr: string | undefined
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json'
      bodyStr = JSON.stringify(options.body ?? {})
    }

    const response = await fetchFn(resolvedUrl, {
      method,
      headers,
      body: bodyStr,
      signal: controller.signal
    })

    const durationMs = Math.max(1, Math.round(performance.now() - startedAt))
    const proxyErrorHeader = response.headers?.get?.('X-Proxy-Error')
    const rawText = await response.text()

    let parsed: unknown = null
    if (rawText.trim().length > 0) {
      try {
        parsed = JSON.parse(rawText)
      } catch {
        parsed = rawText
      }
    }

    const isProxyUnreachable =
      proxyErrorHeader === 'BACKEND_UNREACHABLE' ||
      (isApiErrorPayload(parsed) && parsed.code === 'BACKEND_UNREACHABLE') ||
      ((response.status === 502 || response.status === 503 || response.status === 504) &&
        config.transport === 'proxy')

    if (isProxyUnreachable) {
      const error = new CatalogApiError({
        kind: 'NETWORK_UNREACHABLE',
        status: response.status,
        backendCode: isApiErrorPayload(parsed) ? parsed.code : 'BACKEND_UNREACHABLE',
        message:
          isApiErrorPayload(parsed) && parsed.message
            ? parsed.message
            : '无法连接到后端服务，请确认已启动 backend/start.cmd。',
        endpoint: resolvedUrl
      })
      emitTelemetry({
        id: telemetryId,
        method,
        path,
        resolvedUrl,
        transport: config.transport,
        status: response.status,
        ok: false,
        durationMs,
        timestamp: nowTimeString(),
        errorKind: error.kind,
        responsePreview: parsed ?? { error: error.message }
      })
      throw error
    }

    if (response.status === 404) {
      const payload = isApiErrorPayload(parsed) ? parsed : null
      const error = new CatalogApiError({
        kind: 'NOT_FOUND',
        status: 404,
        backendCode: payload?.code ?? 'SERVICE_NOT_FOUND',
        message: payload?.message ?? '没有这个服务项目',
        endpoint: resolvedUrl
      })
      emitTelemetry({
        id: telemetryId,
        method,
        path,
        resolvedUrl,
        transport: config.transport,
        status: 404,
        ok: false,
        durationMs,
        timestamp: nowTimeString(),
        errorKind: error.kind,
        responsePreview: parsed
      })
      throw error
    }

    if (response.status === 400) {
      const payload = isApiErrorPayload(parsed) ? parsed : null
      const error = new CatalogApiError({
        kind: 'BAD_REQUEST',
        status: 400,
        backendCode: payload?.code ?? 'INVALID_BODY',
        message: payload?.message ?? '提交的试算参数有误，请检查后重试',
        endpoint: resolvedUrl
      })
      emitTelemetry({
        id: telemetryId,
        method,
        path,
        resolvedUrl,
        transport: config.transport,
        status: 400,
        ok: false,
        durationMs,
        timestamp: nowTimeString(),
        errorKind: error.kind,
        responsePreview: parsed
      })
      throw error
    }

    if (!response.ok) {
      const payload = isApiErrorPayload(parsed) ? parsed : null
      const error = new CatalogApiError({
        kind: 'SERVER_ERROR',
        status: response.status,
        backendCode: payload?.code,
        message: payload?.message ?? `服务器返回异常状态码 HTTP ${response.status}`,
        endpoint: resolvedUrl
      })
      emitTelemetry({
        id: telemetryId,
        method,
        path,
        resolvedUrl,
        transport: config.transport,
        status: response.status,
        ok: false,
        durationMs,
        timestamp: nowTimeString(),
        errorKind: error.kind,
        responsePreview: parsed
      })
      throw error
    }

    if (!options.validate(parsed)) {
      const outdated = isLegacyServicePricing(parsed)
      const error = new CatalogApiError({
        kind: outdated ? 'OUTDATED_BACKEND' : 'INVALID_PAYLOAD',
        status: response.status,
        backendCode: outdated ? 'OUTDATED_BACKEND' : undefined,
        message: outdated
          ? '当前后端版本过旧（缺少 priorityRoomCodes / extras 字段），请重启至 0.2.0 新版后端。'
          : '后端响应格式不符合联调约定',
        endpoint: resolvedUrl
      })
      emitTelemetry({
        id: telemetryId,
        method,
        path,
        resolvedUrl,
        transport: config.transport,
        status: response.status,
        ok: false,
        durationMs,
        timestamp: nowTimeString(),
        errorKind: error.kind,
        responsePreview: parsed
      })
      throw error
    }

    const telemetry = emitTelemetry({
      id: telemetryId,
      method,
      path,
      resolvedUrl,
      transport: config.transport,
      status: response.status,
      ok: true,
      durationMs,
      timestamp: nowTimeString(),
      responsePreview: parsed
    })

    return { data: parsed, telemetry }
  } catch (err) {
    if (err instanceof CatalogApiError) {
      throw err
    }

    const durationMs = Math.max(1, Math.round(performance.now() - startedAt))

    if (err instanceof DOMException && err.name === 'AbortError' && !timedOut) {
      throw new CatalogApiError({
        kind: 'ABORTED',
        message: '请求已取消',
        endpoint: resolvedUrl
      })
    }

    const message = timedOut
      ? `请求超时（>${timeoutMs}ms），请检查后端服务状态`
      : '无法连接到后端服务，请确认已启动 backend/start.cmd'

    const error = new CatalogApiError({
      kind: 'NETWORK_UNREACHABLE',
      message,
      endpoint: resolvedUrl
    })

    emitTelemetry({
      id: telemetryId,
      method,
      path,
      resolvedUrl,
      transport: config.transport,
      status: null,
      ok: false,
      durationMs,
      timestamp: nowTimeString(),
      errorKind: error.kind,
      responsePreview: {
        error: timedOut ? 'REQUEST_TIMEOUT' : 'CONNECTION_REFUSED',
        detail: err instanceof Error ? err.message : String(err)
      }
    })

    throw error
  } finally {
    clearTimeout(timeoutId)
    options.signal?.removeEventListener('abort', onExternalAbort)
  }
}
