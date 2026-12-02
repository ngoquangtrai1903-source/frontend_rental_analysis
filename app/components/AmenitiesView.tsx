'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Home } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

const AMENITY_LABELS: Record<string, { vi: string; en: string }> = {
  has_balcony: { vi: 'Ban công', en: 'Balcony' },
  free_hours: { vi: 'Giờ tự do', en: '24/7 access' },
  has_camera_security: { vi: 'Camera an ninh', en: 'Security cameras' },
  has_elevator: { vi: 'Thang máy', en: 'Elevator' },
  has_mezzanine: { vi: 'Gác lửng', en: 'Mezzanine' },
  private_bathroom: { vi: 'Vệ sinh riêng', en: 'Private bathroom' },
  wifi: { vi: 'Wi-Fi', en: 'Wi-Fi' },
  has_parking: { vi: 'Chỗ để xe', en: 'Parking' },
  has_window: { vi: 'Cửa sổ', en: 'Window' }
}

interface AmenityLiftItem {
  key: string
  label: string
  countWith: number
  countWithout: number
  avgPriceWithMillion: number
  avgPriceWithoutMillion: number
  liftPct: number
  ppm2With: number
  ppm2Without: number
}

interface AmenitiesViewProps {
  filterQueryString?: string
  onCategoryChange: (category: string) => void
  lang?: 'vi' | 'en'
}

