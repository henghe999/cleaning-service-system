import { describe, expect, it } from 'vitest'
import {
  fetchServiceCatalog,
  fetchServiceDetail,
  fetchServicePricing,
  requestServiceQuote
} from '@/api/catalogApi'
import { getServicePresentation } from '@/composables/useServiceMeta'
import { CatalogApiError, type RequestTelemetry, type ServiceType } from '@/types/catalog'

const SAMPLE_SERVICES: ServiceType[] = [
  {
    code: 'DAILY',
    name: '日常保洁',
    billingMode: 'TIME_PACKAGE',
    description: '按固定时长套餐预约，适合日常维护。'
  },
  {
    code: 'DEEP',
    name: '深度保洁',
    billingMode: 'AREA',
    description: '按房屋面积计价，适合需要集中清洁的住宅。'
  },
  {
    code: 'MOVE_IN',
    name: '新房开荒保洁',
    billingMode: 'AREA',
    description: '按房屋面积计价，可由公司安排多名保洁员同时上门。'
  }
]

function mockResponse(body: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
  })
}

describe('catalogApi contract & error classification', () => {
  it('reads top-level JSON array without data wrapper and emits telemetry', async () => {
    const logs: RequestTelemetry[] = []
    const { data } = await fetchServiceCatalog({
      transport: 'proxy',
      directOrigin: 'http://127.0.0.1:8080',
      fetchImpl: async () => mockResponse(SAMPLE_SERVICES, 200),
      onTelemetry: (entry) => logs.push(entry)
    })

    expect(data).toHaveLength(3)
    expect(data.map((s) => `${s.code}:${s.billingMode}`)).toEqual([
      'DAILY:TIME_PACKAGE',
      'DEEP:AREA',
      'MOVE_IN:AREA'
    ])
    expect(logs).toHaveLength(1)
    expect(logs[0].ok).toBe(true)
    expect(logs[0].status).toBe(200)
  })

  it('rejects wrapped { data: [...] } payloads to strictly enforce contract', async () => {
    await expect(
      fetchServiceCatalog({
        transport: 'proxy',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () => mockResponse({ data: SAMPLE_SERVICES }, 200)
      })
    ).rejects.toMatchObject({
      kind: 'INVALID_PAYLOAD'
    })
  })

  it('distinguishes 404 SERVICE_NOT_FOUND from network offline errors', async () => {
    try {
      await fetchServiceDetail('UNKNOWN', {
        transport: 'direct',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () =>
          mockResponse({ code: 'SERVICE_NOT_FOUND', message: '没有这个服务项目' }, 404)
      })
      expect.fail('Expected CatalogApiError')
    } catch (err) {
      expect(err).toBeInstanceOf(CatalogApiError)
      const apiErr = err as CatalogApiError
      expect(apiErr.kind).toBe('NOT_FOUND')
      expect(apiErr.status).toBe(404)
      expect(apiErr.backendCode).toBe('SERVICE_NOT_FOUND')
      expect(apiErr.message).toBe('没有这个服务项目')
    }
  })

  it('classifies Vite proxy 503 X-Proxy-Error as NETWORK_UNREACHABLE', async () => {
    await expect(
      fetchServiceCatalog({
        transport: 'proxy',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () =>
          mockResponse(
            { code: 'BACKEND_UNREACHABLE', message: '后端未启动' },
            503,
            { 'X-Proxy-Error': 'BACKEND_UNREACHABLE' }
          )
      })
    ).rejects.toMatchObject({
      kind: 'NETWORK_UNREACHABLE'
    })
  })

  it('classifies fetch TypeError (ECONNREFUSED) as NETWORK_UNREACHABLE', async () => {
    await expect(
      fetchServiceCatalog({
        transport: 'direct',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () => {
          throw new TypeError('Failed to fetch')
        }
      })
    ).rejects.toMatchObject({
      kind: 'NETWORK_UNREACHABLE'
    })
  })
})

describe('service presentation mapping', () => {
  it('maps DAILY to time package and MOVE_IN to company team-coordinated area mode', () => {
    const daily = getServicePresentation(SAMPLE_SERVICES[0])
    const deep = getServicePresentation(SAMPLE_SERVICES[1])
    const moveIn = getServicePresentation(SAMPLE_SERVICES[2])

    expect(daily.billingLabel).toBe('按时长套餐')
    expect(daily.isTeamCoordinated).toBe(false)

    expect(deep.billingLabel).toBe('按面积')
    expect(deep.isTeamCoordinated).toBe(false)

    expect(moveIn.billingLabel).toBe('按面积')
    expect(moveIn.isTeamCoordinated).toBe(true)
  })
})

