import type { ServicePresentation, ServiceType } from '@/types/catalog'

const BILLING_MODE_MAP: Record<string, { label: string; short: string }> = {
  TIME_PACKAGE: { label: '按时长套餐', short: '按套餐' },
  AREA: { label: '按面积', short: '按面积' }
}

export interface ServiceMedia {
  cover: string
  before: string
}

const SERVICE_MEDIA_MAP: Record<string, ServiceMedia> = {
  DAILY: {
    cover: '/images/service-daily.webp',
    before: '/images/service-daily-before.webp'
  },
  DEEP: {
    cover: '/images/service-deep.webp',
    before: '/images/service-deep-before.webp'
  },
  MOVE_IN: {
    cover: '/images/service-move-in.webp',
    before: '/images/service-move-in-before.webp'
  }
}

export function getServiceMedia(code: string): ServiceMedia | null {
  return SERVICE_MEDIA_MAP[code] ?? null
}

export function getBillingModeInfo(billingMode: string) {
  return BILLING_MODE_MAP[billingMode] ?? { label: billingMode, short: billingMode }
}

export function getServicePresentation(service: ServiceType): ServicePresentation {
  const billing = getBillingModeInfo(service.billingMode)

  if (service.code === 'DAILY') {
    return {
      accent: 'sage',
      billingLabel: billing.label,
      billingShort: billing.short,
      billingActionHint: '按固定时长套餐预约',
      dispatchBadge: '公司统一排班',
      dispatchSummary: '单人标准履约',
      scenarioTags: ['日常维护', '固定套餐'],
      highlights: [
        '客餐厅、卧室与厨卫表面日常清洁',
        '以套餐为准，后续调价不影响已确认订单',
        '由公司核对空闲档期后确认上门时间'
      ],
      workflowNote: '选套餐与时段 → 公司确认 → 模拟付款 → 上门验收',
      isTeamCoordinated: false
    }
  }

  if (service.code === 'DEEP') {
    return {
      accent: 'terracotta',
      billingLabel: billing.label,
      billingShort: billing.short,
      billingActionHint: '按房屋面积计价',
      dispatchBadge: '按面积核工时',
      dispatchSummary: '全屋深度去污',
      scenarioTags: ['深度去污', '按面积计价'],
      highlights: [
        '针对油污、边角死角与重点区域集中清洁',
        '按房屋面积与下单规则核算费用与工时',
        '完成后提交服务清单与照片供用户验收'
      ],
      workflowNote: '填面积与时段 → 公司核价排班 → 模拟付款 → 深度履约',
      isTeamCoordinated: false
    }
  }

  if (service.code === 'MOVE_IN') {
    return {
      accent: 'slate',
      billingLabel: billing.label,
      billingShort: billing.short,
      billingActionHint: '按面积计价 · 公司统一组队',
      dispatchBadge: '多人协同 · 公司组队',
      dispatchSummary: '管理员组队并指定负责人',
      scenarioTags: ['新房开荒', '多人协同', '公司组队'],
      highlights: [
        '由公司统一安排多名保洁员并指定负责人，用户不自行选人',
        '全员满足同一时段才保存排班，改期或取消整组同步生效',
        '由本单负责人汇总清单与现场照片，统一交付验收'
      ],
      workflowNote: '填面积与时段 → 管理员组队 → 整组锁定 → 负责人交付验收',
      isTeamCoordinated: true
    }
  }

  return {
    accent: 'sage',
    billingLabel: billing.label,
    billingShort: billing.short,
    billingActionHint: billing.label,
    dispatchBadge: '公司统一调度',
    dispatchSummary: '标准上门服务',
    scenarioTags: [billing.short],
    highlights: ['服务信息实时同步自服务端', '报价与排班由公司统一确认'],
    workflowNote: '选服务 → 确认时段 → 模拟付款 → 上门验收',
    isTeamCoordinated: false
  }
}
