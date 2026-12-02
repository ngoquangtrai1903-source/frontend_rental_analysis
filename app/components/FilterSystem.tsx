'use client'

import { Filter, RotateCcw, ShieldCheck, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { translateCategoryName } from './MapMarkerPopup'
import { translateFurnishing } from './PricePredictionView'

export interface FilterSystemProps {
  activeNav: string
  lang: 'vi' | 'en'
  filterOpen: boolean
  setFilterOpen: (open: boolean) => void
  activeFiltersCount: number
  totalCount: number
  onResetFilters: () => void
  onPageReset: () => void

  // Filter values & setters
  wardFilter: string
  setWardFilter: (v: string) => void
  categoryFilter: string
  setCategoryFilter: (v: string) => void
  furnishingFilter: string
  setFurnishingFilter: (v: string) => void
  priceRangeFilter: string
  setPriceRangeFilter: (v: string) => void
  sizeRangeFilter: string
  setSizeRangeFilter: (v: string) => void
  floodRiskFilter: string
  setFloodRiskFilter: (v: string) => void
  reqElevator: boolean
  setReqElevator: (v: boolean) => void
  reqBalcony: boolean
  setReqBalcony: (v: boolean) => void
  reqPrivateBath: boolean
  setReqPrivateBath: (v: boolean) => void
  reqParking: boolean
  setReqParking: (v: boolean) => void
  startDate: string
  setStartDate: (v: string) => void
  endDate: string
  setEndDate: (v: string) => void
  defaultStartDate: string
  todayDate: string

  // Options
  wardsOptions: string[]
  categoryOptions: string[]
  furnishingOptions: string[]
}

const PRICE_PILLS = [
  { value: '', vi: 'Mọi giá', en: 'Any price' },
  { value: 'under_3m', vi: '< 3tr', en: '< 3M' },
  { value: '3m_5m', vi: '3–5tr', en: '3–5M' },
  { value: '5m_8m', vi: '5–8tr', en: '5–8M' },
  { value: '8m_15m', vi: '8–15tr', en: '8–15M' },
  { value: 'above_15m', vi: '> 15tr', en: '> 15M' }
]

const SIZE_PILLS = [
  { value: '', vi: 'Mọi DT', en: 'Any size' },
  { value: 'under_20', vi: '< 20m²', en: '< 20m²' },
  { value: '20_35', vi: '20–35m²', en: '20–35m²' },
  { value: '35_50', vi: '35–50m²', en: '35–50m²' },
  { value: 'above_50', vi: '> 50m²', en: '> 50m²' }
]

const RISK_PILLS = [
  { value: '', vi: 'Mọi mức rủi ro', en: 'All risk levels', tone: '' },
  { value: '0', vi: 'Rủi ro thấp', en: 'Low risk', tone: 'safe' },
  { value: '1', vi: 'Trung bình', en: 'Medium', tone: 'warn' },
  { value: '2', vi: 'Cao', en: 'High', tone: 'danger' }
]

export function QuickFilterRibbon(props: FilterSystemProps) {
  const {
    activeNav,
    lang,
    filterOpen,
    setFilterOpen,
    activeFiltersCount,
    onResetFilters,
    onPageReset,
    wardFilter,
    setWardFilter,
    categoryFilter,
    setCategoryFilter,
    furnishingFilter,
    setFurnishingFilter,
    priceRangeFilter,
    setPriceRangeFilter,
    floodRiskFilter,
    setFloodRiskFilter,
    reqElevator,
    setReqElevator,
    reqBalcony,
    setReqBalcony,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    defaultStartDate,
    todayDate,
    wardsOptions,
    categoryOptions,
    furnishingOptions
  } = props

  const isEn = lang === 'en'

  // Price prediction tab has its own dedicated estimator form
  if (activeNav === 'Dự đoán giá AI') return null

  const applyAndResetPage = (fn: () => void) => {
    fn()
    onPageReset()
  }

  return (
    <div className="quick-filter-ribbon" role="region" aria-label={isEn ? 'Quick filters' : 'Bộ lọc nhanh'}>
      <div className="quick-filter-scroll">
        {/* 1. Property Category Segmented Pills (relevant across Overview, Map, Analytics, Flood) */}
        {activeNav !== 'Tiện ích' && (
          <div className="quick-pill-group" role="group" aria-label={isEn ? 'Property type' : 'Loại hình'}>
            <button
              type="button"
              className={`quick-pill ${categoryFilter === '' ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => setCategoryFilter(''))}
            >
              {isEn ? 'All' : 'Tất cả'}
            </button>
            {categoryOptions.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`quick-pill ${categoryFilter === cat ? 'active' : ''}`}
                onClick={() => applyAndResetPage(() => setCategoryFilter(categoryFilter === cat ? '' : cat))}
              >
                {cat === 'Căn hộ/Chung cư' ? (isEn ? 'Apartments' : 'Căn hộ') : (isEn ? 'Rooms' : 'Phòng trọ')}
              </button>
            ))}
          </div>
        )}

        {/* 2. Ward Quick Select */}
        <select
          className={`quick-select ${wardFilter ? 'active' : ''}`}
          aria-label={isEn ? 'Filter by ward' : 'Lọc theo phường'}
          value={wardFilter}
          onChange={(e) => applyAndResetPage(() => setWardFilter(e.target.value))}
        >
          <option value="">{isEn ? 'All wards' : 'Tất cả khu vực'}</option>
          {wardsOptions.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>

        {/* 3. Tab-Specific Contextual Quick Filters */}
        {activeNav === 'Rủi ro ngập lụt' ? (
          <div className="quick-pill-group" role="group" aria-label={isEn ? 'Flood risk level' : 'Mức độ rủi ro ngập'}>
            {RISK_PILLS.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`quick-pill ${r.tone} ${floodRiskFilter === r.value ? 'active' : ''}`}
                onClick={() => applyAndResetPage(() => setFloodRiskFilter(r.value))}
              >
                {isEn ? r.en : r.vi}
              </button>
            ))}
          </div>
        ) : activeNav === 'Tiện ích' ? (
          <div className="quick-pill-group" role="group" aria-label={isEn ? 'Furnishing' : 'Nội thất'}>
            <button
              type="button"
              className={`quick-pill ${furnishingFilter === '' ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => setFurnishingFilter(''))}
            >
              {isEn ? 'All furnishings' : 'Mọi nội thất'}
            </button>
            {furnishingOptions.map((f) => (
              <button
                key={f}
                type="button"
                className={`quick-pill ${furnishingFilter === f ? 'active' : ''}`}
                onClick={() => applyAndResetPage(() => setFurnishingFilter(furnishingFilter === f ? '' : f))}
              >
                {translateFurnishing(f, isEn)}
              </button>
            ))}
          </div>
        ) : (
          /* Price Quick Pills for Overview, Map, and Advanced Analytics */
          <div className="quick-pill-group" role="group" aria-label={isEn ? 'Price range' : 'Khoảng giá'}>
            {PRICE_PILLS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`quick-pill ${priceRangeFilter === p.value ? 'active' : ''}`}
                onClick={() => applyAndResetPage(() => setPriceRangeFilter(p.value))}
              >
                {isEn ? p.en : p.vi}
              </button>
            ))}
          </div>
        )}

        {/* 4. Extra 1-Click Contextual Toggles */}
        {(activeNav === 'Tổng quan' || activeNav === 'Vị trí & khu vực') && (
          <>
            <button
              type="button"
              className={`quick-pill safe ${floodRiskFilter === '0' ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => setFloodRiskFilter(floodRiskFilter === '0' ? '' : '0'))}
              title={isEn ? 'Show low flood risk listings only' : 'Chỉ hiện tin rủi ro ngập thấp'}
            >
              <ShieldCheck size={13} />
              {isEn ? 'Low flood risk' : 'Ít ngập'}
            </button>
            <button
              type="button"
              className={`quick-pill ${reqElevator ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => setReqElevator(!reqElevator))}
            >
              {isEn ? 'Elevator' : 'Thang máy'}
            </button>
            <button
              type="button"
              className={`quick-pill ${reqBalcony ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => setReqBalcony(!reqBalcony))}
            >
              {isEn ? 'Balcony' : 'Ban công'}
            </button>
          </>
        )}

        {activeNav === 'Phân tích nâng cao' && (
          <div className="quick-pill-group" role="group" aria-label={isEn ? 'Date range' : 'Khoảng thời gian'}>
            <button
              type="button"
              className={`quick-pill ${startDate === defaultStartDate ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => {
                setStartDate(defaultStartDate)
                setEndDate(todayDate)
              })}
            >
              {isEn ? 'From Jan 2026' : 'Từ T1/2026'}
            </button>
            <button
              type="button"
              className={`quick-pill ${startDate === '' && endDate === '' ? 'active' : ''}`}
              onClick={() => applyAndResetPage(() => {
                setStartDate('')
                setEndDate('')
              })}
            >
              {isEn ? 'All history' : 'Toàn bộ lịch sử'}
            </button>
          </div>
        )}
      </div>

      <div className="quick-filter-actions">
        {activeFiltersCount > 0 && (
          <button
            type="button"
            className="quick-reset-btn"
            onClick={onResetFilters}
            title={isEn ? 'Reset all filters' : 'Đặt lại tất cả bộ lọc'}
          >
            <RotateCcw size={13} />
            <span>{isEn ? 'Reset' : 'Xóa lọc'}</span>
          </button>
        )}
        <button
          type="button"
          className={`quick-more-btn ${filterOpen ? 'active' : ''}`}
          onClick={() => setFilterOpen(!filterOpen)}
          aria-expanded={filterOpen}
        >
          <SlidersHorizontal size={14} />
          <span>{isEn ? 'All filters' : 'Bộ lọc chi tiết'}</span>
          {activeFiltersCount > 0 && <span className="quick-badge">{activeFiltersCount}</span>}
        </button>
      </div>
    </div>
  )
}

