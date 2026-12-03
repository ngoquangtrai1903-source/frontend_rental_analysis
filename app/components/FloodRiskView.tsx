'use client'

import { useMemo, type CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Droplets, MapPin, RotateCcw, ShieldAlert } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { FloodAuditSummary, FloodRiskCounts, WardFloodAudit } from '@/lib/floodRisk'

interface FloodRiskViewProps {
  filterQueryString?: string
  wardFilter?: string
  floodRiskFilter?: string
  lang?: 'vi' | 'en'
}

type RiskTierKey = keyof FloodRiskCounts

const riskTiers: Array<{
  key: RiskTierKey
  labelVi: string
  labelEn: string
  color: string
}> = [
  { key: 'low', labelVi: 'Thấp', labelEn: 'Low', color: '#26966d' },
  { key: 'moderate', labelVi: 'Trung bình', labelEn: 'Moderate', color: '#d58a26' },
  { key: 'high', labelVi: 'Cao', labelEn: 'High', color: '#c54343' },
  { key: 'unknown', labelVi: 'Chưa phân loại', labelEn: 'Unclassified', color: '#8290a5' }
]

function getSelectedRiskKey(value: string): RiskTierKey | null {
  if (value === '0') return 'low'
  if (value === '1') return 'moderate'
  if (value === '2') return 'high'
  return null
}

function getWardRiskCount(ward: WardFloodAudit, key: RiskTierKey) {
  return ward.riskCounts[key]
}

