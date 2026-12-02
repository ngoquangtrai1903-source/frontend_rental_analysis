'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ShieldAlert, CheckCircle, AlertTriangle, Droplets, TrendingUp, AlertOctagon, RotateCcw } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { FloodAuditSummary } from '@/lib/goldQueryService'

interface FloodRiskViewProps {
  filterQueryString?: string
  lang?: 'vi' | 'en'
}

export default function FloodRiskView({ filterQueryString = '', lang = 'vi' }: FloodRiskViewProps) {
  const isEn = lang === 'en'
  const locale = isEn ? 'en-US' : 'vi-VN'
  const query = useQuery({
    queryKey: ['flood-risk', filterQueryString],
    queryFn: async ({ signal }) => {
      const url = `/api/gold-query?mode=flood_risk${filterQueryString ? `&${filterQueryString}` : ''}`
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
    return auditData.wardDetails.slice(0, 12).map((zone) => ({
      ward: zone.ward,
      safeScore: zone.safeScore,
      status: zone.status,
      totalRooms: zone.totalRooms
    }))
  }, [auditData])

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
          <p>
            {isEn
              ? 'Based on recorded floods in 2022 and 2025; for reference only, not a real-time forecast.'
              : 'Tổng hợp từ dữ liệu ngập lịch sử năm 2022 và 2025, mang tính tham khảo theo khu vực.'}
          </p>
        </div>
        <span className="analysis-status">
          <span className="live-dot" />{' '}
          {loading
            ? isEn ? 'Loading…' : 'Đang tải…'
            : auditData
              ? isEn ? `${auditData.safePercentage}% low-risk` : `${auditData.safePercentage}% rủi ro thấp`
              : isEn ? 'No data' : 'Chưa có dữ liệu'}
        </span>
      </div>

      {query.isError && (
        <div role="alert" className="card data-error-state">
          <span>{isEn ? `Failed to load flood risk data: ${query.error.message}` : `Không tải được dữ liệu rủi ro ngập: ${query.error.message}`}</span>
          <button type="button" className="button secondary" onClick={() => void query.refetch()}>
            <RotateCcw size={14} /> {isEn ? 'Retry' : 'Thử tải lại'}
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="analysis-cards">
        <div className="card metric-card">
          <div className="kpi-icon green"><CheckCircle size={17} /></div>
          <span>{isEn ? 'Low-risk listings' : 'Tin có rủi ro thấp'}</span>
          <strong>{auditData ? `${auditData.safePercentage}%` : loading ? '...' : '—'}</strong>
          <small>
            {auditData
              ? isEn
                ? `${auditData.safeCount.toLocaleString(locale)} / ${auditData.totalListings.toLocaleString(locale)} listings`
                : `${auditData.safeCount.toLocaleString(locale)} / ${auditData.totalListings.toLocaleString(locale)} tin đăng`
              : loading
                ? isEn ? 'Calculating…' : 'Đang tính toán…'
                : query.isError
                  ? isEn ? 'Failed to load.' : 'Không thể tải dữ liệu.'
                  : isEn ? 'No data.' : 'Chưa có dữ liệu.'}
          </small>
        </div>
        <div className="card metric-card">
          <div className="kpi-icon blue"><Droplets size={17} /></div>
          <span>{isEn ? 'Flood records · 2022 & 2025' : 'Ghi nhận ngập · 2022 & 2025'}</span>
          <strong>{auditData ? `${(auditData.flood2022Count + auditData.flood2025Count).toLocaleString(locale)} ${isEn ? 'records' : 'lượt'}` : loading ? '...' : '—'}</strong>
          <small>{isEn ? 'Counted separately for each year' : 'Mỗi năm được tính riêng'}</small>
        </div>
        <div className="card metric-card">
          <div className="kpi-icon orange"><TrendingUp size={17} /></div>
          <span>{isEn ? 'Rent difference' : 'Chênh lệch giá thuê'}</span>
          <strong>{auditData ? `-${auditData.floodDiscountPct}%` : loading ? '...' : '—'}</strong>
          <small>{isEn ? 'Average rent discount vs. low-risk zones' : 'Mức chênh lệch giá trung bình so với vùng an toàn'}</small>
        </div>
      </div>

      {/* Visual Safety Score Chart by Ward */}
      {!loading && !query.isError && wardChartData.length > 0 && (
        <div className="card" style={{ padding: '18px 20px' }}>
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <div>
              <h2>{isEn ? 'Low-risk listing share by ward (%)' : 'Tỷ lệ tin rủi ro thấp theo phường (%)'}</h2>
              <p>{isEn ? 'Higher percentage indicates fewer flood-affected listings' : 'Tỷ lệ càng cao cho thấy khu vực ít bị ảnh hưởng bởi ngập lụt'}</p>
            </div>
          </div>
          <div style={{ width: '100%', height: Math.max(200, wardChartData.length * 28) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardChartData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line, #e8edf5)" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text-secondary, #64748b)' }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="ward"
                  width={108}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text, #17233d)' }}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, isEn ? 'Low-risk share' : 'Tỷ lệ rủi ro thấp']}
                  contentStyle={{
                    background: 'var(--surface-card, #ffffff)',
                    border: '1px solid var(--line, #e2e8f0)',
                    borderRadius: '10px',
                    padding: '8px 12px',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    fontSize: '12px',
                    color: 'var(--ink, #0f172a)'
                  }}
                />
                <Bar dataKey="safeScore" radius={[0, 6, 6, 0]} maxBarSize={18}>
                  {wardChartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.status === 'safe' ? '#10b981' : entry.status === 'warning' ? '#f59e0b' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Flood Safety List by Ward */}
      <div className="card flood-panel" style={{ padding: '20px' }}>
        <div className="flood-panel-header">
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '15px' }}>
              {isEn ? 'Flood risk by ward' : 'Chi tiết rủi ro theo phường'}
            </h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '11px' }}>
              {isEn
                ? 'Green: Low risk · Amber: Check locally · Red: Recorded flooding'
                : 'Xanh: Rủi ro thấp · Vàng: Cần kiểm tra thêm · Đỏ: Có ghi nhận ngập'}
            </p>
          </div>
          <button className="clear-filter" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RotateCcw size={14} className={query.isFetching ? 'spin-icon' : ''} /> {isEn ? 'Refresh' : 'Làm mới'}
          </button>
        </div>

        <div style={{ marginTop: '16px', display: 'grid', gap: '10px' }}>
          {loading ? (
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--muted)' }}>
              {isEn ? 'Loading ward data…' : 'Đang tải dữ liệu theo phường…'}
            </div>
          ) : query.isError ? null : auditData?.wardDetails.length ? (
            auditData.wardDetails.map((zone) => (
              <div
                key={zone.ward}
                className={`flood-zone ${zone.status}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  border: '1px solid var(--line)',
                  borderRadius: '10px'
                }}
              >
                <div
                  className="flood-zone-icon"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    display: 'grid',
                    placeItems: 'center'
                  }}
                >
                  {zone.status === 'safe' ? <CheckCircle size={18} /> : zone.status === 'warning' ? <AlertTriangle size={18} /> : <AlertOctagon size={18} />}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '13px' }}>{zone.ward}</strong>
                    <span
                      className="flood-risk-badge"
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: '999px'
                      }}
                    >
                      {zone.status === 'safe' ? (isEn ? 'Low risk' : 'Rủi ro thấp') : zone.status === 'alert' ? (isEn ? 'Recorded flooding' : 'Có ghi nhận ngập') : (isEn ? 'Check locally' : 'Cần kiểm tra thêm')}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--muted)' }}>
                      ({zone.totalRooms.toLocaleString(locale)} {isEn ? 'listings' : 'tin đăng'})
                    </span>
                  </div>
                  <p className="flood-zone-note" style={{ margin: '4px 0 0', fontSize: '11px', lineHeight: 1.4 }}>
                    {isEn ? 'Average rent: ' : 'Giá thuê TB: '}<strong>{zone.avgPriceMillion} {isEn ? 'M/mo' : 'tr/tháng'}</strong> ({zone.avgPpm2.toLocaleString(locale)} {isEn ? 'VND/m²' : 'đ/m²'}).
                  </p>
                </div>

                <div style={{ textAlign: 'right', minWidth: '90px' }}>
                  <div className={`flood-score ${zone.status}`} style={{ font: "800 16px 'Manrope', sans-serif" }}>
                    {zone.safeScore}%
                  </div>
                  <small style={{ fontSize: '10px', color: 'var(--muted)' }}>{isEn ? 'Low-risk listings' : 'Tin rủi ro thấp'}</small>
                </div>
              </div>
            ))
          ) : (
            <div role="status" className="chart-empty-state">
              {isEn ? 'No data for the selected area and filter conditions.' : 'Chưa có dữ liệu theo khu vực và điều kiện lọc đã chọn.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