export default function AmenitiesView({ filterQueryString = '', onCategoryChange, lang = 'vi' }: AmenitiesViewProps) {
  const isEn = lang === 'en'
  const filterCategory = new URLSearchParams(filterQueryString).get('category_name') || 'all'
  const query = useQuery({
    queryKey: ['amenity-lifts', filterCategory, filterQueryString],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams(filterQueryString)
      params.set('mode', 'amenities')

      const amenitiesRes = await fetch(`/api/gold-query?${params.toString()}`, { signal })
      if (!amenitiesRes.ok) {
        const response = await amenitiesRes.json().catch(() => ({}))
        throw new Error(response.message || response.error || (isEn ? `Server error (${amenitiesRes.status})` : `Lỗi máy chủ (${amenitiesRes.status})`))
      }
      const amenitiesJson = await amenitiesRes.json()
      if (!Array.isArray(amenitiesJson)) {
        throw new Error(isEn ? 'Invalid amenities analysis response.' : 'Dữ liệu phân tích tiện ích trả về không hợp lệ.')
      }
      return amenitiesJson as AmenityLiftItem[]
    }
  })
  const amenitiesData = query.data ?? []
  const loading = query.isLoading

  const chartData = useMemo(
    () =>
      amenitiesData.map((item) => ({
        name: isEn ? (AMENITY_LABELS[item.key]?.en ?? item.label) : (AMENITY_LABELS[item.key]?.vi ?? item.label),
        liftPct: item.liftPct,
        withPrice: item.avgPriceWithMillion,
        withoutPrice: item.avgPriceWithoutMillion
      })),
    [amenitiesData, isEn]
  )

  return (
    <div className="workspace-view">
      <div className="workspace-hero">
        <div className="workspace-hero-icon">
          <Home size={22} />
        </div>
        <div>
          <h2>
            {isEn ? 'Amenity Value & Rent Impact' : 'Giá trị gia tăng theo tiện ích'}
          </h2>
          <p>
            {isEn
              ? 'Compare average monthly rent with and without each amenity.'
              : 'So sánh giá thuê trung bình giữa nhóm có và không có tiện ích.'}
          </p>
        </div>
        <span className="analysis-status">
          <span className="live-dot" />{' '}
          {loading
            ? isEn ? 'Loading…' : 'Đang tải…'
            : query.isError
              ? isEn ? 'Failed to load' : 'Tải thất bại'
              : isEn ? `${amenitiesData.length} amenities` : `${amenitiesData.length} tiện ích`}
        </span>
      </div>

      {query.isError && (
        <div role="alert" className="card data-error-state">
          <span>{isEn ? 'Unable to load amenity data. Please try again.' : 'Không tải được dữ liệu tiện ích. Vui lòng thử lại.'}</span>
          <button type="button" className="button secondary" onClick={() => void query.refetch()}>
            {isEn ? 'Retry' : 'Thử tải lại'}
          </button>
        </div>
      )}

      {/* Category selector */}
      <div className="toolbar" style={{ margin: '6px 0 0' }}>
        <div className="tabs" role="tablist" aria-label={isEn ? 'Property type filter' : 'Lọc theo loại hình'}>
          <button
            role="tab"
            aria-selected={filterCategory === 'all'}
            className={`tab ${filterCategory === 'all' ? 'active' : ''}`}
            onClick={() => onCategoryChange('')}
          >
            {isEn ? 'All types' : 'Tất cả'}
          </button>
          <button
            role="tab"
            aria-selected={filterCategory === 'Căn hộ/Chung cư'}
            className={`tab ${filterCategory === 'Căn hộ/Chung cư' ? 'active' : ''}`}
            onClick={() => onCategoryChange('Căn hộ/Chung cư')}
          >
            {isEn ? 'Apartments' : 'Căn hộ'}
          </button>
          <button
            role="tab"
            aria-selected={filterCategory === 'Phòng trọ'}
            className={`tab ${filterCategory === 'Phòng trọ' ? 'active' : ''}`}
            onClick={() => onCategoryChange('Phòng trọ')}
          >
            {isEn ? 'Rental rooms' : 'Phòng trọ'}
          </button>
        </div>
      </div>

      {/* Visual Price Lift Chart */}
      {!loading && !query.isError && chartData.length > 0 && (
        <div className="card" style={{ padding: '18px 20px' }}>
          <div className="card-header" style={{ marginBottom: '12px' }}>
            <div>
              <h2>{isEn ? 'Rent premium by amenity (%)' : 'Mức chênh lệch giá theo tiện ích (%)'}</h2>
              <p>{isEn ? 'Percentage difference in average rent when the amenity is present' : 'Phần trăm chênh lệch giá thuê trung bình khi có tiện ích'}</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 24, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line, #e8edf5)" horizontal={false} />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text-secondary, #64748b)' }}
                  tickFormatter={(v: number) => `${v > 0 ? '+' : ''}${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text, #17233d)' }}
                />
                <ReferenceLine x={0} stroke="var(--muted, #94a3b8)" />
                <Tooltip
                  formatter={(value: unknown) => {
                    const num = typeof value === 'number' ? value : 0
                    return [`${num > 0 ? '+' : ''}${num}%`, isEn ? 'Price difference' : 'Chênh lệch giá']
                  }}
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
                <Bar dataKey="liftPct" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.liftPct >= 0 ? '#3078f0' : '#f59e0b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Amenity Lift Cards Grid */}
      {loading ? (
        <div className="lift-grid" role="status" aria-label={isEn ? 'Loading amenities' : 'Đang tải tiện ích'}>
          {Array.from({ length: 6 }, (_, idx) => (
            <div key={idx} className="lift-skeleton-card" aria-hidden="true" />
          ))}
        </div>
      ) : (
        <div className="lift-grid">
          {amenitiesData.map((item) => {
            const displayLabel = isEn
              ? (AMENITY_LABELS[item.key]?.en ?? item.label)
              : (AMENITY_LABELS[item.key]?.vi ?? item.label)
            const total = item.countWith + item.countWithout
            const coveragePct = total > 0 ? Math.round((item.countWith / total) * 100) : 0

            return (
              <div className="lift-card" key={item.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '13px' }}>{displayLabel}</strong>
                  <span className={`lift-badge ${item.liftPct > 0 ? 'positive' : 'neutral'}`}>
                    {item.liftPct > 0 ? `+${item.liftPct}%` : `${item.liftPct}%`}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '6px' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--muted)' }}>{isEn ? 'With amenity' : 'Có tiện ích'}</span>
                    <div style={{ font: "800 18px 'Manrope', sans-serif", color: 'var(--blue)' }}>
                      {item.avgPriceWithMillion} {isEn ? 'M' : 'tr'}
                    </div>
                    <small style={{ fontSize: '10px', color: 'var(--muted)' }}>
                      {item.ppm2With.toLocaleString(isEn ? 'en-US' : 'vi-VN')} {isEn ? 'VND/m²' : 'đ/m²'}
                    </small>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '10px', color: 'var(--muted)' }}>{isEn ? 'Without' : 'Không có'}</span>
                    <div style={{ font: "700 15px 'Manrope', sans-serif", color: 'var(--muted)' }}>
                      {item.avgPriceWithoutMillion} {isEn ? 'M' : 'tr'}
                    </div>
                    <small style={{ fontSize: '10px', color: 'var(--muted)' }}>
                      {item.ppm2Without.toLocaleString(isEn ? 'en-US' : 'vi-VN')} {isEn ? 'VND/m²' : 'đ/m²'}
                    </small>
                  </div>
                </div>

                {/* Coverage bar */}
                <div style={{ marginTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '4px', color: 'var(--muted)' }}>
                    <span>{isEn ? `${item.countWith.toLocaleString('en-US')} listings` : `${item.countWith.toLocaleString('vi-VN')} tin có tiện ích`}</span>
                    <span>{coveragePct}%</span>
                  </div>
                  <div className="summary-track">
                    <span
                      style={{
                        width: `${coveragePct}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            )
          })}

          {!query.isError && amenitiesData.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--muted)' }}>
              {isEn ? 'No amenity data available for the current filters.' : 'Không có dữ liệu phân tích tiện ích cho bộ lọc hiện tại.'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
