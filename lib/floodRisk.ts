export interface FloodRiskCounts {
  low: number
  moderate: number
  high: number
  unknown: number
}

export interface WardFloodAudit {
  ward: string
  totalRooms: number
  riskCounts: FloodRiskCounts
  flood2022Count: number
  flood2025Count: number
  avgPriceMillion: number
  avgPpm2: number
}

export interface FloodAuditSummary {
  totalListings: number
  riskCounts: FloodRiskCounts
  flood2022Count: number
  flood2025Count: number
  wardDetails: WardFloodAudit[]
}

export interface FloodRiskAuditRow {
  ward_name: string | null
  flood_risk_label: number | null
  flooded_2022: boolean | null
  flooded_2025: boolean | null
  price_vnd: number | null
  price_per_m2_vnd: number | null
}

interface WardFloodAuditAccumulator {
  totalRooms: number
  riskCounts: FloodRiskCounts
  flood2022Count: number
  flood2025Count: number
  priceSum: number
  priceCount: number
  pricePerM2Sum: number
  pricePerM2Count: number
}

function createRiskCounts(): FloodRiskCounts {
  return { low: 0, moderate: 0, high: 0, unknown: 0 }
}

function countRiskLevel(counts: FloodRiskCounts, label: number | null) {
  if (label === 0) counts.low++
  else if (label === 1) counts.moderate++
  else if (label === 2) counts.high++
  else counts.unknown++
}

function isValidPrice(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 500_000 && value < 60_000_000
}

export function summarizeFloodRiskRows(rows: FloodRiskAuditRow[]): FloodAuditSummary {
  const riskCounts = createRiskCounts()
  const wards = new Map<string, WardFloodAuditAccumulator>()
  let flood2022Count = 0
  let flood2025Count = 0

  for (const row of rows) {
    countRiskLevel(riskCounts, row.flood_risk_label)
    if (row.flooded_2022) flood2022Count++
    if (row.flooded_2025) flood2025Count++

    const ward = row.ward_name || 'Khác'
    let stats = wards.get(ward)
    if (!stats) {
      stats = {
        totalRooms: 0,
        riskCounts: createRiskCounts(),
        flood2022Count: 0,
        flood2025Count: 0,
        priceSum: 0,
        priceCount: 0,
        pricePerM2Sum: 0,
        pricePerM2Count: 0
      }
      wards.set(ward, stats)
    }

    stats.totalRooms++
    countRiskLevel(stats.riskCounts, row.flood_risk_label)
    if (row.flooded_2022) stats.flood2022Count++
    if (row.flooded_2025) stats.flood2025Count++
    if (isValidPrice(row.price_vnd)) {
      stats.priceSum += row.price_vnd
      stats.priceCount++
    }
    if (row.price_per_m2_vnd !== null && Number.isFinite(row.price_per_m2_vnd) && row.price_per_m2_vnd > 10_000) {
      stats.pricePerM2Sum += row.price_per_m2_vnd
      stats.pricePerM2Count++
    }
  }

  const wardDetails = Array.from(wards, ([ward, stats]): WardFloodAudit => ({
    ward,
    totalRooms: stats.totalRooms,
    riskCounts: stats.riskCounts,
    flood2022Count: stats.flood2022Count,
    flood2025Count: stats.flood2025Count,
    avgPriceMillion: stats.priceCount > 0
      ? Number(((stats.priceSum / stats.priceCount) / 1_000_000).toFixed(1))
      : 0,
    avgPpm2: stats.pricePerM2Count > 0
      ? Math.round(stats.pricePerM2Sum / stats.pricePerM2Count)
      : 0
  })).sort((a, b) => b.totalRooms - a.totalRooms)

  return {
    totalListings: rows.length,
    riskCounts,
    flood2022Count,
    flood2025Count,
    wardDetails
  }
}