export function FilterDrawer(props: FilterSystemProps) {
  const {
    lang,
    filterOpen,
    setFilterOpen,
    activeFiltersCount,
    totalCount,
    onResetFilters,
    onPageReset,
    wardFilter,
    setWardFilter,
    categoryFilter,
    setCategoryFilter,
    furnishingFilter,
    setFurnishingFilter,
    priceRangeFilter,
    setPriceRangeFilter,
    sizeRangeFilter,
    setSizeRangeFilter,
    floodRiskFilter,
    setFloodRiskFilter,
    reqElevator,
    setReqElevator,
    reqBalcony,
    setReqBalcony,
    reqPrivateBath,
    setReqPrivateBath,
    reqParking,
    setReqParking,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    defaultStartDate,
    todayDate,
    wardsOptions,
    categoryOptions,
    furnishingOptions
  } = props

  if (!filterOpen) return null

  const isEn = lang === 'en'
  const apply = (fn: () => void) => {
    fn()
    onPageReset()
  }

  return (
    <div className="filter-drawer-backdrop" onClick={() => setFilterOpen(false)}>
      <aside
        className="filter-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Detailed Filters' : 'Bộ lọc chi tiết'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="filter-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={17} color="var(--blue)" />
            <h3>{isEn ? 'Filters' : 'Bộ lọc chi tiết'}</h3>
            {activeFiltersCount > 0 && (
              <span className="quick-badge">{activeFiltersCount}</span>
            )}
          </div>
          <button
            type="button"
            className="modal-close-button"
            aria-label={isEn ? 'Close' : 'Đóng'}
            onClick={() => setFilterOpen(false)}
          >
            <X size={17} />
          </button>
        </div>

        <div className="filter-drawer-body">
          {/* 1. Property Category */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Property type' : 'Loại hình bất động sản'}</span>
            <div className="drawer-chips drawer-chips--three">
              <button
                type="button"
                className={`drawer-chip ${categoryFilter === '' ? 'active' : ''}`}
                onClick={() => apply(() => setCategoryFilter(''))}
              >
                {isEn ? 'All types' : 'Tất cả'}
              </button>
              {categoryOptions.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`drawer-chip ${categoryFilter === c ? 'active' : ''}`}
                  onClick={() => apply(() => setCategoryFilter(c))}
                >
                  {translateCategoryName(c, isEn)}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Ward / Area */}
          <div className="drawer-section">
            <label htmlFor="drawer-ward" className="drawer-section-title">
              {isEn ? 'Ward / Area' : 'Phường / Khu vực'}
            </label>
            <select
              id="drawer-ward"
              className="filter-control"
              value={wardFilter}
              onChange={(e) => apply(() => setWardFilter(e.target.value))}
            >
              <option value="">{isEn ? 'All wards in Da Nang' : 'Tất cả phường/xã tại Đà Nẵng'}</option>
              {wardsOptions.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          {/* 3. Price Range */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Monthly rent' : 'Khoảng giá thuê'}</span>
            <div className="drawer-chips drawer-chips--three">
              {PRICE_PILLS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`drawer-chip ${priceRangeFilter === p.value ? 'active' : ''}`}
                  onClick={() => apply(() => setPriceRangeFilter(p.value))}
                >
                  {isEn ? p.en : p.vi}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Size Range */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Area size' : 'Diện tích'}</span>
            <div className="drawer-chips drawer-chips--center-last">
              {SIZE_PILLS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`drawer-chip ${sizeRangeFilter === s.value ? 'active' : ''}`}
                  onClick={() => apply(() => setSizeRangeFilter(s.value))}
                >
                  {isEn ? s.en : s.vi}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Furnishing */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Furnishing' : 'Tình trạng nội thất'}</span>
            <div className="drawer-chips drawer-chips--center-last">
              <button
                type="button"
                className={`drawer-chip ${furnishingFilter === '' ? 'active' : ''}`}
                onClick={() => apply(() => setFurnishingFilter(''))}
              >
                {isEn ? 'All' : 'Tất cả'}
              </button>
              {furnishingOptions.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`drawer-chip ${furnishingFilter === f ? 'active' : ''}`}
                  onClick={() => apply(() => setFurnishingFilter(f))}
                >
                  {translateFurnishing(f, isEn)}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Flood Risk */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Flood risk' : 'Mức độ rủi ro ngập'}</span>
            <div className="drawer-chips">
              {RISK_PILLS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`drawer-chip ${r.tone} ${floodRiskFilter === r.value ? 'active' : ''}`}
                  onClick={() => apply(() => setFloodRiskFilter(r.value))}
                >
                  {isEn ? r.en : r.vi}
                </button>
              ))}
            </div>
          </div>

          {/* 7. Essential Amenities */}
          <div className="drawer-section">
            <span className="drawer-section-title">{isEn ? 'Essential amenities' : 'Tiện ích thiết yếu'}</span>
            <div className="drawer-chips">
              <button
                type="button"
                className={`drawer-chip ${reqElevator ? 'active' : ''}`}
                onClick={() => apply(() => setReqElevator(!reqElevator))}
              >
                {isEn ? 'Elevator' : 'Thang máy'}
              </button>
              <button
                type="button"
                className={`drawer-chip ${reqBalcony ? 'active' : ''}`}
                onClick={() => apply(() => setReqBalcony(!reqBalcony))}
              >
                {isEn ? 'Balcony' : 'Ban công'}
              </button>
              <button
                type="button"
                className={`drawer-chip ${reqPrivateBath ? 'active' : ''}`}
                onClick={() => apply(() => setReqPrivateBath(!reqPrivateBath))}
              >
                {isEn ? 'Private bath' : 'Vệ sinh riêng'}
              </button>
              <button
                type="button"
                className={`drawer-chip ${reqParking ? 'active' : ''}`}
                onClick={() => apply(() => setReqParking(!reqParking))}
              >
                {isEn ? 'Parking' : 'Chỗ để xe'}
              </button>
            </div>
          </div>

          {/* 8. Posted Date Range */}
          <div className="drawer-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="drawer-section-title" style={{ marginBottom: 0 }}>
                {isEn ? 'Posted date' : 'Thời gian đăng tin'}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="drawer-link-btn"
                  onClick={() => apply(() => { setStartDate(defaultStartDate); setEndDate(todayDate) })}
                >
                  {isEn ? 'From Jan 2026' : 'Từ T1/2026'}
                </button>
                <button
                  type="button"
                  className="drawer-link-btn"
                  onClick={() => apply(() => { setStartDate(''); setEndDate('') })}
                >
                  {isEn ? 'All history' : 'Tất cả'}
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                aria-label={isEn ? 'Posted from' : 'Ngày đăng từ'}
                className="filter-control"
                type="date"
                value={startDate}
                max={endDate || todayDate}
                onChange={(e) => {
                  const val = e.target.value
                  if (val && endDate && val > endDate) return
                  apply(() => setStartDate(val))
                }}
              />
              <input
                aria-label={isEn ? 'Posted to' : 'Ngày đăng đến'}
                className="filter-control"
                type="date"
                value={endDate}
                min={startDate || undefined}
                max={todayDate}
                onChange={(e) => {
                  const val = e.target.value
                  if (val && ((startDate && val < startDate) || val > todayDate)) return
                  apply(() => setEndDate(val))
                }}
              />
            </div>
          </div>
        </div>

        <div className="filter-drawer-footer">
          <button
            type="button"
            className="button secondary"
            onClick={onResetFilters}
            disabled={activeFiltersCount === 0}
          >
            <RotateCcw size={14} /> {isEn ? 'Reset' : 'Đặt lại'}
          </button>
          <button
            type="button"
            className="button primary"
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => setFilterOpen(false)}
          >
            <Sparkles size={14} />
            {isEn
              ? `Show ${totalCount.toLocaleString('en-US')} listings`
              : `Xem ${totalCount.toLocaleString('vi-VN')} kết quả`}
          </button>
        </div>
      </aside>
    </div>
  )
}
