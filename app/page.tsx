'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import dynamic from 'next/dynamic'
import AmenitiesView from './components/AmenitiesView'
import FloodRiskView from './components/FloodRiskView'
import AdvancedAnalyticsView from './components/AdvancedAnalyticsView'
import PricePredictionView, { translateFurnishing } from './components/PricePredictionView'
import DashboardCharts from './components/DashboardCharts'
import DashboardHelp from './components/DashboardHelp'
import { QuickFilterRibbon, FilterDrawer } from './components/FilterSystem'
import { useFilterStore } from './store/filterStore'
import { useTranslation } from './store/languageStore'
import { translateCategoryName } from './components/MapMarkerPopup'
import { Language } from './i18n/translations'

const LocationMapView = dynamic(() => import('./components/LocationMapView'), {
  ssr: false,
  loading: () => (
    <div style={{
      minHeight: '650px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#fff',
      borderRadius: '16px',
      border: '1px solid var(--line)',
      gap: '12px'
    }}>
      <div className="pulse-spinner" style={{ width: '28px', height: '28px' }} />
      <span style={{ fontSize: '13px', color: 'var(--muted)', fontWeight: 600 }}>
        Đang tải bản đồ…
      </span>
    </div>
  )
})
import {
  User,
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Filter,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  MoreHorizontal,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  LogIn,
  LogOut,
  Trash2,
  Scale,
  LockKeyhole,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import PrivacyPolicyModal from './components/PrivacyPolicyModal'
import OAuthConsentModal, { getStoredOAuthConsent, clearOAuthConsent } from './components/OAuthConsentModal'

const SETTINGS_STORAGE_KEY = 'rentiq.dashboard.settings.v1'
const DEFAULT_START_DATE = '2026-01-01'

function getTodayDate() {
  return new Date().toISOString().slice(0, 10)
}

function getProfileAvatarUrl(user: {
  user_metadata?: Record<string, unknown>
  identities?: Array<{ provider?: string; identity_data?: Record<string, unknown> | null }> | null
} | null | undefined): string | null {
  if (!user) return null
  const googleIdentity = user.identities?.find((identity) => identity.provider === 'google')
  const candidates = [
    user.user_metadata?.avatar_url,
    user.user_metadata?.picture,
    user.user_metadata?.picture_url,
    user.user_metadata?.avatar,
    user.user_metadata?.photoURL,
    user.user_metadata?.image,
    googleIdentity?.identity_data?.avatar_url,
    googleIdentity?.identity_data?.picture,
    googleIdentity?.identity_data?.picture_url,
    googleIdentity?.identity_data?.avatar,
    googleIdentity?.identity_data?.photoURL,
    (user.user_metadata?.custom_claims as Record<string, unknown> | undefined)?.picture
  ]

  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue
    const trimmed = candidate.trim()
    if (!trimmed) continue
    try {
      const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed
      const url = new URL(normalized)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
    } catch {
      continue
    }
  }

  return null
}

function RentIQLogoMark({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <path d="M3.5 10.4 12 3.7l8.5 6.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.8 9.7v10.1h12.4V9.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 19.8v-5.4h6v5.4" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M9.3 12.2v-1.6m2.7 1.6V9.4m2.7 2.8V8.2" stroke="#bfe3ff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function ProfileAvatar({
  url,
  email,
  className = 'profile-avatar-image'
}: {
  url: string | null
  email: string | null
  className?: string
}) {
  const [imgError, setImgError] = useState(false)
  const initials = email ? email.slice(0, 2).toUpperCase() : '??'

  useEffect(() => {
    setImgError(false)
  }, [url])

  if (!url || imgError) {
    return <span className="avatar-initials">{email ? initials : <User size={15} aria-hidden="true" />}</span>
  }

  return (
    <img
      className={className}
      src={url}
      alt={email ? `Avatar ${email}` : 'Avatar'}
      referrerPolicy="no-referrer"
      crossOrigin="anonymous"
      loading="eager"
      onError={() => setImgError(true)}
    />
  )
}

const navItems = [
  { id: 'Tổng quan', labelVi: 'Tổng quan', labelEn: 'Overview', icon: LayoutDashboard },
  { id: 'Vị trí & khu vực', labelVi: 'Vị trí & khu vực', labelEn: 'Location & Area', icon: MapPin },
  { id: 'Tiện ích', labelVi: 'Tiện ích', labelEn: 'Amenities', icon: Home },
  { id: 'Rủi ro ngập lụt', labelVi: 'Rủi ro ngập lụt', labelEn: 'Flood Risk', icon: ShieldAlert },
  { id: 'Phân tích nâng cao', labelVi: 'Phân tích nâng cao', labelEn: 'Advanced Analytics', icon: BarChart3 },
  { id: 'Dự đoán giá AI', labelVi: 'Dự đoán giá AI', labelEn: 'AI Price Prediction', icon: Sparkles }
]

const WARDS_OPTIONS = [
  'Hải Châu',
  'Thanh Khê',
  'Sơn Trà',
  'Ngũ Hành Sơn',
  'Liên Chiểu',
  'Cẩm Lệ',
  'Hòa Cường',
  'Hòa Khánh',
  'Hòa Xuân',
  'An Hải',
  'An Khê',
  'Hải Vân'
]

const CATEGORY_OPTIONS = [
  'Căn hộ/Chung cư',
  'Phòng trọ'
]

const FURNISHING_OPTIONS = [
  'Đầy đủ nội thất',
  'Nội thất cao cấp',
  'Nội thất cơ bản',
  'Không nội thất'
]

interface WardData {
  name: string
  count: number
  avgPrice: number
}

interface PriceDistribution {
  label: string
  count: number
  percentage: number
}

interface TrendPoint {
  period: string
  count: number
  avgPriceMillion: number
}

interface RentalRecord {
  source: string
  list_id: string
  posted_date: string | null
  price_vnd: number | null
  size_m2: number | null
  ward_name: string | null
  category_name: string | null
  furnishing_status: string | null
  flood_risk_label: number | null
  price_per_m2_vnd: number | null
  has_elevator?: number | null
  has_balcony?: number | null
  private_bathroom?: number | null
  has_parking?: number | null
  wifi?: number | null
  has_window?: number | null
  latitude?: number | null
  longitude?: number | null
}

interface KpiData {
  total_listings: number
  avg_price_million: number
  avg_size_m2: number
  flood_risk_low_percentage: number
}

