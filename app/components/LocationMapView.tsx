'use client'

import { useCallback, useState } from 'react'
import {
  MapPin,
  Navigation,
  DollarSign,
  Home,
  X
} from 'lucide-react'
import { MapRentalPoint } from '@/lib/goldQueryService'
import useRentalMapData from '@/app/hooks/useRentalMapData'
import RentalMapbox from './RentalMapbox'
import { getPriceTierTheme, getFloodRiskBadge, formatVndPrice, translateCategoryName } from './MapMarkerPopup'
import { getNearestBeachName, getNearestUniversityName } from '../../lib/locationPlaces'
import GoogleMapsActions from './GoogleMapsActions'

interface LocationMapViewProps {
  filterQueryString?: string
  activeFiltersCount?: number
  lang?: 'vi' | 'en'
}

export default function LocationMapView({
  filterQueryString = '',
  activeFiltersCount = 0,
  lang = 'vi'
}: LocationMapViewProps) {
  const isEn = lang === 'en'
  const { points, loading, totalCount, stats, error, refetch } = useRentalMapData(filterQueryString)
  const [selectedPoint, setSelectedPoint] = useState<MapRentalPoint | null>(null)
  const handleSelectPoint = useCallback((point: MapRentalPoint | null) => {
    setSelectedPoint(point)
    if (point) {
      setTimeout(() => {
        const el = document.getElementById('property-inspector-card')
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      }, 60)
    }
  }, [])

  return (
    <div className="workspace-view">
      {/* 1. Hero Header */}
      <div className="workspace-hero">
        <div className="workspace-hero-icon">
          <MapPin size={22} />
        </div>
        <div>
          <h2>
            {isEn
              ? 'Da Nang Rental Map'
              : 'Bản đồ giá thuê Đà Nẵng'}
          </h2>
        </div>
        <span className="analysis-status">
          <span className="live-dot" />{' '}
          {loading
            ? isEn ? 'Loading map…' : 'Đang tải bản đồ…'
            : isEn
              ? `${points.length.toLocaleString()} / ${totalCount.toLocaleString()} listings`
              : `${points.length.toLocaleString()} / ${totalCount.toLocaleString()} tin`}
        </span>
      </div>

      {error && (
        <div role="alert" className="card" style={{ alignItems: 'center', color: '#991b1b', display: 'flex', justifyContent: 'space-between', padding: 14 }}>
          <span>{isEn ? `Failed to load map data: ${error}` : `Không tải được dữ liệu bản đồ: ${error}`}</span>
          <button type="button" className="button secondary" onClick={() => void refetch()}>
            {isEn ? 'Retry' : 'Thử tải lại'}
          </button>
        </div>
      )}

      {!loading && !error && points.length === 0 && (
        <div role="status" className="card" style={{ padding: '14px 18px', color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>
            {isEn
              ? 'No map coordinates match the active filters. Try widening your price, size, or ward filter.'
              : 'Không có toạ độ nào khớp với bộ lọc hiện tại. Hãy thử nới rộng khoảng giá, diện tích hoặc khu vực.'}
          </span>
        </div>
      )}

      {/* 2. Top Summary KPI Cards (100% Live from loaded points) */}
      <div className="analysis-cards" style={{ marginTop: '0px' }}>
        <div className="card metric-card">
          <div className="kpi-icon blue"><Navigation size={17} /></div>
          <span>{isEn ? 'Listings on map' : 'Tin trên bản đồ'}</span>
          <strong>{points.length.toLocaleString()} {isEn ? 'listings' : 'tin'}</strong>
          <small>
            {activeFiltersCount > 0
              ? isEn
                ? `${activeFiltersCount} active filters`
                : `${activeFiltersCount} bộ lọc đang áp dụng`
              : isEn
                ? 'Listings with coordinates'
                : 'Các tin có tọa độ'}
          </small>
        </div>

        <div className="card metric-card">
          <div className="kpi-icon orange"><DollarSign size={17} /></div>
          <span>{isEn ? 'Average rent on map' : 'Giá thuê trung bình'}</span>
          <strong>{stats.avgPriceMillion} {isEn ? 'M / mo' : 'tr / tháng'}</strong>
          <small>{isEn ? `Unit rate: ${stats.avgPpm2.toLocaleString()} VND/m²` : `Đơn giá: ${stats.avgPpm2.toLocaleString()} đ/m²`}</small>
        </div>

        <div className="card metric-card">
          <div className="kpi-icon purple"><Home size={17} /></div>
          <span>{isEn ? 'Property types' : 'Loại hình'}</span>
          <strong>
            {points.length > 0
              ? `${Math.round((stats.apartmentCount / points.length) * 100)}% ${isEn ? 'Apartments' : 'Căn hộ'}`
              : '0%'}
          </strong>
          <small>
            {isEn
              ? `${stats.roomCount.toLocaleString()} rental room listings`
              : `${stats.roomCount.toLocaleString()} tin phòng trọ`}
          </small>
        </div>
      </div>

      {/* 3. Interactive GIS Map with Clustering & Layer Controllers */}
      <RentalMapbox
        points={points}
        loading={loading}
        selectedPoint={selectedPoint}
        onSelectPoint={handleSelectPoint}
        lang={lang}
      />

      {/* 4. Selected Property Detailed Inspector Card */}
      {selectedPoint && (
        <div
          id="property-inspector-card"
          className="card selected-property-card"
          style={{
            padding: '22px',
            border: '2px solid #3078f0',
            marginTop: '16px',
            borderRadius: '14px',
            boxShadow: '0 4px 20px rgba(48, 120, 240, 0.15)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: '4px 0 2px', fontSize: '19px', fontWeight: 800, color: 'var(--ink)' }}>
                {translateCategoryName(selectedPoint.category_name, isEn)} {isEn ? 'in' : 'tại'} {selectedPoint.ward_name}, TP. Đà Nẵng
              </h3>
              <div style={{ fontSize: '11px', color: 'var(--muted)' }}>
                {isEn ? 'Coordinates:' : 'Tọa độ:'} {selectedPoint.latitude.toFixed(5)}, {selectedPoint.longitude.toFixed(5)}
              </div>
            </div>
            <button
              className="clear-filter"
              onClick={() => setSelectedPoint(null)}
              style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
            >
              <X size={16} /> {isEn ? 'Close details' : 'Đóng chi tiết'}
            </button>
          </div>

          <GoogleMapsActions latitude={selectedPoint.latitude} longitude={selectedPoint.longitude} lang={lang} />

          <div className="selected-property-metrics" style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>{isEn ? 'Monthly rent' : 'Giá thuê'}</span>
              <div style={{ font: "800 22px 'Manrope', sans-serif", color: getPriceTierTheme(selectedPoint.price_vnd, isEn).color, marginTop: '3px' }}>
                {formatVndPrice(selectedPoint.price_vnd, isEn)}
              </div>
            </div>

            <div>
              <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>{isEn ? 'Size & unit price' : 'Diện tích & đơn giá'}</span>
              <div style={{ font: "700 16px 'Manrope', sans-serif", color: 'var(--ink)', marginTop: '4px' }}>
                {selectedPoint.size_m2 ? `${Math.round(selectedPoint.size_m2)} m²` : (isEn ? 'N/A' : 'Chưa rõ DT')} ({selectedPoint.price_per_m2_vnd ? `${selectedPoint.price_per_m2_vnd.toLocaleString()} ${isEn ? 'VND/m²' : 'đ/m²'}` : 'N/A'})
              </div>
            </div>

            <div>
              <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>{isEn ? 'Distances to places of interest' : 'Khoảng cách đến các địa điểm'}</span>
              <div style={{ fontSize: '12px', fontWeight: 600, marginTop: '4px', display: 'grid', gap: '2px' }}>
                <div>🏖️ {isEn ? 'Nearest beach' : 'Bãi biển gần nhất'}: {getNearestBeachName(selectedPoint.nearest_beach_code, isEn)} · {selectedPoint.dist_to_beach ? `${selectedPoint.dist_to_beach.toFixed(1)} km` : '—'}</div>
                <div>🏙️ {isEn ? 'Dragon Bridge CBD' : 'CBD Cầu Rồng'}: {selectedPoint.dist_to_cbd ? `${selectedPoint.dist_to_cbd.toFixed(1)} km` : '—'}</div>
                <div>🎓 {isEn ? 'Nearest University' : 'Đại học gần nhất'}: {getNearestUniversityName(selectedPoint.nearest_uni_code, isEn)} · {selectedPoint.dist_to_nearest_uni ? `${selectedPoint.dist_to_nearest_uni.toFixed(1)} km` : '—'}</div>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>{isEn ? 'Flood risk & furnishing' : 'Rủi ro ngập & nội thất'}</span>
              <div style={{ marginTop: '4px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: selectedPoint.flood_risk_label === 0 ? '#ecfdf5' : '#fef2f2',
                    color: selectedPoint.flood_risk_label === 0 ? '#065f46' : '#991b1b',
                    marginBottom: '4px'
                  }}
                >
                  {selectedPoint.flood_risk_label === 0
                    ? (isEn ? 'Low flood risk' : 'Rủi ro ngập thấp')
                    : (isEn ? 'Check flood risk' : 'Cần kiểm tra ngập')}
                </span>
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>
                  {isEn ? 'Furnishing: ' : 'Nội thất: '}
                  {selectedPoint.furnishing_status
                    ? (isEn
                        ? (selectedPoint.furnishing_status.toLowerCase().includes('cao cấp')
                            ? 'Luxury furnishing'
                            : selectedPoint.furnishing_status.toLowerCase().includes('đầy đủ')
                            ? 'Fully furnished'
                            : selectedPoint.furnishing_status.toLowerCase().includes('cơ bản')
                            ? 'Semi-furnished'
                            : 'Unfurnished')
                        : selectedPoint.furnishing_status)
                    : (isEn ? 'Basic' : 'Cơ bản')}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
