'use client'

import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

interface TrendPoint {
  period: string
  count: number
  avgPriceMillion: number
}

interface PriceSegment {
  label: string
  percentage: number
}

interface DashboardChartsProps {
  trend: TrendPoint[]
  distribution: PriceSegment[]
  total: number
  lang?: 'vi' | 'en'
}

const COLORS = ['#3078f0', '#10b981', '#f59e0b', '#8b5cf6']

function translateDistributionLabel(label: string, isEn: boolean): string {
  if (!isEn) return label
  return label
    .replace(/^Dưới\s+/i, 'Under ')
    .replace(/^Trên\s+/i, 'Over ')
    .replace(/\s*triệu/gi, 'M')
    .trim()
}

export default function DashboardCharts({ trend, distribution, total, lang = 'vi' }: DashboardChartsProps) {
  const isEn = lang === 'en'
  const locale = isEn ? 'en-US' : 'vi-VN'
  const trendTickInterval = Math.max(0, Math.ceil(trend.length / 8) - 1)
  const pie = distribution.map((item, index) => ({
    ...item,
    label: translateDistributionLabel(item.label, isEn),
    originalLabel: item.label,
    value: item.percentage,
    color: COLORS[index % COLORS.length]
  }))
  const hasDistribution = total > 0 && pie.some((item) => item.percentage > 0)

  const listingsLabel = isEn ? 'Listings' : 'Tin đăng'
  const avgRentLabel = isEn ? 'Avg rent (M)' : 'Giá TB (triệu)'

  return (
    <section className="main-grid" aria-label={isEn ? 'Overview Charts' : 'Biểu đồ tổng quan'}>
      <div className="card trend-card">
        <div className="card-header">
          <div>
            <h2>{isEn ? 'Rent over time' : 'Giá thuê theo thời gian'}</h2>
            <p>{isEn ? 'Listing volume and average monthly rent' : 'Số lượng tin đăng và giá thuê trung bình'}</p>
          </div>
        </div>
        <div className="chart-legend" aria-label={isEn ? 'Chart Legend' : 'Chú giải biểu đồ'}>
          <span><i className="legend-blue" /> {listingsLabel}</span>
          <span><i className="legend-orange" /> {avgRentLabel}</span>
        </div>
        <div className="chart-frame">
          {trend.length > 0 && total > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trend} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="listingsAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3078f0" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3078f0" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line, #e8edf5)" vertical={false} />
                <XAxis
                  dataKey="period"
                  interval={trendTickInterval}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text-secondary, #64748b)' }}
                  tickFormatter={(period: string) => {
                    const [year, month] = period.split('-')
                    return year && month ? `${month}/${year.slice(-2)}` : period
                  }}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text-secondary, #64748b)' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--chart-text-secondary, #64748b)' }}
                  tickFormatter={(v: number) => `${v}${isEn ? 'M' : 'tr'}`}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    if (typeof value !== 'number') return [String(value), String(name)]
                    const isPrice = String(name) === avgRentLabel
                    return [
                      isPrice ? `${value.toFixed(2)} ${isEn ? 'M' : 'triệu'}` : value.toLocaleString(locale),
                      String(name)
                    ]
                  }}
                  labelFormatter={(label) => `${isEn ? 'Period' : 'Thời gian'}: ${label}`}
                  contentStyle={{
                    background: 'var(--surface-card, #ffffff)',
                    border: '1px solid var(--line, #e2e8f0)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    fontSize: '12px',
                    color: 'var(--ink, #0f172a)'
                  }}
                  itemStyle={{ color: 'var(--ink, #0f172a)' }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="count"
                  name={listingsLabel}
                  stroke="#3078f0"
                  strokeWidth={2.5}
                  fill="url(#listingsAreaFill)"
                  dot={trend.length === 1 ? { r: 4 } : false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgPriceMillion"
                  name={avgRentLabel}
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={trend.length === 1 ? { r: 4 } : false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty" role="status">
              {isEn ? 'No data available in the selected period.' : 'Không có dữ liệu trong khoảng thời gian đã chọn.'}
            </div>
          )}
        </div>
      </div>

      <div className="card distribution-card">
        <div className="card-header">
          <div>
            <h2>{isEn ? 'Price Range Distribution' : 'Phân bố khoảng giá'}</h2>
            <p>{isEn ? 'Listing market share by price tier' : 'Tỷ trọng tin đăng theo phân khúc'}</p>
          </div>
        </div>
        <div className="distribution-content">
          <div className="chart-frame distribution-chart">
            {hasDistribution ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      formatter={(value: unknown) => [`${value}%`, isEn ? 'Share' : 'Tỷ trọng']}
                      contentStyle={{
                        background: 'var(--surface-card, #ffffff)',
                        border: '1px solid var(--line, #e2e8f0)',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                        fontSize: '12px',
                        color: 'var(--ink, #0f172a)'
                      }}
                      itemStyle={{ color: 'var(--ink, #0f172a)' }}
                    />
                    <Pie
                      data={pie}
                      dataKey="value"
                      nameKey="label"
                      innerRadius="60%"
                      outerRadius="84%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {pie.map((item) => (
                        <Cell key={item.label} fill={item.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="chart-center" aria-label={`${total.toLocaleString(locale)} ${isEn ? 'listings' : 'tin đăng'}`}>
                  <strong>{total.toLocaleString(locale)}</strong>
                  <small>{isEn ? 'listings' : 'tin đăng'}</small>
                </div>
              </>
            ) : (
              <div className="chart-empty" role="status">
                {isEn ? 'Insufficient data to classify price tiers.' : 'Chưa đủ dữ liệu để phân loại khoảng giá.'}
              </div>
            )}
          </div>
          {hasDistribution && (
            <div className="donut-legend">
              {pie.map((item) => (
                <span key={item.label}>
                  <i style={{ background: item.color }} />
                  {item.label}: {item.percentage}%
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