describe('0.2.0 pricing & quote endpoints', () => {
  it('parses v2 pricing with priorityRoomCodes and extras', async () => {
    const { data: pricing } = await fetchServicePricing('DEEP', {
      transport: 'proxy',
      directOrigin: 'http://127.0.0.1:8080',
      fetchImpl: async () =>
        mockResponse({
          serviceCode: 'DEEP',
          billingMode: 'AREA',
          currency: 'CNY',
          areaUnitPrice: 6.5,
          packages: [],
          priorityRoomCodes: ['living', 'kitchen', 'bath'],
          priorityInstruction: '全屋按清单完成，交单前核对所选区域',
          extras: [
            {
              code: 'FRIDGE',
              name: '空冰箱内部清洁',
              description: '需提前清空；清洁内壁、隔板和抽屉。',
              unit: '台',
              unitPrice: 30.0,
              included: false
            }
          ]
        })
    })
    expect(pricing.priorityRoomCodes).toContain('kitchen')
    expect(pricing.extras).toHaveLength(1)
    expect(pricing.extras[0].included).toBe(false)
  })

  it('flags outdated backend when pricing lacks priorityRoomCodes or extras', async () => {
    await expect(
      fetchServicePricing('DEEP', {
        transport: 'proxy',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () =>
          mockResponse({
            serviceCode: 'DEEP',
            billingMode: 'AREA',
            currency: 'CNY',
            areaUnitPrice: 6.5,
            packages: []
          })
      })
    ).rejects.toMatchObject({
      kind: 'OUTDATED_BACKEND'
    })
  })

  it('parses itemized v2 quote response with baseAmount, extraLines, and total', async () => {
    let capturedBody = ''
    const { data: quote } = await requestServiceQuote(
      'DEEP',
      {
        area: 90,
        priorityRoom: 'kitchen',
        priorityNote: '请留意灶台',
        extras: [{ code: 'FRIDGE', quantity: 1 }]
      },
      {
        transport: 'proxy',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async (_url, init) => {
          capturedBody = String(init?.body ?? '')
          return mockResponse({
            serviceCode: 'DEEP',
            billingMode: 'AREA',
            currency: 'CNY',
            packageCode: null,
            quantity: 90,
            unit: '平方米',
            unitPrice: 6.5,
            total: 615.0,
            priorityRoom: 'kitchen',
            priorityNote: '请留意灶台',
            priorityInstruction: '全屋按清单完成，交单前核对所选区域',
            baseAmount: 585.0,
            extraLines: [
              {
                code: 'FRIDGE',
                name: '空冰箱内部清洁',
                unit: '台',
                quantity: 1,
                unitPrice: 30.0,
                subtotal: 30.0
              }
            ],
            extrasAmount: 30.0
          })
        }
      }
    )

    expect(JSON.parse(capturedBody)).toEqual({
      area: 90,
      priorityRoom: 'kitchen',
      priorityNote: '请留意灶台',
      extras: [{ code: 'FRIDGE', quantity: 1 }]
    })
    expect(quote.baseAmount).toBe(585)
    expect(quote.extrasAmount).toBe(30)
    expect(quote.total).toBe(615)
  })

  it('parses v2 quote response when priorityRoom and priorityInstruction are null', async () => {
    const { data: quote } = await requestServiceQuote(
      'DEEP',
      { area: 90 },
      {
        transport: 'proxy',
        directOrigin: 'http://127.0.0.1:8080',
        fetchImpl: async () =>
          mockResponse({
            serviceCode: 'DEEP',
            billingMode: 'AREA',
            currency: 'CNY',
            packageCode: null,
            quantity: 90,
            unit: '平方米',
            unitPrice: 6.5,
            total: 585.0,
            priorityRoom: null,
            priorityNote: null,
            priorityInstruction: null,
            baseAmount: 585.0,
            extraLines: [],
            extrasAmount: 0.0
          })
      }
    )

    expect(quote.priorityRoom).toBeNull()
    expect(quote.priorityInstruction).toBeNull()
    expect(quote.total).toBe(585)
  })

  it('classifies HTTP 400 INVALID_AREA and INVALID_EXTRA as BAD_REQUEST', async () => {
    await expect(
      requestServiceQuote(
        'DEEP',
        { area: -10 },
        {
          transport: 'proxy',
          directOrigin: 'http://127.0.0.1:8080',
          fetchImpl: async () =>
            mockResponse(
              {
                code: 'INVALID_AREA',
                message: '请只填写面积：大于 0、不超过 1000 平方米，最多两位小数'
              },
              400
            )
        }
      )
    ).rejects.toMatchObject({
      kind: 'BAD_REQUEST',
      status: 400,
      backendCode: 'INVALID_AREA'
    })
  })
})
