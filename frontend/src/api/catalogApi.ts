import {
  isQuoteResponse,
  isServicePricing,
  isServiceType,
  isServiceTypeList,
  type QuoteRequest,
  type QuoteResponse,
  type RequestTelemetry,
  type ServicePricing,
  type ServiceType
} from '@/types/catalog'
import { requestJson, type HttpClientConfig } from './httpClient'

export const SERVICE_CATALOG_PATH = '/api/v1/services'

export function fetchServiceCatalog(
  config: HttpClientConfig,
  signal?: AbortSignal
): Promise<{ data: ServiceType[]; telemetry: RequestTelemetry }> {
  return requestJson<ServiceType[]>(SERVICE_CATALOG_PATH, config, {
    signal,
    validate: isServiceTypeList
  })
}

export function fetchServiceDetail(
  code: string,
  config: HttpClientConfig,
  signal?: AbortSignal
): Promise<{ data: ServiceType; telemetry: RequestTelemetry }> {
  const safeCode = encodeURIComponent(code)
  return requestJson<ServiceType>(`${SERVICE_CATALOG_PATH}/${safeCode}`, config, {
    signal,
    validate: isServiceType
  })
}

export function fetchServicePricing(
  code: string,
  config: HttpClientConfig,
  signal?: AbortSignal
): Promise<{ data: ServicePricing; telemetry: RequestTelemetry }> {
  const safeCode = encodeURIComponent(code)
  return requestJson<ServicePricing>(`${SERVICE_CATALOG_PATH}/${safeCode}/pricing`, config, {
    signal,
    validate: isServicePricing
  })
}

export function requestServiceQuote(
  code: string,
  payload: QuoteRequest,
  config: HttpClientConfig,
  signal?: AbortSignal
): Promise<{ data: QuoteResponse; telemetry: RequestTelemetry }> {
  const safeCode = encodeURIComponent(code)
  return requestJson<QuoteResponse>(`${SERVICE_CATALOG_PATH}/${safeCode}/quote`, config, {
    method: 'POST',
    body: payload,
    signal,
    validate: isQuoteResponse
  })
}
