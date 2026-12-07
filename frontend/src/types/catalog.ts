export type KnownBillingMode = 'TIME_PACKAGE' | 'AREA'

export interface ServiceType {
  code: string
  name: string
  billingMode: KnownBillingMode | (string & {})
  description: string
}

export interface PricingPackage {
  code: string
  hours: number
  price: number
}

export interface PricingExtraOption {
  code: string
  name: string
  description: string
  unit: string
  unitPrice: number
  included: boolean
}

export interface ServicePricing {
  serviceCode: string
  billingMode: KnownBillingMode | (string & {})
  currency: string
  areaUnitPrice: number | null
  packages: PricingPackage[]
  priorityRoomCodes: string[]
  priorityInstruction: string
  extras: PricingExtraOption[]
}

export interface QuoteExtraInput {
  code: string
  quantity: number
}

export type QuoteRequest =
  | {
      packageCode: string
      priorityRoom?: string
      priorityNote?: string
      extras?: QuoteExtraInput[]
    }
  | {
      area: number
      priorityRoom?: string
      priorityNote?: string
      extras?: QuoteExtraInput[]
    }

export interface QuoteExtraLine {
  code: string
  name: string
  unit: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface QuoteResponse {
  serviceCode: string
  billingMode: KnownBillingMode | (string & {})
  currency: string
  packageCode: string | null
  quantity: number
  unit: string
  unitPrice: number
  total: number
  priorityRoom: string | null
  priorityNote: string | null
  priorityInstruction: string | null
  baseAmount: number
  extraLines: QuoteExtraLine[]
  extrasAmount: number
}

export interface ApiErrorPayload {
  code: string
  message: string
}

export type CatalogErrorKind =
  | 'NETWORK_UNREACHABLE'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'SERVER_ERROR'
  | 'INVALID_PAYLOAD'
  | 'OUTDATED_BACKEND'
  | 'ABORTED'

export class CatalogApiError extends Error {
  readonly kind: CatalogErrorKind
  readonly status?: number
  readonly backendCode?: string
  readonly endpoint: string

  constructor(options: {
    kind: CatalogErrorKind
    message: string
    endpoint: string
    status?: number
    backendCode?: string
  }) {
    super(options.message)
    this.name = 'CatalogApiError'
    this.kind = options.kind
    this.status = options.status
    this.backendCode = options.backendCode
    this.endpoint = options.endpoint
  }
}

export type TransportMode = 'proxy' | 'direct'

export interface RequestTelemetry {
  id: string
  method: 'GET' | 'POST'
  path: string
  resolvedUrl: string
  transport: TransportMode
  status: number | null
  ok: boolean
  durationMs: number
  timestamp: string
  errorKind?: CatalogErrorKind
  responsePreview: unknown
}

export interface ServicePresentation {
  accent: 'sage' | 'terracotta' | 'slate'
  billingLabel: string
  billingShort: string
  billingActionHint: string
  dispatchBadge: string
  dispatchSummary: string
  scenarioTags: string[]
  highlights: string[]
  workflowNote: string
  isTeamCoordinated: boolean
}

export const ROOM_LABEL_MAP: Record<string, string> = {
  living: '客餐厅',
  balcony: '阳台',
  bed1: '主卧',
  bed2: '次卧',
  bed3: '次卧 / 书房',
  study: '书房',
  kitchen: '厨房',
  bath: '卫浴'
}

export function getRoomLabel(code: string | null | undefined): string {
  if (!code) return '无特别偏好'
  return ROOM_LABEL_MAP[code] ?? code
}

export function isServiceType(value: unknown): value is ServiceType {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.code === 'string' &&
    v.code.length > 0 &&
    typeof v.name === 'string' &&
    typeof v.billingMode === 'string' &&
    typeof v.description === 'string'
  )
}

export function isServiceTypeList(value: unknown): value is ServiceType[] {
  return Array.isArray(value) && value.every(isServiceType)
}

export function isPricingPackage(value: unknown): value is PricingPackage {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.code === 'string' &&
    typeof v.hours === 'number' &&
    typeof v.price === 'number'
  )
}

export function isPricingExtraOption(value: unknown): value is PricingExtraOption {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.code === 'string' &&
    typeof v.name === 'string' &&
    typeof v.description === 'string' &&
    typeof v.unit === 'string' &&
    typeof v.unitPrice === 'number' &&
    typeof v.included === 'boolean'
  )
}

export function isLegacyServicePricing(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.serviceCode === 'string' &&
    typeof v.billingMode === 'string' &&
    typeof v.currency === 'string' &&
    'packages' in v &&
    'areaUnitPrice' in v &&
    (!Array.isArray(v.priorityRoomCodes) || !Array.isArray(v.extras))
  )
}

export function isServicePricing(value: unknown): value is ServicePricing {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.serviceCode === 'string' &&
    typeof v.billingMode === 'string' &&
    typeof v.currency === 'string' &&
    (v.areaUnitPrice === null || typeof v.areaUnitPrice === 'number') &&
    Array.isArray(v.packages) &&
    v.packages.every(isPricingPackage) &&
    Array.isArray(v.priorityRoomCodes) &&
    v.priorityRoomCodes.every((c) => typeof c === 'string') &&
    typeof v.priorityInstruction === 'string' &&
    Array.isArray(v.extras) &&
    v.extras.every(isPricingExtraOption)
  )
}

export function isQuoteExtraLine(value: unknown): value is QuoteExtraLine {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.code === 'string' &&
    typeof v.name === 'string' &&
    typeof v.unit === 'string' &&
    typeof v.quantity === 'number' &&
    typeof v.unitPrice === 'number' &&
    typeof v.subtotal === 'number'
  )
}

export function isQuoteResponse(value: unknown): value is QuoteResponse {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.serviceCode === 'string' &&
    typeof v.billingMode === 'string' &&
    typeof v.currency === 'string' &&
    (v.packageCode === null || typeof v.packageCode === 'string') &&
    typeof v.quantity === 'number' &&
    typeof v.unit === 'string' &&
    typeof v.unitPrice === 'number' &&
    typeof v.total === 'number' &&
    (v.priorityRoom === null || typeof v.priorityRoom === 'string') &&
    (v.priorityNote === null || typeof v.priorityNote === 'string') &&
    (v.priorityInstruction === null || typeof v.priorityInstruction === 'string') &&
    typeof v.baseAmount === 'number' &&
    Array.isArray(v.extraLines) &&
    v.extraLines.every(isQuoteExtraLine) &&
    typeof v.extrasAmount === 'number'
  )
}

export function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.code === 'string' && typeof v.message === 'string'
}