export default function DashboardPage() {
  const [activeNav, setActiveNav] = useState('Tổng quan')
  const [filterOpen, setFilterOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [oauthConsentOpen, setOauthConsentOpen] = useState(false)
  const [consentInfo, setConsentInfo] = useState<ReturnType<typeof getStoredOAuthConsent>>(null)
  const [revokeNotice, setRevokeNotice] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [authInitialized, setAuthInitialized] = useState(false)
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem('rentiq.user.avatar.v1') || null
    } catch {
      return null
    }
  })
  const [returnToConsentAfterPrivacy, setReturnToConsentAfterPrivacy] = useState(false)
  const [consentAgreedTerms, setConsentAgreedTerms] = useState(false)
  const [consentAgreedDataUsage, setConsentAgreedDataUsage] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const signingOut = useRef(false)
  const dashboardRequestId = useRef(0)
  const dashboardAbortController = useRef<AbortController | null>(null)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const modalTriggerRef = useRef<HTMLElement | null>(null)
  const modalOpen = settingsOpen || helpOpen

  const openSettings = () => {
    modalTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setHelpOpen(false)
    setPrivacyOpen(false)
    setSettingsOpen(true)
  }

  const openHelp = () => {
    modalTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSettingsOpen(false)
    setPrivacyOpen(false)
    setHelpOpen(true)
  }

  const openPrivacy = (fromConsent: boolean = false) => {
    modalTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSettingsOpen(false)
    setHelpOpen(false)
    if (fromConsent) {
      setReturnToConsentAfterPrivacy(true)
      setOauthConsentOpen(false)
    } else {
      setReturnToConsentAfterPrivacy(false)
    }
    setPrivacyOpen(true)
  }

  const closePrivacy = () => {
    setPrivacyOpen(false)
    if (returnToConsentAfterPrivacy) {
      setReturnToConsentAfterPrivacy(false)
      setOauthConsentOpen(true)
    }
  }

  const closeModal = () => {
    setSettingsOpen(false)
    setHelpOpen(false)
  }

  const handleSignInClick = () => {
    setOauthConsentOpen(true)
  }

  const handleConsentConfirmed = async () => {
    setOauthConsentOpen(false)
    setConsentInfo(getStoredOAuthConsent())
    await signInWithGoogle()
  }

  const handleRevokeConsent = async () => {
    clearOAuthConsent()
    setConsentInfo(null)
    setUserAvatarUrl(null)
    try { localStorage.removeItem('rentiq.user.avatar.v1') } catch {}
    setRevokeNotice(
      lang === 'en'
        ? 'Consent revoked. Personal session data erased under Law 91/2025.'
        : 'Đã thu hồi đồng thuận và xóa dữ liệu cá nhân thành công theo Luật BVDLCN 91/2025.'
    )
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    if (userEmail) {
      await signOut()
    }
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const navParam = params.get('nav')
      if (navParam === 'advanced' || navParam === 'Phân tích nâng cao') {
        setActiveNav('Phân tích nâng cao')
      }
    } catch {
      // Ignore URL parsing errors
    }

    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null')
      if (saved && typeof saved === 'object') {
        if (typeof saved.darkMode === 'boolean') setDarkMode(saved.darkMode)
        if (typeof saved.autoRefresh === 'boolean') setAutoRefresh(saved.autoRefresh)
      }
    } catch {
      // Unavailable storage or invalid saved data must not prevent using the app.
    } finally {
      setSettingsLoaded(true)
      setConsentInfo(getStoredOAuthConsent())
    }
  }, [])

  useEffect(() => {
    if (!settingsLoaded) return
    document.body.classList.toggle('dark-mode', darkMode)
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ darkMode, autoRefresh }))
      setSettingsSaved(true)
    } catch {
      setSettingsSaved(false)
    }
  }, [settingsLoaded, darkMode, autoRefresh])

  useEffect(() => {
    let mounted = true
    let hadSession = false
    const url = new URL(window.location.href)
    if (url.searchParams.has('auth_error')) {
      setAuthMessage('Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.')
      url.searchParams.delete('auth_error')
      window.history.replaceState(null, '', url)
    }
    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!mounted) return
        if (error) throw error
        setAuthInitialized(true)
        if (hadSession && !data.session && !signingOut.current) setAuthMessage('Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.')
        hadSession = Boolean(data.session)
        const email = data.session?.user.email ?? null
        setUserEmail(email)
        const avatar = getProfileAvatarUrl(data.session?.user)
        if (avatar) {
          setUserAvatarUrl(avatar)
          try { localStorage.setItem('rentiq.user.avatar.v1', avatar) } catch {}
        } else if (!email) {
          setUserAvatarUrl(null)
          try { localStorage.removeItem('rentiq.user.avatar.v1') } catch {}
        } else {
          void supabase.auth.getUser().then(({ data: userData }) => {
            if (!mounted) return
            const freshAvatar = getProfileAvatarUrl(userData?.user)
            if (freshAvatar) {
              setUserAvatarUrl(freshAvatar)
              try { localStorage.setItem('rentiq.user.avatar.v1', freshAvatar) } catch {}
            }
          })
        }
      } catch (error) {
        console.error('Failed to read Supabase auth session:', error)
        if (mounted) {
          setAuthMessage('Không thể kiểm tra phiên đăng nhập. Kiểm tra kết nối hoặc đăng nhập lại.')
          setAuthInitialized(true)
        }
      }
    }
    void checkSession()
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      setAuthInitialized(true)
      if (event === 'SIGNED_OUT' && hadSession && !signingOut.current) setAuthMessage('Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.')
      hadSession = Boolean(session)
      const email = session?.user?.email ?? null
      setUserEmail(email)
      const avatar = getProfileAvatarUrl(session?.user)
      if (avatar) {
        setUserAvatarUrl(avatar)
        try { localStorage.setItem('rentiq.user.avatar.v1', avatar) } catch {}
      } else if (!email) {
        setUserAvatarUrl(null)
        try { localStorage.removeItem('rentiq.user.avatar.v1') } catch {}
      } else {
        void supabase.auth.getUser().then(({ data: userData }) => {
          if (!mounted) return
          const freshAvatar = getProfileAvatarUrl(userData?.user)
          if (freshAvatar) {
            setUserAvatarUrl(freshAvatar)
            try { localStorage.setItem('rentiq.user.avatar.v1', freshAvatar) } catch {}
          }
        })
      }
      if (session) setAuthMessage('')
    })
    window.addEventListener('focus', checkSession)
    const timer = window.setInterval(checkSession, 60_000)
    return () => { mounted = false; listener.subscription.unsubscribe(); window.removeEventListener('focus', checkSession); window.clearInterval(timer) }
  }, [])

  useEffect(() => {
    if (!accountMenuOpen) return

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenuOpen])

  useEffect(() => {
    if (!modalOpen) return

    const modal = modalRef.current
    const getFocusableElements = () => Array.from(
      modal?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ) ?? []
    )
    getFocusableElements()[0]?.focus()

    const keepFocusInside = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeModal()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = getFocusableElements()
      if (focusable.length === 0) {
        event.preventDefault()
        modal?.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || !modal?.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !modal?.contains(document.activeElement))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', keepFocusInside)
    return () => {
      document.removeEventListener('keydown', keepFocusInside)
      const trigger = modalTriggerRef.current
      if (trigger?.isConnected) trigger.focus()
      else document.querySelector<HTMLElement>('.top-avatar')?.focus()
    }
  }, [modalOpen])

  const signInWithGoogle = async () => {
    setAuthLoading(true)
    setAuthMessage('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } })
      if (error) throw error
    } catch (error) {
      console.error('Google OAuth sign-in failed:', error)
      setAuthMessage('Không thể mở đăng nhập Google. Kiểm tra kết nối và thử lại.')
    } finally { setAuthLoading(false) }
  }

  const signOut = async () => {
    signingOut.current = true
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      setUserAvatarUrl(null)
      setUserEmail(null)
      try { localStorage.removeItem('rentiq.user.avatar.v1') } catch {}
      setAuthMessage(''); setAccountMenuOpen(false)
    } catch (error) {
      console.error('Supabase sign-out failed:', error)
      setAuthMessage('Đăng xuất chưa thành công. Vui lòng thử lại trong menu tài khoản.')
    }
    finally { signingOut.current = false }
  }

  // Language & Translation
  const { lang, setLang, toggleLang, t } = useTranslation()

  // Filter States (BĐS Domain Standards)
  const filterStore = useFilterStore()
  const { wardFilter, categoryFilter, furnishingFilter, priceRangeFilter, sizeRangeFilter, floodRiskFilter, reqElevator, reqBalcony, reqPrivateBath, reqParking, searchInput, searchQuery, setFilter } = filterStore
  const setWardFilter = (value: string) => setFilter('wardFilter', value)
  const setCategoryFilter = (value: string) => setFilter('categoryFilter', value)
  const setFurnishingFilter = (value: string) => setFilter('furnishingFilter', value)
  const setPriceRangeFilter = (value: string) => setFilter('priceRangeFilter', value)
  const setSizeRangeFilter = (value: string) => setFilter('sizeRangeFilter', value)
  const setFloodRiskFilter = (value: string) => setFilter('floodRiskFilter', value)
  const setReqElevator = (value: boolean) => setFilter('reqElevator', value)
  const setReqBalcony = (value: boolean) => setFilter('reqBalcony', value)
  const setReqPrivateBath = (value: boolean) => setFilter('reqPrivateBath', value)
  const setReqParking = (value: boolean) => setFilter('reqParking', value)
  const setSearchInput = (value: string) => setFilter('searchInput', value)
  const setSearchQuery = (value: string) => setFilter('searchQuery', value)

  // Pagination & Sorting States
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [sortBy, setSortBy] = useState('posted_date')
  const [ascending, setAscending] = useState(false)
  const [todayDate] = useState(getTodayDate)
  const [startDate, setStartDate] = useState(DEFAULT_START_DATE)
  const [endDate, setEndDate] = useState(todayDate)

  // Dashboard Data States
  const [kpiData, setKpiData] = useState<KpiData | null>(null)
  const [wards, setWards] = useState<WardData[]>([])
  const [priceDistribution, setPriceDistribution] = useState<PriceDistribution[]>([])
  const [trendData, setTrendData] = useState<TrendPoint[]>([])
  const [records, setRecords] = useState<RentalRecord[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [filtering, setFiltering] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastRefreshAt, setLastRefreshAt] = useState<Date | null>(null)
  const [selectedListing, setSelectedListing] = useState<RentalRecord | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('rentiq.sidebar.collapsed')
      if (saved === 'true') setSidebarCollapsed(true)
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem('rentiq.sidebar.collapsed', String(next))
      } catch {
        // Ignore storage access errors
      }
      return next
    })
  }, [])

  // Escape closes open overlays.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterOpen(false)
        setSelectedListing(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (startDate || endDate) count++
    if (wardFilter) count++
    if (categoryFilter) count++
    if (furnishingFilter) count++
    if (priceRangeFilter) count++
    if (sizeRangeFilter) count++
    if (floodRiskFilter) count++
    if (reqElevator) count++
    if (reqBalcony) count++
    if (reqPrivateBath) count++
    if (reqParking) count++
    if (searchQuery) count++
    return count
  }, [
    startDate,
    endDate,
    wardFilter,
    categoryFilter,
    furnishingFilter,
    priceRangeFilter,
    sizeRangeFilter,
    floodRiskFilter,
    reqElevator,
    reqBalcony,
    reqPrivateBath,
    reqParking,
    searchQuery
  ])

  // Clear all filters
  const handleClearFilters = () => {
    setStartDate(DEFAULT_START_DATE)
    setEndDate(todayDate)
    filterStore.reset()
    setWardFilter('')
    setCategoryFilter('')
    setFurnishingFilter('')
    setPriceRangeFilter('')
    setSizeRangeFilter('')
    setFloodRiskFilter('')
    setReqElevator(false)
    setReqBalcony(false)
    setReqPrivateBath(false)
    setReqParking(false)
    setSearchInput('')
    setSearchQuery('')
    setPage(1)
  }

  // Global Filter Query String builder - Shared Across All Workspace Tabs
  const filterQueryString = useMemo(() => {
    const params = new URLSearchParams()
    if (startDate) params.set('start_date', startDate)
    if (endDate) params.set('end_date', endDate)

    if (wardFilter) params.set('ward_name', wardFilter)
    if (categoryFilter) params.set('category_name', categoryFilter)
    if (furnishingFilter) params.set('furnishing_status', furnishingFilter)
    if (floodRiskFilter !== '') params.set('flood_risk_label', floodRiskFilter)
    if (searchQuery) params.set('search', searchQuery)

    // Price segments
    if (priceRangeFilter === 'under_3m') {
      params.set('max_price', '3000000')
    } else if (priceRangeFilter === '3m_5m' || priceRangeFilter === '3m_6m') {
      params.set('min_price', '3000000')
      params.set('max_price', '5000000')
    } else if (priceRangeFilter === '5m_8m' || priceRangeFilter === '6m_10m') {
      params.set('min_price', '5000000')
      params.set('max_price', '8000000')
    } else if (priceRangeFilter === '8m_15m') {
      params.set('min_price', '8000000')
      params.set('max_price', '15000000')
    } else if (priceRangeFilter === 'above_15m' || priceRangeFilter === 'above_10m') {
      params.set('min_price', '15000000')
    }

    // Usable area range
    if (sizeRangeFilter === 'under_20') {
      params.set('max_size', '20')
    } else if (sizeRangeFilter === '20_35') {
      params.set('min_size', '20')
      params.set('max_size', '35')
    } else if (sizeRangeFilter === '35_50') {
      params.set('min_size', '35')
      params.set('max_size', '50')
    } else if (sizeRangeFilter === 'above_50') {
      params.set('min_size', '50')
    }

    // Amenities
    if (reqElevator) params.set('has_elevator', '1')
    if (reqBalcony) params.set('has_balcony', '1')
    if (reqPrivateBath) params.set('private_bathroom', '1')
    if (reqParking) params.set('has_parking', '1')

    return params.toString()
  }, [
    startDate,
    endDate,
    wardFilter,
    categoryFilter,
    furnishingFilter,
    priceRangeFilter,
    sizeRangeFilter,
    floodRiskFilter,
    reqElevator,
    reqBalcony,
    reqPrivateBath,
    reqParking,
    searchQuery
  ])

  // Reactive Data Fetcher
  const fetchDashboardData = useCallback(async () => {
    dashboardAbortController.current?.abort()
    const controller = new AbortController()
    dashboardAbortController.current = controller

    const requestId = ++dashboardRequestId.current
    setFiltering(true)
    try {
      const params = new URLSearchParams(filterQueryString)
      params.set('mode', 'dashboard')
      params.set('page', String(page))
      params.set('pageSize', String(pageSize))
      params.set('sortBy', sortBy)
      params.set('ascending', String(ascending))

      const res = await fetch(`/api/gold-query?${params.toString()}`, {
        signal: controller.signal
      })
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}))
        if (requestId === dashboardRequestId.current) {
          console.error('API Error details:', errJson)
          setErrorMessage(errJson.message || errJson.error || `Lỗi máy chủ (${res.status})`)
        }
        return
      }

      const json = await res.json()
      if (requestId !== dashboardRequestId.current || controller.signal.aborted) return

      setErrorMessage(null)
      setKpiData(json.kpi || null)
      setWards(json.wards || [])
      setPriceDistribution(json.priceDistribution || [])
      setTrendData(json.trend || [])
      setRecords(json.records?.data || [])
      setTotalCount(json.records?.count || 0)
      setTotalPages(json.records?.totalPages || 1)
      setLastRefreshAt(new Date())
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted || requestId !== dashboardRequestId.current) {
        return
      }
      console.error('Failed to query Supabase gold schema:', err)
      setErrorMessage(err?.message || 'Không thể kết nối đến máy chủ')
    } finally {
      if (requestId === dashboardRequestId.current) {
        setFiltering(false)
        setLoading(false)
      }
    }
  }, [
    page,
    pageSize,
    sortBy,
    ascending,
    filterQueryString
  ])

  useEffect(() => {
    fetchDashboardData()
    return () => {
      dashboardAbortController.current?.abort()
    }
  }, [fetchDashboardData])

  useEffect(() => {
    // Wait until the current request finishes before scheduling another refresh.
    if (!settingsLoaded || !autoRefresh || filtering || loading) return

    const timer = window.setTimeout(() => {
      void fetchDashboardData()
    }, 60_000)

    return () => window.clearTimeout(timer)
  }, [settingsLoaded, autoRefresh, filtering, loading, fetchDashboardData])

  if (loading && !kpiData) {
    return (
      <main className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark"><RentIQLogoMark size={18} /></div>
            <span>Rent<span className="brand-accent">IQ</span></span>
          </div>
          <div className="workspace-label">{lang === 'en' ? 'RENTAL MARKET' : 'THỊ TRƯỜNG CHO THUÊ'}</div>
          <div className="workspace-select">
            <div className="workspace-avatar">DN</div>
            <div>
              <strong>{lang === 'en' ? 'Da Nang' : 'Đà Nẵng'}</strong>
              <small>{lang === 'en' ? 'Rental market' : 'Thị trường cho thuê'}</small>
            </div>
            <ChevronDown size={15} />
          </div>
        </aside>
        <section className="content">
          <div className="page-wrap" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
            <div className="loading-indicator">
              <span className="pulse-spinner" />
              <span>{lang === 'en' ? 'Loading listings…' : 'Đang tải tin đăng…'}</span>
            </div>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      {/* Sidebar Navigation */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header-row">
          <div className="brand">
            <div className="brand-mark"><RentIQLogoMark size={18} /></div>
            <span>Rent<span className="brand-accent">IQ</span></span>
          </div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? (lang === 'en' ? 'Expand sidebar' : 'Mở rộng thanh điều hướng') : (lang === 'en' ? 'Collapse sidebar' : 'Thu gọn thanh điều hướng')}
            title={sidebarCollapsed ? (lang === 'en' ? 'Expand sidebar' : 'Mở rộng thanh bên') : (lang === 'en' ? 'Collapse sidebar' : 'Thu gọn thành biểu tượng')}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>
        <div className="workspace-label">{lang === 'en' ? 'Market scope' : 'Phạm vi dữ liệu'}</div>
        <div className="workspace-select" title={sidebarCollapsed ? (lang === 'en' ? 'Da Nang Rental Market' : 'Thị trường cho thuê Đà Nẵng') : undefined}>
          <div className="workspace-avatar">DN</div>
          <div>
            <strong>{lang === 'en' ? 'Da Nang' : 'Đà Nẵng'}</strong>
            <small>{lang === 'en' ? 'Rental market' : 'Thị trường cho thuê'}</small>
          </div>
        </div>
        <nav className="main-nav">
          {navItems.map((item) => {
            const Icon = item.icon
            const label = lang === 'en' ? item.labelEn : item.labelVi
            return (
              <button
                key={item.id}
                className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => setActiveNav(item.id)}
                title={sidebarCollapsed ? label : undefined}
                aria-label={label}
              >
                <Icon size={18} />
                <span>{label}</span>
                {item.id === 'Rủi ro ngập lụt' && <span className="nav-dot" />}
              </button>
            )
          })}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={openSettings} title={sidebarCollapsed ? (lang === 'en' ? 'Settings' : 'Cài đặt') : undefined}><Settings2 size={18} /><span>{lang === 'en' ? 'Settings' : 'Cài đặt'}</span></button>
          <button className="nav-item" onClick={openHelp} title={sidebarCollapsed ? (lang === 'en' ? 'Help' : 'Trợ giúp') : undefined}><CircleHelp size={18} /><span>{lang === 'en' ? 'Help' : 'Trợ giúp'}</span></button>
          <button className="nav-item" onClick={() => openPrivacy()} title={lang === 'en' ? 'Privacy Policy (Law 91/2025)' : 'Chính sách bảo mật (Luật 91/2025)'}><ShieldCheck size={18} /><span>{lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật'}</span></button>
          {userEmail && (
            <button className={`user-card ${accountMenuOpen ? 'selected' : ''}`} aria-label="Mở menu tài khoản" title={sidebarCollapsed ? userEmail : undefined} onClick={() => setAccountMenuOpen((open) => !open)}>
              <span className="user-avatar">
                <ProfileAvatar url={userAvatarUrl} email={userEmail} />
              </span>
              <span>
                <strong>{userEmail.split('@')[0]}</strong>
                <small>{userEmail}</small>
              </span>
              <MoreHorizontal size={17} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <section className="content">
        <header className="topbar">
          <div className="mobile-brand">
            <div className="brand-mark"><RentIQLogoMark size={16} /></div>
            <strong>Rent<span className="brand-accent">IQ</span></strong>
          </div>
          <div className="breadcrumb">
            <span>Dashboard</span>
            <span>/</span>
            <strong>{lang === 'en' ? (navItems.find((n) => n.id === activeNav)?.labelEn || activeNav) : activeNav}</strong>
          </div>
          <div className="top-actions">
            <button
              className="lang-toggle-button"
              onClick={toggleLang}
              title={lang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
              aria-label="Đổi ngôn ngữ / Change language"
            >
              <span className={lang === 'vi' ? 'lang-active' : ''}>VI</span>
              <span className="lang-sep">/</span>
              <span className={lang === 'en' ? 'lang-active' : ''}>EN</span>
            </button>
            <button
              type="button"
              className={`button topbar-filter-btn ${filterOpen ? 'primary' : 'secondary'}`}
              onClick={() => setFilterOpen((open) => !open)}
              aria-expanded={filterOpen}
              title={lang === 'en' ? 'Toggle filters without scrolling' : 'Mở/đóng bộ lọc nhanh'}
            >
              <Filter size={15} />
              <span>{lang === 'en' ? 'Filters' : 'Bộ lọc'}</span>
              {activeFiltersCount > 0 && (
                <span className="filter-count">{activeFiltersCount}</span>
              )}
            </button>
            <button className="icon-button" aria-label={lang === 'en' ? 'Notifications' : 'Thông báo'} title={lang === 'en' ? 'Data status' : 'Trạng thái dữ liệu'} onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={18} /><i /></button>
            <div className="account-menu-anchor" ref={accountMenuRef}>
              {userEmail ? (
                <button
                  className="top-avatar"
                  aria-label={lang === 'en' ? 'Open account menu' : 'Mở menu tài khoản'}
                  title={`Tài khoản: ${userEmail}`}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                >
                  <ProfileAvatar url={userAvatarUrl} email={userEmail} />
                </button>
              ) : (
                <button
                  type="button"
                  className="auth-signin-button"
                  disabled={authLoading}
                  onClick={handleSignInClick}
                  aria-label={lang === 'en' ? 'Sign in with Google' : 'Đăng nhập bằng Google'}
                  title={lang === 'en' ? 'Sign in with Google' : 'Đăng nhập bằng Google'}
                >
                  <span className="auth-signin-icon"><LogIn size={15} /></span>
                  <span className="auth-signin-label">
                    {authLoading
                      ? (lang === 'en' ? 'Connecting…' : 'Đang kết nối…')
                      : (lang === 'en' ? 'Sign in' : 'Đăng nhập')}
                  </span>
                </button>
              )}
              {accountMenuOpen && (
                <div className="sidebar-popover account-popover" role="menu">
                  {userEmail ? (
                    <>
                      <div className="account-popover-header">
                        <div className="user-avatar">
                          <ProfileAvatar url={userAvatarUrl} email={userEmail} />
                        </div>
                        <div className="account-identity">
                          <strong>{userEmail.split('@')[0]}</strong>
                          <small>{userEmail}</small>
                        </div>
                      </div>
                      <button role="menuitem" onClick={() => { openSettings(); setAccountMenuOpen(false) }}>
                        <Settings2 size={14} /> {lang === 'en' ? 'Profile & Settings' : 'Hồ sơ & cài đặt'}
                      </button>
                      <button role="menuitem" onClick={() => { openPrivacy(); setAccountMenuOpen(false) }}>
                        <ShieldCheck size={14} /> {lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật'}
                      </button>
                      <button role="menuitem" className="account-signout" onClick={() => void signOut()}>
                        <LogOut size={14} /> {lang === 'en' ? 'Sign Out' : 'Đăng xuất'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button role="menuitem" onClick={() => { setAccountMenuOpen(false); handleSignInClick() }}>
                        <LogIn size={14} /> {authLoading ? (lang === 'en' ? 'Connecting to Google...' : 'Đang chuyển tới Google...') : (lang === 'en' ? 'Sign in with Google' : 'Đăng nhập bằng Google')}
                      </button>
                      <button role="menuitem" onClick={() => { openPrivacy(); setAccountMenuOpen(false) }}>
                        <ShieldCheck size={14} /> {lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật'}
                      </button>
                      <div style={{ padding: '4px 12px 6px', fontSize: '11px', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <ShieldCheck size={12} style={{ color: '#16a34a' }} />
                        <span>{lang === 'en' ? 'Protected under Law 91/2025' : 'Bảo vệ bởi Luật BVDLCN 91/2025'}</span>
                      </div>
                    </>
                  )}
                  <button role="menuitem" className="account-close" onClick={() => setAccountMenuOpen(false)}>Đóng menu</button>
                </div>
              )}
            </div>
            <button className="mobile-menu" aria-label="Menu điều hướng" title="Mở menu điều hướng" onClick={() => setMobileNavOpen(!mobileNavOpen)}><Menu size={20} /></button>
          </div>
        </header>

        {notificationsOpen && <div className="quick-popover notification-popover"><strong>{lang === 'en' ? 'Data status' : 'Trạng thái dữ liệu'}</strong>
          {filtering ? <p><span className="live-dot" /> {lang === 'en' ? 'Refreshing data…' : 'Đang làm mới dữ liệu…'}</p> : errorMessage ? <p style={{ color: '#c65361' }}>⚠ {lang === 'en' ? 'Unable to load data: ' : 'Không thể tải dữ liệu: '}{errorMessage}</p> : <p><span className="live-dot" /> {lang === 'en' ? 'Data up to date.' : 'Dữ liệu đã tải xong.'}</p>}
          <p>{lastRefreshAt ? (lang === 'en' ? `Last updated: ${lastRefreshAt.toLocaleTimeString('en-US')}` : `Cập nhật lần cuối: ${lastRefreshAt.toLocaleTimeString('vi-VN')}`) : (lang === 'en' ? 'Not updated yet.' : 'Chưa có lần cập nhật thành công.')}</p>
          {!filtering && !errorMessage && <p>{lang === 'en' ? `${totalCount.toLocaleString('en-US')} matching listings.` : `${totalCount.toLocaleString('vi-VN')} tin phù hợp.`}</p>}
          <button onClick={() => { setNotificationsOpen(false); void fetchDashboardData() }}>{lang === 'en' ? 'Refresh now' : 'Làm mới ngay'}</button><button onClick={() => setNotificationsOpen(false)}>{lang === 'en' ? 'Close' : 'Đóng'}</button>
        </div>}
        {mobileNavOpen && <div className="mobile-nav-popover">
          {navItems.map((item) => <button key={item.id} onClick={() => { setActiveNav(item.id); setMobileNavOpen(false) }}>{lang === 'en' ? item.labelEn : item.labelVi}</button>)}
          <button onClick={() => { setMobileNavOpen(false); openSettings() }}>{lang === 'en' ? 'Settings' : 'Cài đặt'}</button>
          <button onClick={() => { setMobileNavOpen(false); openHelp() }}>{lang === 'en' ? 'Help' : 'Trợ giúp'}</button>
          <button onClick={() => { setMobileNavOpen(false); openPrivacy() }}>{lang === 'en' ? 'Privacy Policy' : 'Chính sách bảo mật'}</button>
        </div>}
        {modalOpen && <div className="modal-backdrop" onClick={closeModal}><div ref={modalRef} className="quick-modal" role="dialog" aria-modal="true" aria-labelledby="dashboard-modal-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
          {settingsOpen ? <>
            <div className="modal-heading"><div><h3 id="dashboard-modal-title">{lang === 'en' ? 'Settings' : 'Cài đặt'}</h3></div><button className="modal-close-button" aria-label="Đóng" title="Đóng cài đặt" onClick={closeModal}><X size={17} /></button></div>
            <div className="settings-group"><span className="settings-group-title">{lang === 'en' ? 'Language' : 'Ngôn ngữ'}</span>
              <label className="setting-row"><span><strong>{lang === 'en' ? 'Display Language' : 'Ngôn ngữ hiển thị'}</strong><small>{lang === 'en' ? 'Switch between Vietnamese and English' : 'Chuyển đổi giữa Tiếng Việt và English'}</small></span>
                <select className="filter-control" style={{ width: '130px', padding: '6px 8px', fontSize: '12px' }} value={lang} onChange={(e) => setLang(e.target.value as Language)}>
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
            <div className="settings-group"><span className="settings-group-title">{lang === 'en' ? 'Appearance' : 'Giao diện'}</span>
              <label className="setting-row"><span><strong>{lang === 'en' ? 'Dark Mode' : 'Chế độ tối'}</strong><small>{lang === 'en' ? 'Reduce brightness for night-time work' : 'Giảm độ sáng khi làm việc ban đêm'}</small></span><input type="checkbox" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)} /></label>
            </div>
            <div className="settings-group"><span className="settings-group-title">{lang === 'en' ? 'Data' : 'Dữ liệu'}</span>
              <label className="setting-row"><span><strong>{lang === 'en' ? 'Auto-refresh Data' : 'Tự động làm mới dữ liệu'}</strong><small>{lang === 'en' ? 'Refresh overview every 60 seconds after data loads' : 'Làm mới tổng quan sau mỗi 60 giây khi tải xong dữ liệu'}</small></span><input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} /></label>
            </div>
            <div className="settings-group">
              <span className="settings-group-title">{lang === 'en' ? 'Privacy & Data Protection' : 'Quyền riêng tư & Bảo vệ dữ liệu'}</span>
              <div className="setting-row" style={{ alignItems: 'center' }}>
                <span>
                  <strong>{lang === 'en' ? 'Privacy Policy (Law 91/2025)' : 'Chính sách Bảo mật (Luật 91/2025)'}</strong>
                  <small>{lang === 'en' ? 'Updated Nov 2, 2026 under VN Personal Data Protection Law' : 'Cập nhật 02/11/2026 theo Luật BVDLCN & NĐ 356/2025'}</small>
                </span>
                <button
                  type="button"
                  className="button secondary"
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => { closeModal(); openPrivacy(); }}
                >
                  <ShieldCheck size={14} /> {lang === 'en' ? 'View Policy' : 'Xem chính sách'}
                </button>
              </div>
              <div className="setting-row" style={{ alignItems: 'center' }}>
                <span>
                  <strong>{lang === 'en' ? 'OAuth Consent Status' : 'Trạng thái Đồng thuận Dữ liệu'}</strong>
                  <small>
                    {consentInfo
                      ? (lang === 'en' ? `Consented on ${new Date(consentInfo.consentedAt).toLocaleDateString()}` : `Đã xác nhận đồng thuận ngày ${new Date(consentInfo.consentedAt).toLocaleDateString('vi-VN')}`)
                      : (lang === 'en' ? 'No consent recorded (Guest)' : 'Chưa có bản ghi đồng thuận (Khách)')}
                  </small>
                </span>
                {(consentInfo || userEmail) && (
                  <button
                    type="button"
                    className="button secondary"
                    style={{ padding: '5px 12px', fontSize: '12px', color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => void handleRevokeConsent()}
                    title={lang === 'en' ? 'Revoke consent and erase data' : 'Rút lại đồng thuận và xóa dữ liệu cá nhân'}
                  >
                    <Trash2 size={13} /> {lang === 'en' ? 'Revoke & Erase' : 'Rút lại & Xóa'}
                  </button>
                )}
              </div>
              {revokeNotice && (
                <div style={{ fontSize: '11px', color: '#059669', padding: '6px 0', fontWeight: 600 }}>
                  ✓ {revokeNotice}
                </div>
              )}
            </div>
            <div className="settings-status"><span className="live-dot" /> {settingsSaved ? (lang === 'en' ? 'Settings saved on this browser' : 'Cài đặt đã lưu trên trình duyệt này') : (lang === 'en' ? 'Settings apply to this session only' : 'Cài đặt chỉ áp dụng trong phiên này; chưa lưu được trên trình duyệt')}</div>
          </> : <>
            <div className="modal-heading"><div><h3 id="dashboard-modal-title">{lang === 'en' ? 'User Guide' : 'Hướng dẫn sử dụng'}</h3></div><button className="modal-close-button" aria-label={lang === 'en' ? 'Close' : 'Đóng'} title={lang === 'en' ? 'Close guide' : 'Đóng hướng dẫn'} onClick={closeModal}><X size={17} /></button></div>
            <DashboardHelp activeNav={activeNav} lang={lang} />
          </>}
          <button className="button primary modal-action" onClick={closeModal}>{lang === 'en' ? 'Got It' : 'Đã hiểu'}</button>
        </div></div>}

        <div className="page-wrap">
          {authMessage && <div role="alert" className="card" style={{ padding: 16, marginBottom: 16 }}>
            <p>{authMessage}</p>
            <button className="button secondary" disabled={authLoading} onClick={handleSignInClick}>{authLoading ? (lang === 'en' ? 'Opening Google…' : 'Đang mở Google…') : (lang === 'en' ? 'Sign In Again' : 'Đăng nhập lại')}</button>
            <button className="button secondary" onClick={() => setAuthMessage('')}>Đóng</button>
          </div>}
          <div className="page-heading">
            <div>
              {filtering && (
                <span className="loading-indicator" role="status">
                  <span className="pulse-spinner" /> {t('filtering')}
                </span>
              )}
              <h1>{t('pageTitle')}</h1>
            </div>

            <div className="heading-actions">
              <button
                className={`button ${activeNav === 'Dự đoán giá AI' ? 'primary' : 'secondary'}`}
                onClick={() => setActiveNav('Dự đoán giá AI')}
              >
                <Sparkles size={16} /> {lang === 'en' ? 'AI Price Prediction' : 'Dự đoán giá AI'}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div style={{
              marginTop: '16px',
              padding: '12px 16px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              color: '#991b1b',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span><strong>Lỗi kết nối dữ liệu:</strong> {errorMessage}</span>
              <button
                className="button secondary"
                style={{ height: '28px', padding: '0 10px', fontSize: '11px' }}
                onClick={() => fetchDashboardData()}
              >
                Thử lại
              </button>
            </div>
          )}

          {/* CONTEXT-AWARE QUICK FILTER RIBBON */}
          <QuickFilterRibbon
            activeNav={activeNav}
            lang={lang}
            filterOpen={filterOpen}
            setFilterOpen={setFilterOpen}
            activeFiltersCount={activeFiltersCount}
            totalCount={totalCount}
            onResetFilters={handleClearFilters}
            onPageReset={() => setPage(1)}
            wardFilter={wardFilter}
            setWardFilter={setWardFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            furnishingFilter={furnishingFilter}
            setFurnishingFilter={setFurnishingFilter}
            priceRangeFilter={priceRangeFilter}
            setPriceRangeFilter={setPriceRangeFilter}
            sizeRangeFilter={sizeRangeFilter}
            setSizeRangeFilter={setSizeRangeFilter}
            floodRiskFilter={floodRiskFilter}
            setFloodRiskFilter={setFloodRiskFilter}
            reqElevator={reqElevator}
            setReqElevator={setReqElevator}
            reqBalcony={reqBalcony}
            setReqBalcony={setReqBalcony}
            reqPrivateBath={reqPrivateBath}
            setReqPrivateBath={setReqPrivateBath}
            reqParking={reqParking}
            setReqParking={setReqParking}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            defaultStartDate={DEFAULT_START_DATE}
            todayDate={todayDate}
            wardsOptions={WARDS_OPTIONS}
            categoryOptions={CATEGORY_OPTIONS}
            furnishingOptions={FURNISHING_OPTIONS}
          />

          {/* Active Filter Summary */}
          {activeNav !== 'Dự đoán giá AI' && activeFiltersCount > 0 && (
            <div className="active-filters-wrap" aria-label={lang === 'en' ? 'Active filters' : 'Điều kiện lọc đang áp dụng'}>
              <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>
                {lang === 'en' ? `Active Filters (${activeFiltersCount})` : `Đang lọc (${activeFiltersCount})`}
              </span>
              {(startDate || endDate) && (
                <span className="filter-chip">
                  {t('chips.date')} {startDate || t('chips.any')} — {endDate || t('chips.any')}
                  <button
                    aria-label={lang === 'en' ? 'Reset date filter' : 'Đặt lại điều kiện ngày đăng'}
                    title={startDate === DEFAULT_START_DATE && endDate === todayDate ? (lang === 'en' ? 'Clear date filter to view all history' : 'Xóa lọc ngày để xem tất cả lịch sử') : (lang === 'en' ? 'Reset to January 2026' : 'Đặt lại về mặc định từ tháng 1/2026')}
                    onClick={() => {
                      if (startDate === DEFAULT_START_DATE && endDate === todayDate) {
                        setStartDate('')
                        setEndDate('')
                      } else {
                        setStartDate(DEFAULT_START_DATE)
                        setEndDate(todayDate)
                      }
                      setPage(1)
                    }}
                  >
                    <X size={12} />
                  </button>
                </span>
              )}
              {wardFilter && (
                <span className="filter-chip">
                  {t('chips.ward')} {wardFilter}
                  <button onClick={() => { setWardFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {categoryFilter && (
                <span className="filter-chip">
                  {t('chips.category')} {translateCategoryName(categoryFilter, lang === 'en')}
                  <button onClick={() => { setCategoryFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {furnishingFilter && (
                <span className="filter-chip">
                  {t('chips.furnishing')} {translateFurnishing(furnishingFilter, lang === 'en')}
                  <button onClick={() => { setFurnishingFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {priceRangeFilter && (
                <span className="filter-chip">
                  {t('chips.price')} {priceRangeFilter === 'under_3m' ? (lang === 'en' ? '< 3M VND' : '< 3 triệu') : priceRangeFilter === '3m_5m' || priceRangeFilter === '3m_6m' ? (lang === 'en' ? '3-5M VND' : '3-5 triệu') : priceRangeFilter === '5m_8m' || priceRangeFilter === '6m_10m' ? (lang === 'en' ? '5-8M VND' : '5-8 triệu') : priceRangeFilter === '8m_15m' ? (lang === 'en' ? '8-15M VND' : '8-15 triệu') : (lang === 'en' ? '> 15M VND' : '> 15 triệu')}
                  <button onClick={() => { setPriceRangeFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {sizeRangeFilter && (
                <span className="filter-chip">
                  {t('chips.size')} {sizeRangeFilter === 'under_20' ? '< 20m²' : sizeRangeFilter === '20_35' ? '20-35m²' : sizeRangeFilter === '35_50' ? '35-50m²' : '> 50m²'}
                  <button onClick={() => { setSizeRangeFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {reqElevator && (
                <span className="filter-chip">
                  {t('chips.elevator')}
                  <button onClick={() => { setReqElevator(false); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {reqBalcony && (
                <span className="filter-chip">
                  {t('chips.balcony')}
                  <button onClick={() => { setReqBalcony(false); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {reqPrivateBath && (
                <span className="filter-chip">
                  {t('chips.privateBath')}
                  <button onClick={() => { setReqPrivateBath(false); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {reqParking && (
                <span className="filter-chip">
                  {t('chips.parking')}
                  <button onClick={() => { setReqParking(false); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {floodRiskFilter !== '' && (
                <span className="filter-chip">
                  {t('chips.risk')} {floodRiskFilter === '0' ? (lang === 'en' ? 'Low' : 'Thấp') : floodRiskFilter === '1' ? (lang === 'en' ? 'Medium' : 'Trung bình') : (lang === 'en' ? 'High' : 'Cao')}
                  <button onClick={() => { setFloodRiskFilter(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
              {searchQuery && (
                <span className="filter-chip">
                  {lang === 'en' ? 'Search:' : 'Tìm kiếm:'} &quot;{searchQuery}&quot;
                  <button onClick={() => { setSearchInput(''); setSearchQuery(''); setPage(1) }}><X size={12} /></button>
                </span>
              )}
            </div>
          )}

          {/* Navigation views or main dashboard - Synchronized with Global Filters */}
          {activeNav === 'Vị trí & khu vực' && (
            <LocationMapView
              filterQueryString={filterQueryString}
              activeFiltersCount={activeFiltersCount}
              lang={lang}
            />
          )}
          {activeNav === 'Tiện ích' && (
            <AmenitiesView
              filterQueryString={filterQueryString}
              lang={lang}
            />
          )}
          {activeNav === 'Rủi ro ngập lụt' && (
            <FloodRiskView
              filterQueryString={filterQueryString}
              wardFilter={wardFilter}
              floodRiskFilter={floodRiskFilter}
              lang={lang}
            />
          )}
          {activeNav === 'Phân tích nâng cao' && (
            <AdvancedAnalyticsView
              filterQueryString={filterQueryString}
              lang={lang}
            />
          )}

          {activeNav === 'Dự đoán giá AI' && (
            !authInitialized ? (
              <section className="ai-prediction-access ai-prediction-access--loading" role="status" aria-live="polite">
                <span className="pulse-spinner" />
                <p>{lang === 'en' ? 'Checking your sign-in status…' : 'Đang kiểm tra trạng thái đăng nhập…'}</p>
              </section>
            ) : userEmail ? (
              <PricePredictionView lang={lang} />
            ) : (
              <section className="ai-prediction-access" aria-labelledby="ai-access-title">
                <div className="ai-access-story">
                  <div className="ai-access-icon" aria-hidden="true"><Sparkles size={20} /></div>
                  <p className="ai-access-kicker">{lang === 'en' ? 'RentIQ price model' : 'Mô hình định giá RentIQ'}</p>
                  <h2 id="ai-access-title">
                    {lang === 'en' ? 'Estimate rent with local context' : 'Ước tính giá thuê theo bối cảnh địa phương'}
                  </h2>
                  <p className="ai-access-description">
                    {lang === 'en'
                      ? 'The prediction model combines property details with nearby amenities and Da Nang area patterns.'
                      : 'Mô hình kết hợp đặc điểm căn nhà với tiện ích lân cận và đặc trưng từng khu vực tại Đà Nẵng.'}
                  </p>
                </div>
                <div className="ai-access-panel">
                  <div className="ai-access-lock" aria-hidden="true"><LockKeyhole size={18} /></div>
                  <h3>{lang === 'en' ? 'Sign in to use the model' : 'Đăng nhập để dùng mô hình'}</h3>
                  <p>
                    {lang === 'en'
                      ? 'Your other dashboard views remain available without signing in.'
                      : 'Các nội dung khác trên bảng điều khiển vẫn xem được mà không cần đăng nhập.'}
                  </p>
                  <button
                    type="button"
                    className="button primary ai-access-button"
                    onClick={handleSignInClick}
                    disabled={authLoading}
                  >
                    <LogIn size={16} />
                    {authLoading
                      ? (lang === 'en' ? 'Connecting…' : 'Đang kết nối…')
                      : (lang === 'en' ? 'Sign in with Google' : 'Đăng nhập bằng Google')}
                  </button>
                </div>
              </section>
            )
          )}

          {activeNav === 'Tổng quan' && (
            <>
              <>
                  {/* KPI CARDS */}
                  <section className="kpi-grid overview-kpis">
                    <Kpi
                      icon={<Home size={18} />}
                      label={lang === 'en' ? 'Listings' : 'Tin đăng'}
                      value={kpiData?.total_listings.toLocaleString() || '0'}

                      note={lang === 'en' ? 'Matching your filters' : 'Theo bộ lọc hiện tại'}
                      tone="blue"
                    />
                    <Kpi
                      icon={<TrendingUp size={18} />}
                      label={lang === 'en' ? 'Average Rent' : 'Giá thuê trung bình'}
                      value={`${kpiData?.avg_price_million.toFixed(2) || '0'} ${lang === 'en' ? 'M' : 'tr'}`}

                      note={lang === 'en' ? 'VND / month' : 'VNĐ / tháng'}
                      tone="orange"
                    />
                    <Kpi
                      icon={<Activity size={18} />}
                      label={lang === 'en' ? 'Average Size' : 'Diện tích trung bình'}
                      value={`${kpiData?.avg_size_m2.toFixed(1) || '0'} m²`}

                      note={lang === 'en' ? 'm² / unit' : 'm²/phòng'}
                      tone="purple"
                    />
                    <Kpi
                      icon={<ShieldAlert size={18} />}
                      label={lang === 'en' ? 'Low flood risk' : 'Tỷ lệ rủi ro ngập thấp'}
                      value={`${kpiData?.flood_risk_low_percentage.toFixed(0) || '0'}%`}

                      note={lang === 'en' ? 'Share of matching listings' : 'Trong các tin đã lọc'}
                      tone="green"
                    />
                  </section>

                  {/* CHARTS GRID */}
                  <DashboardCharts trend={trendData} distribution={priceDistribution} total={kpiData?.total_listings || 0} lang={lang} />

                  {/* BOTTOM GRID: TOP WARDS & PAGINATED LISTINGS */}
                  <section className="bottom-grid">
                    {/* Top Wards */}
                    <div className="card area-card">
                      <CardHeader
                        title={lang === 'en' ? 'Listings by area' : 'Tin đăng theo khu vực'}
                        subtitle={lang === 'en' ? 'Ranked by listing count' : 'Theo số lượng tin đăng'}
                        action=""
                      />
                      <div className="ward-list">
                        {wards.length === 0 ? (
                          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--muted)' }}>
                            {lang === 'en' ? 'No matching area data' : 'Không có dữ liệu khu vực phù hợp'}
                          </div>
                        ) : (
                          wards.map((ward, index) => {
                            const tones = ['blue', 'orange', 'purple', 'green', 'blue']
                            const maxCount = Math.max(...wards.map((w) => w.count), 1)
                            const barWidth = (ward.count / maxCount) * 100
                            return (
                              <div className="ward-row" key={ward.name}>
                                <span className="rank">{index + 1 < 10 ? `0${index + 1}` : index + 1}</span>
                                <div className={`ward-icon ${tones[index % tones.length]}`}>
                                  <MapPin size={15} />
                                </div>
                                <div className="ward-name">
                                  <strong>{ward.name}</strong>
                                  <small>{ward.count} {lang === 'en' ? 'listings' : 'tin đăng'}</small>
                                </div>
                                <div className="ward-bar">
                                  <span style={{ width: `${Math.max(10, barWidth)}%` }} />
                                </div>
                                <div className="ward-price">
                                  <strong>{(ward.avgPrice / 1000000).toFixed(1)} {lang === 'en' ? 'M' : 'tr'}</strong>
                                  <small>{lang === 'en' ? 'Avg / mo' : 'TB / tháng'}</small>
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>

                    {/* Paginated Listings Table */}
                    <div className="card activity-card">
                      <div className="card-header">
                        <div className="listings-heading">
                          <h2>{t('table.title')}</h2>
                          <div className="listings-toolbar">
                            <p>{lang === 'en' ? `Showing ${records.length} / ${totalCount.toLocaleString('en-US')} results` : `Hiển thị ${records.length} / ${totalCount.toLocaleString('vi-VN')} kết quả`}</p>
                            <label className="listings-sort">
                              <span>{lang === 'en' ? 'Sort by:' : 'Sắp xếp:'}</span>
                              <select
                                className="filter-control"
                                value={`${sortBy}_${ascending}`}
                                onChange={(e) => {
                                  const separator = e.target.value.lastIndexOf('_')
                                  const col = e.target.value.slice(0, separator)
                                  const asc = e.target.value.slice(separator + 1)
                                  setSortBy(col)
                                  setAscending(asc === 'true')
                                  setPage(1)
                                }}
                              >
                                <option value="posted_date_false">{lang === 'en' ? 'Newest first' : 'Mới nhất trước'}</option>
                                <option value="posted_date_true">{lang === 'en' ? 'Oldest first' : 'Cũ nhất trước'}</option>
                                <option value="price_vnd_false">{lang === 'en' ? 'Price: High to Low' : 'Giá giảm dần'}</option>
                                <option value="price_vnd_true">{lang === 'en' ? 'Price: Low to High' : 'Giá tăng dần'}</option>
                                <option value="size_m2_false">{lang === 'en' ? 'Size: Large to Small' : 'Diện tích giảm dần'}</option>
                                <option value="size_m2_true">{lang === 'en' ? 'Size: Small to Large' : 'Diện tích tăng dần'}</option>
                              </select>
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="activity-table" aria-busy={filtering}>
                        <div className="table-head">
                          <span>{lang === 'en' ? 'Area' : 'Khu vực'}</span>
                          <span>{lang === 'en' ? 'Rent' : 'Giá thuê'}</span>
                          <span>{lang === 'en' ? 'Size' : 'Diện tích'}</span>
                          <span>{lang === 'en' ? 'Flood risk' : 'Rủi ro ngập'}</span>
                          <span>{lang === 'en' ? 'Posted' : 'Ngày đăng'}</span>
                        </div>
                        {filtering ? (
                          <div className="listings-skeleton" role="status" aria-label={lang === 'en' ? 'Loading listings' : 'Đang tải tin đăng'}>
                            {Array.from({ length: 5 }, (_, index) => (
                              <div className="listings-skeleton-row" aria-hidden="true" key={index}>
                                <span /><span /><span /><span /><span />
                              </div>
                            ))}
                          </div>
                        ) : records.length === 0 ? (
                          <div style={{ padding: '30px', textAlign: 'center', color: 'var(--muted)' }}>
                            {lang === 'en' ? 'No listings found matching current filters.' : 'Không tìm thấy tin đăng nào phù hợp với bộ lọc hiện tại.'}
                          </div>
                        ) : (
                          records.map((r, index) => {
                            const riskText =
                              lang === 'en'
                                ? (r.flood_risk_label === 0 ? 'Low' : r.flood_risk_label === 1 ? 'Medium' : 'High')
                                : (r.flood_risk_label === 0 ? 'Thấp' : r.flood_risk_label === 1 ? 'Trung bình' : 'Cao')
                            const riskClass =
                              r.flood_risk_label === 0 ? 'low' : r.flood_risk_label === 1 ? 'medium' : 'high'

                            return (
                              <button
                                type="button"
                                className="table-row table-row-interactive"
                                key={`${r.source}_${r.list_id}_${index}`}
                                onClick={() => setSelectedListing(r)}
                                aria-label={`${r.ward_name || 'Da Nang'} — ${r.price_vnd ? `${(r.price_vnd / 1000000).toFixed(1)}M` : 'Negotiable'}`}
                              >
                                <div>
                                  <strong>{r.ward_name || 'N/A'}</strong>
                                  <div style={{ fontSize: '10px', color: 'var(--muted)' }}>
                                    {translateCategoryName(r.category_name, lang === 'en') || (lang === 'en' ? 'Rental Room' : 'Phòng cho thuê')}
                                  </div>
                                </div>
                                <span>
                                  {r.price_vnd ? `${(r.price_vnd / 1000000).toFixed(1)} ${lang === 'en' ? 'M' : 'tr'}` : (lang === 'en' ? 'Negotiable' : 'Thỏa thuận')}
                                </span>
                                <span>{r.size_m2 ? `${Math.round(r.size_m2)} m²` : 'N/A'}</span>
                                <span className={`risk ${riskClass}`}>{riskText}</span>
                                <small>{r.posted_date ? r.posted_date.slice(0, 10) : (lang === 'en' ? 'Recent' : 'Gần đây')}</small>
                              </button>
                            )
                          })
                        )}
                      </div>

                      {/* Pagination Bar */}
                      <div className="pagination-container">
                        <span>
                          {lang === 'en' ? `Page ${page} / ${totalPages || 1} (${totalCount.toLocaleString('en-US')} listings)` : `Trang ${page} / ${totalPages || 1} (${totalCount.toLocaleString('vi-VN')} tin)`}
                        </span>
                        <div className="pagination-controls">
                          <button
                            type="button"
                            className="page-btn"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            aria-label={lang === 'en' ? 'Previous page' : 'Trang trước'}
                          >
                            <ChevronLeft size={14} /> {lang === 'en' ? 'Prev' : 'Trước'}
                          </button>
                          <button
                            type="button"
                            className="page-btn"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            aria-label={lang === 'en' ? 'Next page' : 'Trang sau'}
                          >
                            {lang === 'en' ? 'Next' : 'Sau'} <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
              </>
            </>
          )}
        </div>
      </section>

      {selectedListing && (
        <div className="modal-backdrop" onClick={() => setSelectedListing(null)}>
          <div
            className="quick-modal listing-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="listing-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h3 id="listing-detail-title">
                  {translateCategoryName(selectedListing.category_name, lang === 'en')} · {selectedListing.ward_name || (lang === 'en' ? 'Da Nang' : 'Đà Nẵng')}
                </h3>
                <p>
                  {selectedListing.posted_date
                    ? `${lang === 'en' ? 'Posted' : 'Ngày đăng'}: ${selectedListing.posted_date.slice(0, 10)}`
                    : (lang === 'en' ? 'Recent listing' : 'Tin đăng gần đây')}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-button"
                aria-label={lang === 'en' ? 'Close' : 'Đóng'}
                onClick={() => setSelectedListing(null)}
              >
                <X size={17} />
              </button>
            </div>

            <div className="listing-detail-grid">
              <div className="listing-detail-stat">
                <span>{lang === 'en' ? 'Monthly rent' : 'Giá thuê'}</span>
                <strong style={{ color: 'var(--blue)' }}>
                  {selectedListing.price_vnd
                    ? `${(selectedListing.price_vnd / 1000000).toFixed(2)} ${lang === 'en' ? 'M VND' : 'triệu VNĐ'}`
                    : (lang === 'en' ? 'Negotiable' : 'Thỏa thuận')}
                </strong>
              </div>
              <div className="listing-detail-stat">
                <span>{lang === 'en' ? 'Size & unit rate' : 'Diện tích & đơn giá'}</span>
                <strong>
                  {selectedListing.size_m2 ? `${Math.round(selectedListing.size_m2)} m²` : 'N/A'}
                  {selectedListing.price_per_m2_vnd
                    ? ` · ${Math.round(selectedListing.price_per_m2_vnd / 1000).toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')}k/m²`
                    : ''}
                </strong>
              </div>
              <div className="listing-detail-stat">
                <span>{lang === 'en' ? 'Furnishing' : 'Nội thất'}</span>
                <strong>{translateFurnishing(selectedListing.furnishing_status || (lang === 'en' ? 'Basic' : 'Cơ bản'), lang === 'en')}</strong>
              </div>
              <div className="listing-detail-stat">
                <span>{lang === 'en' ? 'Flood risk' : 'Rủi ro ngập'}</span>
                <strong>
                  {lang === 'en'
                    ? (selectedListing.flood_risk_label === 0 ? 'Low' : selectedListing.flood_risk_label === 1 ? 'Medium' : 'High')
                    : (selectedListing.flood_risk_label === 0 ? 'Thấp' : selectedListing.flood_risk_label === 1 ? 'Trung bình' : 'Cao')}
                </strong>
              </div>
            </div>

            <div className="listing-amenities-tags">
              {selectedListing.has_elevator === 1 && <span className="listing-amenity-tag">{lang === 'en' ? 'Elevator' : 'Thang máy'}</span>}
              {selectedListing.has_balcony === 1 && <span className="listing-amenity-tag">{lang === 'en' ? 'Balcony' : 'Ban công'}</span>}
              {selectedListing.private_bathroom === 1 && <span className="listing-amenity-tag">{lang === 'en' ? 'Private bath' : 'Vệ sinh riêng'}</span>}
              {selectedListing.has_parking === 1 && <span className="listing-amenity-tag">{lang === 'en' ? 'Parking' : 'Chỗ để xe'}</span>}
              {selectedListing.wifi === 1 && <span className="listing-amenity-tag">Wi-Fi</span>}
              {selectedListing.has_window === 1 && <span className="listing-amenity-tag">{lang === 'en' ? 'Window' : 'Cửa sổ'}</span>}
            </div>

            {selectedListing.latitude && selectedListing.longitude && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selectedListing.latitude},${selectedListing.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button secondary modal-action"
                style={{ textDecoration: 'none', marginTop: '16px' }}
              >
                <MapPin size={15} /> {lang === 'en' ? 'Open location in Google Maps' : 'Xem vị trí trên Google Maps'}
              </a>
            )}
          </div>
        </div>
      )}

      <FilterDrawer
        activeNav={activeNav}
        lang={lang}
        filterOpen={filterOpen}
        setFilterOpen={setFilterOpen}
        activeFiltersCount={activeFiltersCount}
        totalCount={totalCount}
        onResetFilters={handleClearFilters}
        onPageReset={() => setPage(1)}
        wardFilter={wardFilter}
        setWardFilter={setWardFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        furnishingFilter={furnishingFilter}
        setFurnishingFilter={setFurnishingFilter}
        priceRangeFilter={priceRangeFilter}
        setPriceRangeFilter={setPriceRangeFilter}
        sizeRangeFilter={sizeRangeFilter}
        setSizeRangeFilter={setSizeRangeFilter}
        floodRiskFilter={floodRiskFilter}
        setFloodRiskFilter={setFloodRiskFilter}
        reqElevator={reqElevator}
        setReqElevator={setReqElevator}
        reqBalcony={reqBalcony}
        setReqBalcony={setReqBalcony}
        reqPrivateBath={reqPrivateBath}
        setReqPrivateBath={setReqPrivateBath}
        reqParking={reqParking}
        setReqParking={setReqParking}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        defaultStartDate={DEFAULT_START_DATE}
        todayDate={todayDate}
        wardsOptions={WARDS_OPTIONS}
        categoryOptions={CATEGORY_OPTIONS}
        furnishingOptions={FURNISHING_OPTIONS}
      />

      <PrivacyPolicyModal
        isOpen={privacyOpen}
        onClose={closePrivacy}
        lang={lang}
        openedFromConsent={returnToConsentAfterPrivacy}
        onBackToConsent={closePrivacy}
      />
      <OAuthConsentModal
        isOpen={oauthConsentOpen}
        onClose={() => {
          setOauthConsentOpen(false)
          setReturnToConsentAfterPrivacy(false)
        }}
        onConfirm={() => void handleConsentConfirmed()}
        onOpenPrivacyPolicy={() => openPrivacy(true)}
        isLoading={authLoading}
        lang={lang}
        agreedTerms={consentAgreedTerms}
        onAgreedTermsChange={setConsentAgreedTerms}
        agreedDataUsage={consentAgreedDataUsage}
        onAgreedDataUsageChange={setConsentAgreedDataUsage}
      />
    </main>
  )
}

function Kpi({
  icon,
  label,
  value,
  note,
  tone
}: {
  icon: React.ReactNode
  label: string
  value: string
  note: string
  tone: string
}) {
  return (
    <div className="card kpi-card">
      <div className={`kpi-icon ${tone}`}>{icon}</div>
      <div className="kpi-label">
        {label}
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        <span>{note}</span>
      </div>
    </div>
  )
}

function CardHeader({
  title,
  subtitle,
  action
}: {
  title: string
  subtitle: string
  action: string
}) {
  return (
    <div className="card-header">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action && (
        <button className="card-action">
          {action} <span>→</span>
        </button>
      )}
    </div>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="legend-item">
      <i style={{ background: color }} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