export default function FloodRiskView({
  filterQueryString = '',
  wardFilter = '',
  floodRiskFilter = '',
  lang = 'vi'
}: FloodRiskViewProps) {
  const isEn = lang === 'en'
  const locale = isEn ? 'en-US' : 'vi-VN'
  const selectedRiskKey = getSelectedRiskKey(floodRiskFilter)
  const auditFilterQueryString = useMemo(() => {
    const params = new URLSearchParams(filterQueryString)
    params.delete('flood_risk_label')
    return params.toString()
  }, [filterQueryString])
  const query = useQuery({
    queryKey: ['flood-risk', auditFilterQueryString],
    queryFn: async ({ signal }) => {
      const url = `/api/gold-query?mode=flood_risk${auditFilterQueryString ? `&${auditFilterQueryString}` : ''}`
      const res = await fetch(url, { signal })
      if (!res.ok) {
        const response = await res.json().catch(() => ({}))
        throw new Error(response.message || response.error || (isEn ? `Server error (${res.status})` : `Lỗi máy chủ (${res.status})`))
      }
      const json: FloodAuditSummary = await res.json()
      if (!Array.isArray(json.wardDetails)) {
        throw new Error(isEn ? 'Invalid flood risk data format.' : 'Dữ liệu rủi ro ngập trả về không hợp lệ.')
      }
      return json
    }
  })
  const auditData = query.data
  const loading = query.isLoading

  const wardChartData = useMemo(() => {
    if (!auditData?.wardDetails) return []
    const rows = [...auditData.wardDetails]
    if (selectedRiskKey) {
      rows.sort((a, b) => getWardRiskCount(b, selectedRiskKey) - getWardRiskCount(a, selectedRiskKey))
    }
    return rows.slice(0, 12)
  }, [auditData, selectedRiskKey])
  const visibleRiskTiers = selectedRiskKey
    ? riskTiers.filter((tier) => tier.key === selectedRiskKey)
    : riskTiers
  const totalListings = auditData?.totalListings ?? 0
  const selectedRiskLabel = selectedRiskKey
    ? riskTiers.find((tier) => tier.key === selectedRiskKey)?.[isEn ? 'labelEn' : 'labelVi']
    : null

  return (
    <div className="workspace-view">
      <div className="workspace-hero">
        <div className="workspace-hero-icon">
          <ShieldAlert size={22} />
        </div>
        <div>
          <h2>
            {isEn ? 'Flood Risk & Housing Safety' : 'Rủi ro ngập lụt & An toàn khu vực'}
          </h2>
        </div>
        <div className="flood-scope-status" aria-live="polite">
          <strong>{loading ? '…' : totalListings.toLocaleString(locale)}</strong>
          <span>{isEn ? 'listings match area and other filters' : 'tin khớp khu vực và các điều kiện khác'}</span>
        </div>
      </div>

      {query.isError && (
        <div role="alert" className="card data-error-state">
          <span>{isEn ? `Failed to load flood risk data: ${query.error.message}` : `Không tải được dữ liệu rủi ro ngập: ${query.error.message}`}</span>
          <button type="button" className="button secondary" onClick={() => void query.refetch()}>
            <RotateCcw size={14} /> {isEn ? 'Retry' : 'Thử tải lại'}
          </button>
        </div>
      )}

      <section className="flood-risk-summary" aria-label={isEn ? 'Listings by risk level' : 'Tin đăng theo mức rủi ro'}>
        {riskTiers.map((tier) => {
          const count = auditData?.riskCounts[tier.key] ?? 0
          const percentage = totalListings > 0 ? (count / totalListings) * 100 : 0
          const isSelected = selectedRiskKey === tier.key
          return (
            <article
              key={tier.key}
              className={`card flood-risk-metric ${isSelected ? 'selected' : ''}`}
              style={{ '--flood-tier-color': tier.color } as CSSProperties}
            >
              <span className="flood-risk-metric-label">{isEn ? tier.labelEn : tier.labelVi}</span>
              <strong>{loading ? '…' : count.toLocaleString(locale)}</strong>
              <small>
                {loading
                  ? isEn ? 'Calculating…' : 'Đang tính…'
                  : `${percentage.toFixed(1)}% ${isEn ? 'of matching listings' : 'trên tổng tin phù hợp'}`}
              </small>
            </article>
          )
        })}
      </section>

     

      <section className="flood-history-strip" aria-label={isEn ? 'Historical flood records' : 'Ghi nhận ngập lịch sử'}>
        <div><Droplets size={16} /><span>{isEn ? 'Historical records' : 'Ghi nhận ngập lịch sử'}</span></div>
        <strong>{isEn ? '2022' : 'Năm 2022'}: {loading ? '…' : (auditData?.flood2022Count ?? 0).toLocaleString(locale)}</strong>
        <strong>{isEn ? '2025' : 'Năm 2025'}: {loading ? '…' : (auditData?.flood2025Count ?? 0).toLocaleString(locale)}</strong>
        <small>{isEn ? 'A listing may be recorded in both years.' : 'Một tin có thể được ghi nhận ở cả hai năm.'}</small>
      </section>

      {!loading && !query.isError && wardChartData.length > 0 && (
        <section className="card flood-chart-card" aria-labelledby="flood-chart-title">
          <div className="card-header flood-chart-header">
            <div>
              <h2 id="flood-chart-title">
                {selectedRiskKey
                  ? isEn
                    ? `${selectedRiskLabel} risk listings by ward`
                    : `Tin rủi ro ${selectedRiskLabel?.toLowerCase()} theo phường`
                  : wardFilter
                    ? isEn ? `Risk mix in ${wardFilter}` : `Cơ cấu rủi ro tại ${wardFilter}`
                    : isEn ? 'Listings by ward and risk level' : 'Số tin theo phường và mức rủi ro'}
              </h2>
              <p>
                {selectedRiskKey
                  ? isEn ? 'Bar length is the number of matching listings.' : 'Độ dài thanh là số tin khớp mức rủi ro đã chọn.'
                  : isEn ? 'Each segment is a listing count; hover or focus to inspect values.' : 'Mỗi phần màu là số tin; di chuột hoặc tập trung để xem số liệu.'}
              </p>
            </div>
          </div>
          <div className="flood-chart-legend">
            {visibleRiskTiers.map((tier) => (
              <span key={tier.key}>
                <i style={{ backgroundColor: tier.color }} />
                {isEn ? tier.labelEn : tier.labelVi}
              </span>
            ))}
          </div>
          <div className="flood-chart" style={{ height: Math.max(220, Math.min(420, wardChartData.length * 38)) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardChartData} layout="vertical" margin={{ top: 4, right: 18, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line, #e8edf5)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted, #64748b)' }}
                  tickFormatter={(value: number) => value.toLocaleString(locale)}
                />
                <YAxis
                  type="category"
                  dataKey="ward"
                  width={108}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--ink, #17233d)' }}
                />
                <Tooltip
                  formatter={(value: unknown, name: string) => [
                    `${Number(value).toLocaleString(locale)} ${isEn ? 'listings' : 'tin'}`,
                    name
                  ]}
                  contentStyle={{
                    background: 'var(--sidebar, #ffffff)',
                    border: '1px solid var(--line, #e2e8f0)',
                    borderRadius: '9px',
                    fontSize: '12px',
                    color: 'var(--ink, #17233d)'
                  }}
                />
                {visibleRiskTiers.map((tier) => (
                  <Bar
                    key={tier.key}
                    dataKey={`riskCounts.${tier.key}`}
                    name={isEn ? tier.labelEn : tier.labelVi}
                    stackId={selectedRiskKey ? undefined : 'risk'}
                    fill={tier.color}
                    radius={selectedRiskKey ? [0, 5, 5, 0] : undefined}
                    maxBarSize={20}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Per-ward counts make the selected risk level's denominator explicit. */}
      <section className="card flood-panel">
        <div className="flood-panel-header">
          <div>
            <h3>{isEn ? 'Ward-level breakdown' : 'Chi tiết theo phường'}</h3>
            <p>
              {isEn
                ? 'Counts and shares use the matching listings for each ward.'
                : 'Số tin và tỷ lệ được tính trên tổng tin phù hợp trong từng phường.'}
            </p>
          </div>
          <button type="button" className="button secondary flood-refresh" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RotateCcw size={14} className={query.isFetching ? 'spin-icon' : ''} /> {isEn ? 'Refresh' : 'Làm mới'}
          </button>
        </div>

        <div className="flood-zone-list">
          {loading ? (
            <div className="flood-empty" role="status">
              {isEn ? 'Loading ward data…' : 'Đang tải dữ liệu theo phường…'}
            </div>
          ) : query.isError ? null : auditData?.wardDetails.length ? (
            auditData.wardDetails.map((zone) => {
              const focusCount = selectedRiskKey ? zone.riskCounts[selectedRiskKey] : zone.totalRooms
              const focusPercentage = zone.totalRooms > 0 ? (focusCount / zone.totalRooms) * 100 : 0
              return (
                <article key={zone.ward} className="flood-zone">
                  <div className="flood-zone-heading">
                    <span className="flood-zone-icon"><MapPin size={17} /></span>
                    <div className="flood-zone-name">
                      <strong>{zone.ward}</strong>
                      <small>{zone.totalRooms.toLocaleString(locale)} {isEn ? 'matching listings' : 'tin phù hợp'}</small>
                    </div>
                    <div className="flood-zone-focus">
                      <strong>{focusCount.toLocaleString(locale)}</strong>
                      <small>
                        {selectedRiskKey
                          ? `${focusPercentage.toFixed(1)}% ${isEn ? `of ${zone.totalRooms} listings` : `trên ${zone.totalRooms} tin`}`
                          : isEn ? 'listings in scope' : 'tin trong phạm vi lọc'}
                      </small>
                    </div>
                  </div>
                  <div className="flood-zone-breakdown" aria-label={isEn ? `Risk breakdown in ${zone.ward}` : `Phân bố rủi ro tại ${zone.ward}`}>
                    {riskTiers.map((tier) => {
                      const count = zone.riskCounts[tier.key]
                      const percentage = zone.totalRooms > 0 ? (count / zone.totalRooms) * 100 : 0
                      const isSelected = selectedRiskKey === tier.key
                      return (
                        <div
                          key={tier.key}
                          className={`flood-zone-tier ${isSelected ? 'selected' : ''}`}
                          style={{ '--flood-tier-color': tier.color } as CSSProperties}
                        >
                          <span>{isEn ? tier.labelEn : tier.labelVi}</span>
                          <strong>{count.toLocaleString(locale)}</strong>
                          <small>{percentage.toFixed(1)}%</small>
                        </div>
                      )
                    })}
                  </div>
                  <p className="flood-zone-note">
                    {isEn ? 'Average rent: ' : 'Giá thuê TB: '}
                    <strong>{zone.avgPriceMillion.toLocaleString(locale)} {isEn ? 'M/month' : 'triệu/tháng'}</strong>
                    <span> · </span>
                    {zone.avgPpm2.toLocaleString(locale)} {isEn ? 'VND/m²' : 'đ/m²'}
                  </p>
                </article>
              )
            })
          ) : (
            <div role="status" className="flood-empty">
              {isEn ? 'No data for the selected area and filter conditions.' : 'Chưa có dữ liệu theo khu vực và điều kiện lọc đã chọn.'}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
