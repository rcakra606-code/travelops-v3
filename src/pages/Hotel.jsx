import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FloatingBulkBar from '../components/FloatingBulkBar';
import SkeletonLoader from '../components/SkeletonLoader';
import WhatsAppQuickMenu from '../components/WhatsAppQuickMenu';
import ConfirmModal from '../components/ConfirmModal';
import AiParserModal from '../components/shared/AiParserModal';
import ArchiveToggleButton from '../components/shared/ArchiveToggleButton';
import HotelAnalyticsTab from '../components/hotel/HotelAnalyticsTab';
import HotelBookingModal from '../components/hotel/HotelBookingModal';
import HotelInspectorDrawer from '../components/hotel/HotelInspectorDrawer';
import { buildHotelDraftsFromAi } from '../utils/hotelAiParser';
import { useFormDraft } from '../hooks/useFormDraft';
import CsvImportUtility from '../components/CsvImportUtility';
import Pagination from '../components/Pagination';
import ExportMenu from '../components/ExportMenu';
import BiPageHeader from '../components/bi/BiPageHeader';
import { useHotels } from '../context/HotelContext';
import { useUsers } from '../context/UserContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDataTable } from '../hooks/useDataTable';
import { useVirtualTable } from '../hooks/useVirtualTable';
import { useUrlParamState } from '../hooks/useUrlFilters';
import {
  COUNTRIES,
  MONTH_LABELS,
  CHART_COLORS,
  IMPORT_TEMPLATE_HEADERS,
  HOTEL_EXPORT_COLUMNS as exportColumns,
  parseLocalDay,
  toDateInputStr,
  addDaysToDateStr,
  calculateStayNights,
  parseRoomMultiplier,
  parseGuestNames,
  formatDisplayDate,
  isCancelledHotel,
  getDayDiffFromToday,
  getStatusMeta
} from '../utils/hotelHelpers';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  BarChart2,
  FileText,
  Eye,
  ArrowUpDown,
  Search,
  UploadCloud,
  BedDouble,
  Copy,
  Share2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  XCircle
} from 'lucide-react';

const Hotel = () => {
  const {
    hotels,
    loading: hotelsLoading,
    addHotel,
    updateHotel,
    deleteHotel,
    bulkUpdateHotelStatus,
    bulkDeleteHotels,
    bulkImportHotels,
    includeArchive,
    setIncludeArchive
  } = useHotels();
  const { users } = useUsers();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const isLight = theme === 'light';
  const currentUserName = user?.name || '';
  const currentUserRole = user?.role || '';

  const activeStaff = useMemo(
    () =>
      (users || []).filter(
        (u) =>
          u.status === 'Active' &&
          (u.role || '').toLowerCase() !== 'admin'
      ),
    [users]
  );

  const defaultStaffName = useMemo(() => {
    if ((currentUserRole || '').toLowerCase() === 'admin') return '';
    if (currentUserName && activeStaff.some((u) => u.name === currentUserName)) {
      return currentUserName;
    }
    return '';
  }, [currentUserName, currentUserRole, activeStaff]);

  const isAdmin = currentUserRole === 'Admin';
  const isManager = currentUserRole === 'Manager';
  const isStaff = currentUserRole === 'Staff';
  const canDelete = isAdmin;

  const canEditRecord = (recordStaff) => {
    if (isAdmin || isManager) return true;
    if (isStaff && recordStaff === currentUserName) return true;
    return false;
  };

  const hotelTabOverride =
    location.state?.openTab === 'database' || location.state?.openId ? 'database' : undefined;
  const [activeTab, setActiveTab] = useUrlParamState('tab', 'dashboard', hotelTabOverride);
  const [showImport, setShowImport] = useState(false);
  const [showAiParserModal, setShowAiParserModal] = useState(false);
  const [selectedYear, setSelectedYear] = useUrlParamState('year', 'All');

  // Table scope & bulk selection
  const [tableScope, setTableScope] = useUrlParamState('scope', 'all'); // 'all' | 'active' | 'soon' | 'missing_conf' | 'mine' | 'past' | 'cancelled'
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal & Drawer state
  const [isModalOpen, setIsModalOpen] = useState(() => Boolean(location.state?.openNew));
  const [editingHotel, setEditingHotel] = useState(null);
  const [isDuplicateMode, setIsDuplicateMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [previewHotelId, setPreviewHotelId] = useState(() => location.state?.openId || null);

  // React to deep-link / Quick Create navigation even when already mounted on /hotel
  const navTs = location.state?._ts || null;
  const [lastNavTs, setLastNavTs] = useState(navTs);
  if (navTs && navTs !== lastNavTs) {
    setLastNavTs(navTs);
    if (location.state?.openNew) {
      setEditingHotel(null);
      setIsDuplicateMode(false);
      setIsModalOpen(true);
    } else if (location.state?.openId) {
      setActiveTab('database');
      setPreviewHotelId(location.state.openId);
    }
  }

  const [countrySearch, setCountrySearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const buildEmptyForm = (prefillDate = '') => ({
    checkIn: prefillDate || '',
    checkOut: prefillDate ? addDaysToDateStr(prefillDate, 1) : '',
    hotelName: '',
    roomType: '',
    region: '',
    confirmationNumber: '',
    guestList: '',
    supplierCode: '',
    supplierName: '',
    staff: defaultStaffName,
    statusMode: 'AUTO'
  });

  const [formData, setFormData] = useState(() =>
    buildEmptyForm(location.state?.prefillDate || '')
  );

  const isNewHotelMode = isModalOpen && !editingHotel && !isDuplicateMode;
  const { hasSavedDraft, draftSavedAt, restoreDraft, clearDraft } = useFormDraft(
    'new_hotel',
    formData,
    setFormData,
    isNewHotelMode
  );

  const isHotelFormDirty = useMemo(() => {
    if (!isModalOpen) return false;
    if (editingHotel) {
      return (
        formData.hotelName !== (editingHotel.hotelName || '') ||
        formData.checkIn !== (editingHotel.checkIn || '') ||
        formData.checkOut !== (editingHotel.checkOut || '') ||
        formData.confirmationNumber !== (editingHotel.confirmationNumber || '') ||
        formData.guestList !== (editingHotel.guestList || '')
      );
    }
    return Boolean(
      formData.hotelName?.trim() ||
      formData.confirmationNumber?.trim() ||
      formData.guestList?.trim() ||
      formData.roomType?.trim()
    );
  }, [isModalOpen, editingHotel, formData]);

  const previewHotel = useMemo(
    () => hotels.find((h) => h.id === previewHotelId) || null,
    [hotels, previewHotelId]
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenModal = (hotel = null) => {
    setIsDuplicateMode(false);
    if (hotel) {
      setEditingHotel(hotel);
      setFormData({
        checkIn: hotel.checkIn || '',
        checkOut: hotel.checkOut || '',
        hotelName: hotel.hotelName || '',
        roomType: hotel.roomType || '',
        region: hotel.region || '',
        confirmationNumber: hotel.confirmationNumber || '',
        guestList: hotel.guestList || '',
        supplierCode: hotel.supplierCode || '',
        supplierName: hotel.supplierName || '',
        staff: hotel.staff || defaultStaffName,
        statusMode: isCancelledHotel(hotel.status) ? 'Cancelled' : 'AUTO'
      });
      setCountrySearch(hotel.region || '');
    } else {
      setEditingHotel(null);
      const fresh = buildEmptyForm('');
      setFormData(fresh);
      setCountrySearch('');
    }
    setIsModalOpen(true);
  };

  const handleDuplicateStay = (hotel) => {
    if (!hotel) return;
    const nextCheckIn = hotel.checkOut || hotel.checkIn || '';
    const prevNights = calculateStayNights(hotel.checkIn, hotel.checkOut);
    const nextCheckOut = nextCheckIn
      ? addDaysToDateStr(nextCheckIn, prevNights && prevNights > 0 ? prevNights : 2)
      : '';

    setEditingHotel(null);
    setIsDuplicateMode(true);
    setFormData({
      checkIn: nextCheckIn,
      checkOut: nextCheckOut,
      hotelName: '',
      roomType: hotel.roomType || '',
      region: hotel.region || '',
      confirmationNumber: '',
      guestList: hotel.guestList || '',
      supplierCode: hotel.supplierCode || '',
      supplierName: hotel.supplierName || '',
      staff: defaultStaffName || hotel.staff || '',
      statusMode: 'AUTO'
    });
    setCountrySearch(hotel.region || '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setShowConfirmClose(false);
    setEditingHotel(null);
    setIsDuplicateMode(false);
    setShowDropdown(false);
  };

  const handleRequestCloseModal = () => {
    if (isHotelFormDirty && !isSubmitting) {
      setShowConfirmClose(true);
    } else {
      handleCloseModal();
    }
  };

  const handleCopyText = async (text, label = 'Copied to clipboard') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error('Failed to copy to clipboard.');
    }
  };

  const getGuestPortalPath = (hotel) => {
    const code = (hotel?.confirmationNumber || '').trim() || hotel?.id || '';
    return code ? `/track/${encodeURIComponent(code)}` : '';
  };

  const handleCopyGuestPortal = (hotel) => {
    const path = getGuestPortalPath(hotel);
    if (!path) return;
    const url = `${window.location.origin}${path}`;
    handleCopyText(url, `Guest portal link copied for ${hotel.hotelName || 'stay'}`);
  };

  const filteredCountries = useMemo(
    () => COUNTRIES.filter((c) => c.toLowerCase().includes(countrySearch.toLowerCase())),
    [countrySearch]
  );

  const handleCountrySelect = (country) => {
    setCountrySearch(country);
    setFormData((prev) => ({ ...prev, region: country }));
    setShowDropdown(false);
  };

  const handleApplyNightPreset = (nights) => {
    const baseCheckIn = formData.checkIn || toDateInputStr(new Date());
    const nextCheckOut = addDaysToDateStr(baseCheckIn, nights);
    setFormData((prev) => ({
      ...prev,
      checkIn: baseCheckIn,
      checkOut: nextCheckOut
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.hotelName.trim()) {
      toast.warning('Please enter the Hotel Name.');
      return;
    }
    if (!formData.region.trim()) {
      toast.warning('Please select or enter a Destination / Country.');
      return;
    }
    if (!formData.checkIn || !formData.checkOut) {
      toast.warning('Please provide both Check-In and Check-Out dates.');
      return;
    }
    const nights = calculateStayNights(formData.checkIn, formData.checkOut);
    if (nights === null) {
      toast.error('Check-Out date must be on or after the Check-In date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        hotelName: formData.hotelName.trim(),
        roomType: formData.roomType.trim(),
        region: formData.region.trim(),
        confirmationNumber: formData.confirmationNumber.trim(),
        guestList: formData.guestList.trim(),
        supplierCode: formData.supplierCode.trim(),
        supplierName: formData.supplierName.trim(),
        staff: formData.staff || defaultStaffName,
        status: formData.statusMode === 'Cancelled' ? 'Cancelled' : 'AUTO'
      };

      if (editingHotel) {
        await updateHotel(editingHotel.id, payload);
        toast.success(`Updated booking at ${payload.hotelName}.`);
      } else {
        await addHotel(payload);
        clearDraft();
        toast.success(`Added hotel stay at ${payload.hotelName}.`);
      }
      handleCloseModal();
    } catch (err) {
      toast.error(err?.message || 'Failed to save hotel booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (hotel) => {
    setConfirmAction({
      title: 'Delete Hotel Booking?',
      message: `Delete hotel booking "${hotel.hotelName}"? This cannot be undone.`,
      confirmText: 'Delete Booking',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await deleteHotel(hotel.id);
          if (previewHotelId === hotel.id) setPreviewHotelId(null);
          setSelectedIds((prev) => prev.filter((item) => item !== hotel.id));
          toast.success(`Deleted "${hotel.hotelName}".`);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete hotel booking.');
        }
      }
    });
  };

  const handleBulkStatus = async (targetStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateHotelStatus(selectedIds, targetStatus);
      toast.success(
        targetStatus === 'Cancelled'
          ? `Marked ${selectedIds.length} stay(s) as Cancelled.`
          : `Synced status for ${selectedIds.length} stay(s) from stay dates.`
      );
      setSelectedIds([]);
    } catch (err) {
      toast.error(err?.message || 'Bulk status update failed.');
    }
  };

  const handleBulkDelete = () => {
    if (!canDelete || selectedIds.length === 0) return;
    setConfirmAction({
      title: `Delete ${selectedIds.length} Hotel Booking(s)?`,
      message: `Permanently delete ${selectedIds.length} selected hotel booking(s)? This cannot be undone.`,
      confirmText: 'Delete All Selected',
      onConfirm: async () => {
        const idsToDelete = [...selectedIds];
        setConfirmAction(null);
        try {
          await bulkDeleteHotels(idsToDelete);
          if (previewHotelId && idsToDelete.includes(previewHotelId)) {
            setPreviewHotelId(null);
          }
          toast.success(`Deleted ${idsToDelete.length} hotel booking(s).`);
          setSelectedIds([]);
        } catch (err) {
          toast.error(err?.message || 'Bulk delete failed.');
        }
      }
    });
  };

  const handleCsvImport = async (rows) => {
    try {
      const count = await bulkImportHotels(rows, defaultStaffName);
      toast.success(`Imported ${count} hotel booking(s) successfully!`);
      setShowImport(false);
      setActiveTab('database');
    } catch (err) {
      toast.error(err?.message || 'Failed to import spreadsheet.');
    }
  };

  // Enrich hotels with computed nights, guestCount, and countdown for fast sorting/display
  const enrichedHotels = useMemo(() => {
    return hotels.map((h) => {
      const nights = calculateStayNights(h.checkIn, h.checkOut) ?? 0;
      const roomMultiplier = parseRoomMultiplier(h.roomType);
      const roomNights = Math.max(nights, 1) * roomMultiplier;
      const guests = parseGuestNames(h.guestList);
      const diffCheckIn = getDayDiffFromToday(h.checkIn);
      const diffCheckOut = getDayDiffFromToday(h.checkOut);
      const checkInYear = h.checkIn && /^\d{4}/.test(h.checkIn) ? h.checkIn.substring(0, 4) : '';
      const hasConfirmation = Boolean((h.confirmationNumber || '').trim());

      return {
        ...h,
        nights,
        roomNights: nights > 0 ? roomNights : 0,
        guests,
        guestCount: guests.length,
        diffCheckIn,
        diffCheckOut,
        checkInYear,
        hasConfirmation
      };
    });
  }, [hotels]);

  // Available check-in years for Overview filter
  const availableYears = useMemo(() => {
    const set = new Set();
    enrichedHotels.forEach((h) => {
      if (h.checkInYear) set.add(h.checkInYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [enrichedHotels]);

  // Scope counts for All Stays pills
  const scopeCounts = useMemo(() => {
    let active = 0;
    let soon = 0;
    let missingConf = 0;
    let mine = 0;
    let past = 0;
    let cancelled = 0;

    enrichedHotels.forEach((h) => {
      const isCanc = isCancelledHotel(h.status);
      if (isCanc) {
        cancelled += 1;
      } else {
        if (h.status === 'Active' || h.status === 'Upcoming') active += 1;
        if (h.status === 'Active' || (h.diffCheckIn !== null && h.diffCheckIn >= 0 && h.diffCheckIn <= 7)) {
          soon += 1;
        }
        if (!h.hasConfirmation && h.status !== 'Past Date') {
          missingConf += 1;
        }
        if (h.status === 'Past Date') {
          past += 1;
        }
      }
      if (currentUserName && h.staff === currentUserName) {
        mine += 1;
      }
    });

    return {
      all: enrichedHotels.length,
      active,
      soon,
      missing_conf: missingConf,
      mine,
      past,
      cancelled
    };
  }, [enrichedHotels, currentUserName]);

  // Filter dataset by active scope pill before feeding useDataTable
  const scopedHotels = useMemo(() => {
    return enrichedHotels.filter((h) => {
      const isCanc = isCancelledHotel(h.status);
      if (tableScope === 'active') return !isCanc && (h.status === 'Active' || h.status === 'Upcoming');
      if (tableScope === 'soon') {
        return !isCanc && (h.status === 'Active' || (h.diffCheckIn !== null && h.diffCheckIn >= 0 && h.diffCheckIn <= 7));
      }
      if (tableScope === 'missing_conf') return !isCanc && h.status !== 'Past Date' && !h.hasConfirmation;
      if (tableScope === 'mine') return Boolean(currentUserName) && h.staff === currentUserName;
      if (tableScope === 'past') return !isCanc && h.status === 'Past Date';
      if (tableScope === 'cancelled') return isCanc;
      return true;
    });
  }, [enrichedHotels, tableScope, currentUserName]);

  const [tablePageSize, setTablePageSize] = useState(15);

  const {
    sortConfig,
    filters,
    globalSearch,
    handleSort,
    handleFilterChange,
    handleGlobalSearch,
    paginatedData,
    currentPage,
    totalPages,
    setCurrentPage,
    totalItems,
    itemsPerPage
  } = useDataTable(scopedHotels, { key: 'checkIn', direction: 'desc' }, tablePageSize);

  const {
    scrollRef: tableScrollRef,
    isVirtualized,
    virtualItems,
    paddingTop,
    paddingBottom
  } = useVirtualTable({
    count: paginatedData.length,
    estimateSize: 60,
    overscan: 8,
    threshold: 40
  });

  const visibleHotels = isVirtualized
    ? virtualItems.map((vi) => paginatedData[vi.index]).filter(Boolean)
    : paginatedData;

  // Compute full filtered list (unpaginated) so ExportMenu exports the active filtered table
  const exportableTableData = useMemo(() => {
    let list = [...scopedHotels];
    if (globalSearch) {
      const q = globalSearch.toLowerCase();
      list = list.filter((item) =>
        [
          item.hotelName,
          item.confirmationNumber,
          item.roomType,
          item.region,
          item.guestList,
          item.supplierName,
          item.supplierCode,
          item.staff,
          item.status
        ].some((val) => val && String(val).toLowerCase().includes(q))
      );
    }
    Object.keys(filters).forEach((key) => {
      if (filters[key]) {
        list = list.filter((item) =>
          String(item[key] || '').toLowerCase().includes(filters[key].toLowerCase())
        );
      }
    });
    return list;
  }, [scopedHotels, globalSearch, filters]);

  const hasActiveFilters =
    tableScope !== 'all' ||
    Boolean(globalSearch) ||
    Object.values(filters).some((v) => Boolean(v));

  const handleResetAllFilters = () => {
    setTableScope('all');
    handleGlobalSearch('');
    Object.keys(filters).forEach((k) => handleFilterChange(k, ''));
    setCurrentPage(1);
  };

  const drillIntoStays = ({ scope = 'all', search = '' }) => {
    setTableScope(scope);
    handleGlobalSearch(search);
    Object.keys(filters).forEach((k) => handleFilterChange(k, ''));
    setCurrentPage(1);
    setActiveTab('database');
  };

  // Overview analytics filtered by selectedYear
  const overviewMetrics = useMemo(() => {
    const yearFiltered =
      selectedYear === 'All'
        ? enrichedHotels
        : enrichedHotels.filter((h) => h.checkInYear === selectedYear);

    const nonCancelled = yearFiltered.filter((h) => !isCancelledHotel(h.status));
    const inHouseList = nonCancelled.filter((h) => h.status === 'Active');
    const upcomingList = nonCancelled.filter((h) => h.status === 'Upcoming');
    const checkingIn7d = upcomingList.filter(
      (h) => h.diffCheckIn !== null && h.diffCheckIn >= 0 && h.diffCheckIn <= 7
    );
    const missingConfList = nonCancelled.filter(
      (h) => h.status !== 'Past Date' && !h.hasConfirmation
    );

    const totalRoomNights = nonCancelled.reduce((sum, h) => sum + h.roomNights, 0);
    const totalStayNights = nonCancelled.reduce((sum, h) => sum + h.nights, 0);
    const avgNights =
      nonCancelled.length > 0 ? (totalStayNights / nonCancelled.length).toFixed(1) : '0.0';
    const totalGuests = nonCancelled.reduce((sum, h) => sum + h.guestCount, 0);

    // Upcoming Arrivals & In-House Radar (sorted chronologically by check-in)
    const radarStays = enrichedHotels
      .filter(
        (h) =>
          !isCancelledHotel(h.status) &&
          (h.status === 'Active' || (h.diffCheckIn !== null && h.diffCheckIn >= 0 && h.diffCheckIn <= 7))
      )
      .sort((a, b) => (a.checkIn || '').localeCompare(b.checkIn || ''))
      .slice(0, 6);

    // Monthly Stays & Room-Nights Trend
    const monthlyBuckets = MONTH_LABELS.map((m) => ({
      month: m,
      Stays: 0,
      'Room-Nights': 0
    }));
    nonCancelled.forEach((h) => {
      const d = parseLocalDay(h.checkIn);
      if (d) {
        const idx = d.getMonth();
        monthlyBuckets[idx].Stays += 1;
        monthlyBuckets[idx]['Room-Nights'] += h.roomNights;
      }
    });

    // Top Destinations
    const regionCounts = {};
    nonCancelled.forEach((h) => {
      const r = h.region || 'Unknown';
      regionCounts[r] = (regionCounts[r] || 0) + 1;
    });
    const regionData = Object.keys(regionCounts)
      .map((name, idx) => ({
        name,
        value: regionCounts[name],
        pct: nonCancelled.length > 0 ? Math.round((regionCounts[name] / nonCancelled.length) * 100) : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length]
      }))
      .sort((a, b) => b.value - a.value);

    // Bookings by Consultant (using full distinct names, shortened cleanly without colliding)
    const staffCounts = {};
    nonCancelled.forEach((h) => {
      const s = h.staff || 'Unassigned';
      if (!staffCounts[s]) {
        const parts = s.trim().split(/\s+/);
        const label =
          parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
        staffCounts[s] = { fullName: s, name: label, Stays: 0, 'Room-Nights': 0 };
      }
      staffCounts[s].Stays += 1;
      staffCounts[s]['Room-Nights'] += h.roomNights;
    });
    const staffData = Object.values(staffCounts).sort((a, b) => b.Stays - a.Stays);

    // Top Suppliers / Bedbanks
    const supplierCounts = {};
    nonCancelled.forEach((h) => {
      const sup = (h.supplierName || '').trim() || 'Direct / Unspecified';
      if (!supplierCounts[sup]) {
        supplierCounts[sup] = { name: sup, stays: 0, roomNights: 0 };
      }
      supplierCounts[sup].stays += 1;
      supplierCounts[sup].roomNights += h.roomNights;
    });
    const supplierData = Object.values(supplierCounts)
      .sort((a, b) => b.stays - a.stays)
      .slice(0, 6);

    return {
      totalBookings: yearFiltered.length,
      nonCancelledCount: nonCancelled.length,
      inHouseCount: inHouseList.length,
      upcomingCount: upcomingList.length,
      checkingIn7dCount: checkingIn7d.length,
      missingConfCount: missingConfList.length,
      totalRoomNights,
      avgNights,
      totalGuests,
      radarStays,
      monthlyBuckets,
      regionData,
      staffData,
      supplierData
    };
  }, [enrichedHotels, selectedYear]);

  // Page-level select-all helpers
  const pageIds = paginatedData.map((h) => h.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formNights = calculateStayNights(formData.checkIn, formData.checkOut);
  const formDetectedGuests = parseGuestNames(formData.guestList);

  const subtleSurface = isLight ? '#f4f9ff' : 'rgba(56, 189, 248, 0.05)';
  const chipBg = isLight ? '#f0f7ff' : 'rgba(56, 189, 248, 0.08)';
  const chipBorder = isLight ? 'rgba(2, 132, 199, 0.2)' : 'rgba(56, 189, 248, 0.22)';

  const fieldStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    color: 'var(--text-main)',
    borderRadius: '0.6rem',
    width: '100%',
    padding: '0.7rem 0.9rem',
    outline: 'none',
    fontSize: '0.875rem'
  };

  const iconFieldStyle = {
    ...fieldStyle,
    paddingLeft: '2.35rem'
  };

  const iconAdornmentStyle = {
    position: 'absolute',
    left: '0.8rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--primary)',
    pointerEvents: 'none'
  };

  return (
    <>
      <div className="page-container fade-in">
            {/* Page Header */}
            <BiPageHeader
              eyebrow="PROPERTY & ROOMING OPERATIONS"
              title="Hotel Bookings"
              subtitle="Track property stays, room configurations, bedbank suppliers, confirmation numbers, and live guest portals."
              actions={
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAiParserModal(true)}
                    style={{
                      borderColor: 'var(--border-glow)',
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      fontSize: '0.82rem',
                      padding: '0.5rem 0.9rem'
                    }}
                  >
                    <Sparkles size={15} /> AI Auto-Fill (Voucher / Email)
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowImport((prev) => !prev)}
                    style={{
                      background: showImport ? 'var(--primary-soft)' : undefined,
                      borderColor: showImport ? 'var(--primary)' : undefined,
                      color: showImport ? 'var(--primary)' : undefined,
                      fontSize: '0.82rem',
                      padding: '0.5rem 0.9rem'
                    }}
                  >
                    <UploadCloud size={15} /> Import Excel / CSV
                  </button>

                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleOpenModal()}
                    style={{ fontSize: '0.82rem', padding: '0.5rem 0.95rem' }}
                  >
                    <Plus size={15} /> Add Hotel Booking
                  </button>
                </>
              }
            />

            {/* Collapsible Spreadsheet Import Utility */}
            {showImport && (
              <CsvImportUtility
                onImport={handleCsvImport}
                templateHeaders={IMPORT_TEMPLATE_HEADERS}
              />
            )}

            {/* Navigation Tabs + Period / Export Controls */}
            <div
              className="tabs-container"
              style={{
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '1px solid var(--border)',
                flexWrap: 'wrap',
                paddingBottom: '0.15rem'
              }}
            >
              <button
                type="button"
                className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                <BarChart2 size={16} /> Overview & Arrivals
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'database' ? 'active' : ''}`}
                onClick={() => setActiveTab('database')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <FileText size={16} /> All Stays
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.1rem 0.5rem',
                    borderRadius: '999px',
                    background:
                      activeTab === 'database'
                        ? 'rgba(0, 168, 255, 0.18)'
                        : isLight
                        ? '#e2e8f0'
                        : 'rgba(148, 163, 184, 0.16)',
                    color: activeTab === 'database' ? 'var(--primary)' : 'var(--text-muted)'
                  }}
                >
                  {hotels.length}
                </span>
              </button>

              <div
                style={{
                  marginLeft: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  flexWrap: 'wrap',
                  paddingBottom: '0.4rem'
                }}
              >
                {activeTab === 'dashboard' && availableYears.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.65)',
                      padding: '0.22rem',
                      borderRadius: '999px',
                      border: '1px solid var(--border)'
                    }}
                  >
                    {['All', ...availableYears].map((yr) => {
                      const active = selectedYear === yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setSelectedYear(yr)}
                          style={{
                            border: 'none',
                            cursor: 'pointer',
                            padding: '0.28rem 0.7rem',
                            borderRadius: '999px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background: active ? 'var(--primary)' : 'transparent',
                            color: active ? '#ffffff' : 'var(--text-muted)',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {yr === 'All' ? 'All Years' : yr}
                        </button>
                      );
                    })}
                  </div>
                )}

                <ArchiveToggleButton
                  compact
                  includeArchive={includeArchive}
                  onToggle={() => setIncludeArchive((prev) => !prev)}
                />

                <ExportMenu
                  data={activeTab === 'database' ? exportableTableData : enrichedHotels}
                  columns={exportColumns}
                  filename={activeTab === 'database' ? 'Hotel_Stays_Filtered' : 'Hotel_Stays_All'}
                />
              </div>
            </div>

            {activeTab === 'dashboard' ? (
              <HotelAnalyticsTab
                overviewMetrics={overviewMetrics}
                scopeCounts={scopeCounts}
                selectedYear={selectedYear}
                isLight={isLight}
                subtleSurface={subtleSurface}
                chipBorder={chipBorder}
                drillIntoStays={drillIntoStays}
                setPreviewHotelId={setPreviewHotelId}
                handleOpenModal={handleOpenModal}
                canEditRecord={canEditRecord}
                handleCopyText={handleCopyText}
                handleCopyGuestPortal={handleCopyGuestPortal}
              />
            ) : (
              /* ALL STAYS TAB */
              <div className="fade-in">
                {/* Scope Pills + Unified Instant Search */}
                <div
                  className="card"
                  style={{
                    padding: '1rem 1.25rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem'
                  }}
                >
                  {/* Scope Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {[
                      { id: 'all', label: 'All Stays', count: scopeCounts.all },
                      { id: 'active', label: 'In-House & Upcoming', count: scopeCounts.active },
                      { id: 'soon', label: 'Checking In Soon (7d)', count: scopeCounts.soon },
                      { id: 'missing_conf', label: 'Missing Conf #', count: scopeCounts.missing_conf },
                      { id: 'mine', label: 'My Bookings', count: scopeCounts.mine },
                      { id: 'past', label: 'Checked-Out', count: scopeCounts.past },
                      { id: 'cancelled', label: 'Cancelled', count: scopeCounts.cancelled }
                    ].map((pill) => {
                      const active = tableScope === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => {
                            setTableScope(pill.id);
                            setCurrentPage(1);
                          }}
                          style={{
                            border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                            background: active
                              ? 'rgba(0, 168, 255, 0.14)'
                              : isLight
                              ? '#f8fafc'
                              : 'rgba(15, 23, 42, 0.45)',
                            color: active ? 'var(--primary)' : 'var(--text-main)',
                            borderRadius: '999px',
                            padding: '0.35rem 0.8rem',
                            fontSize: '0.78rem',
                            fontWeight: active ? 700 : 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span>{pill.label}</span>
                          <span
                            style={{
                              padding: '0.06rem 0.44rem',
                              borderRadius: '999px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: active
                                ? 'var(--primary)'
                                : isLight
                                ? '#e2e8f0'
                                : 'rgba(148, 163, 184, 0.18)',
                              color: active ? '#ffffff' : 'var(--text-muted)'
                            }}
                          >
                            {pill.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Unified Search Input + Reset */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', flex: '1 1 300px' }}>
                      <Search
                        size={16}
                        style={{
                          position: 'absolute',
                          left: '0.85rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                          pointerEvents: 'none'
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Search hotel name, confirmation #, guest name, room type, country, supplier, or staff..."
                        value={globalSearch}
                        onChange={(e) => handleGlobalSearch(e.target.value)}
                        style={{
                          ...fieldStyle,
                          paddingLeft: '2.45rem',
                          paddingRight: globalSearch ? '2.2rem' : '0.9rem'
                        }}
                      />
                      {globalSearch && (
                        <button
                          type="button"
                          onClick={() => handleGlobalSearch('')}
                          style={{
                            position: 'absolute',
                            right: '0.65rem',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center'
                          }}
                          title="Clear search"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="btn"
                        onClick={handleResetAllFilters}
                        style={{
                          background: subtleSurface,
                          border: `1px solid ${chipBorder}`,
                          color: 'var(--primary)',
                          padding: '0.62rem 0.95rem',
                          fontSize: '0.82rem'
                        }}
                      >
                        <RotateCcw size={15} /> Reset Filters
                      </button>
                    )}
                  </div>

                  {/* Bulk Selection Bar */}
                  {selectedIds.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        padding: '0.65rem 0.9rem',
                        borderRadius: '0.65rem',
                        background: isLight ? '#eef7ff' : 'rgba(0, 168, 255, 0.1)',
                        border: '1px solid rgba(0, 168, 255, 0.3)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        <span>{selectedIds.length} stay(s) selected</span>
                        <button
                          type="button"
                          onClick={() => setSelectedIds([])}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary)',
                            cursor: 'pointer',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            textDecoration: 'underline'
                          }}
                        >
                          Clear
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleBulkStatus('AUTO')}
                          style={{
                            padding: '0.38rem 0.75rem',
                            fontSize: '0.78rem',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#10b981',
                            border: '1px solid rgba(16, 185, 129, 0.28)'
                          }}
                        >
                          <CheckCircle2 size={14} /> Restore Auto Status
                        </button>

                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleBulkStatus('Cancelled')}
                          style={{
                            padding: '0.38rem 0.75rem',
                            fontSize: '0.78rem',
                            background: 'rgba(245, 158, 11, 0.14)',
                            color: '#f59e0b',
                            border: '1px solid rgba(245, 158, 11, 0.28)'
                          }}
                        >
                          <XCircle size={14} /> Mark Cancelled
                        </button>

                        {canDelete && (
                          <button
                            type="button"
                            className="btn"
                            onClick={handleBulkDelete}
                            style={{
                              padding: '0.38rem 0.75rem',
                              fontSize: '0.78rem',
                              background: 'rgba(239, 68, 68, 0.14)',
                              color: 'var(--danger)',
                              border: '1px solid rgba(239, 68, 68, 0.28)'
                            }}
                          >
                            <Trash2 size={14} /> Delete Selected
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Theme-Aware Stays Table */}
                {hotelsLoading && hotels.length === 0 ? (
                  <SkeletonLoader type="table" />
                ) : (
                <div className="card" style={{ padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '14px', border: '1px solid var(--border)', boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.25)' }}>
                  <div
                    ref={tableScrollRef}
                    className="table-sticky-wrapper desktop-table-view"
                    style={isVirtualized ? { maxHeight: '640px', overflowY: 'auto' } : undefined}
                  >
                    <table className="data-table" style={{ width: '100%', minWidth: '1100px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '40px', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={allPageSelected}
                              onChange={toggleSelectAllPage}
                              aria-label="Select all stays on page"
                              style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                            />
                          </th>
                          <th className="sticky-col-left">
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('hotelName')}
                            >
                              HOTEL & CONF #
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'hotelName' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('checkIn')}
                            >
                              STAY & NIGHTS
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'checkIn' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('roomType')}
                            >
                              ROOM TYPE
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'roomType' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('region')}
                            >
                              DESTINATION
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'region' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('guestList')}
                            >
                              GUESTS
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'guestList' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('supplierName')}
                            >
                              SUPPLIER
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'supplierName' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('staff')}
                            >
                              STAFF
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'staff' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('status')}
                            >
                              STATUS
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'status' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th className="sticky-col-right" style={{ textAlign: 'right' }}>ACTIONS</th>
                        </tr>
                      </thead>

                      <tbody>
                        {isVirtualized && paddingTop > 0 && (
                          <tr aria-hidden="true">
                            <td colSpan="10" style={{ height: `${paddingTop}px`, padding: 0, border: 'none' }} />
                          </tr>
                        )}
                        {visibleHotels.map((h) => {
                          const statusMeta = getStatusMeta(h.status, isLight);
                          const isSelected = selectedIds.includes(h.id);
                          const isCancelled = isCancelledHotel(h.status);
                          const editable = canEditRecord(h.staff);

                          let countdownTag = null;
                          if (!isCancelled && h.status === 'Upcoming' && h.diffCheckIn !== null && h.diffCheckIn >= 0 && h.diffCheckIn <= 7) {
                            countdownTag =
                              h.diffCheckIn === 0
                                ? 'Today'
                                : h.diffCheckIn === 1
                                ? 'Tomorrow'
                                : `In ${h.diffCheckIn}d`;
                          }

                          return (
                            <tr
                              key={h.id}
                              onClick={() => setPreviewHotelId(h.id)}
                              style={{
                                cursor: 'pointer',
                                opacity: isCancelled ? 0.72 : 1,
                                background: isSelected
                                  ? isLight
                                    ? 'rgba(0, 168, 255, 0.06)'
                                    : 'rgba(0, 168, 255, 0.09)'
                                  : undefined
                              }}
                            >
                              <td
                                style={{ textAlign: 'center' }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelectOne(h.id)}
                                  aria-label={`Select ${h.hotelName}`}
                                  style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                                />
                              </td>

                              <td className="sticky-col-left">
                                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                  {h.hotelName || '-'}
                                </div>
                                <div
                                  style={{ marginTop: '0.2rem' }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {h.hasConfirmation ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyText(
                                          h.confirmationNumber,
                                          `Copied confirmation # ${h.confirmationNumber}`
                                        )
                                      }
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: 0,
                                        color: 'var(--primary)',
                                        fontSize: '0.77rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                      title="Click to copy confirmation #"
                                    >
                                      Ref: {h.confirmationNumber} <Copy size={11} />
                                    </button>
                                  ) : !isCancelled && h.status !== 'Past Date' && editable ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenModal(h)}
                                      style={{
                                        background: 'rgba(245, 158, 11, 0.12)',
                                        border: '1px dashed rgba(245, 158, 11, 0.5)',
                                        borderRadius: '0.35rem',
                                        padding: '0.1rem 0.45rem',
                                        color: '#f59e0b',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      + Add Conf #
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                      No Conf #
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td>
                                <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                                  {formatDisplayDate(h.checkIn, false)} → {formatDisplayDate(h.checkOut, true)}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.22rem' }}>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      padding: '0.08rem 0.45rem',
                                      borderRadius: '999px',
                                      background: chipBg,
                                      border: `1px solid ${chipBorder}`,
                                      color: 'var(--primary)'
                                    }}
                                  >
                                    {h.nights} {h.nights === 1 ? 'Night' : 'Nights'}
                                  </span>
                                  {countdownTag && (
                                    <span
                                      style={{
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        padding: '0.08rem 0.45rem',
                                        borderRadius: '999px',
                                        background: 'rgba(245, 158, 11, 0.15)',
                                        color: '#f59e0b'
                                      }}
                                    >
                                      {countdownTag}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td>
                                {h.roomType ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.3rem',
                                      fontSize: '0.8rem',
                                      fontWeight: 600,
                                      color: 'var(--text-main)'
                                    }}
                                  >
                                    <BedDouble size={14} color="var(--primary)" /> {h.roomType}
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>-</span>
                                )}
                              </td>

                              <td>
                                <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                                  {h.region || '-'}
                                </span>
                              </td>

                              <td>
                                {h.guestCount > 0 ? (
                                  <div>
                                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)' }}>
                                      {h.guestCount} {h.guestCount === 1 ? 'Guest' : 'Guests'}
                                    </div>
                                    <div
                                      style={{
                                        maxWidth: '160px',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        fontSize: '0.8rem',
                                        color: 'var(--text-muted)'
                                      }}
                                      title={h.guests.join(', ')}
                                    >
                                      {h.guests.join(', ')}
                                    </div>
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>-</span>
                                )}
                              </td>

                              <td>
                                <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                                  {h.supplierName || '-'}
                                </div>
                                {h.supplierCode && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {h.supplierCode}
                                  </div>
                                )}
                              </td>

                              <td style={{ fontSize: '0.83rem', fontWeight: 600 }}>
                                {h.staff || '-'}
                              </td>

                              <td>
                                <span
                                  className={`badge ${statusMeta.badgeClass}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                    whiteSpace: 'nowrap',
                                    ...(statusMeta.customStyle || {})
                                  }}
                                >
                                  <span
                                    style={{
                                      width: '6px',
                                      height: '6px',
                                      borderRadius: '50%',
                                      background: statusMeta.dotColor
                                    }}
                                  />
                                  {statusMeta.label}
                                </span>
                              </td>

                              <td className="sticky-col-right" onClick={(e) => e.stopPropagation()}>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem' }}>
                                  <button
                                    type="button"
                                    className="btn"
                                    style={{
                                      padding: '0.42rem',
                                      background: 'rgba(16, 185, 129, 0.1)',
                                      color: '#10b981'
                                    }}
                                    onClick={() => setPreviewHotelId(h.id)}
                                    title="Inspect Booking"
                                  >
                                    <Eye size={15} />
                                  </button>

                                  <button
                                    type="button"
                                    className="btn"
                                    style={{
                                      padding: '0.42rem',
                                      background: 'rgba(0, 168, 255, 0.1)',
                                      color: 'var(--primary)'
                                    }}
                                    onClick={() => handleCopyGuestPortal(h)}
                                    title="Copy Guest Status Portal Link"
                                  >
                                    <Share2 size={15} />
                                  </button>

                                  <button
                                    type="button"
                                    className="btn"
                                    style={{
                                      padding: '0.42rem',
                                      background: isLight ? '#f1f5f9' : 'rgba(148, 163, 184, 0.12)',
                                      color: 'var(--text-main)'
                                    }}
                                    onClick={() => handleDuplicateStay(h)}
                                    title="Duplicate for Next Stay (check-in starts on previous check-out)"
                                  >
                                    <Copy size={15} />
                                  </button>

                                  {editable && (
                                    <button
                                      type="button"
                                      className="btn"
                                      style={{
                                        padding: '0.42rem',
                                        background: 'rgba(0, 168, 255, 0.12)',
                                        color: 'var(--primary)'
                                      }}
                                      onClick={() => handleOpenModal(h)}
                                      title="Edit Booking"
                                    >
                                      <Edit2 size={15} />
                                    </button>
                                  )}

                                  {canDelete && (
                                    <button
                                      type="button"
                                      className="btn"
                                      style={{
                                        padding: '0.42rem',
                                        background: 'rgba(239, 68, 68, 0.1)',
                                        color: 'var(--danger)'
                                      }}
                                      onClick={() => handleDelete(h)}
                                      title="Delete Booking"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {isVirtualized && paddingBottom > 0 && (
                          <tr aria-hidden="true">
                            <td colSpan="10" style={{ height: `${paddingBottom}px`, padding: 0, border: 'none' }} />
                          </tr>
                        )}

                        {hotels.length === 0 && (
                          <tr>
                            <td colSpan="10" style={{ textAlign: 'center', padding: '2.75rem 1.5rem', color: 'var(--text-muted)' }}>
                              No hotel bookings recorded yet. Click <strong>Add Hotel Booking</strong> or <strong>Import Excel / CSV</strong> to get started.
                            </td>
                          </tr>
                        )}

                        {hotels.length > 0 && paginatedData.length === 0 && (
                          <tr>
                            <td colSpan="10" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-muted)' }}>
                              <div>No hotel stays match your active filters.</div>
                              {hasActiveFilters && (
                                <button
                                  type="button"
                                  className="btn"
                                  onClick={handleResetAllFilters}
                                  style={{
                                    marginTop: '0.75rem',
                                    background: subtleSurface,
                                    border: `1px solid ${chipBorder}`,
                                    color: 'var(--primary)',
                                    padding: '0.45rem 0.9rem',
                                    fontSize: '0.8rem'
                                  }}
                                >
                                  Reset All Filters
                                </button>
                              )}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Operational Card View (<= 768px) */}
                  <div className="mobile-card-list">
                    {paginatedData.length > 0 ? (
                      paginatedData.map((h) => {
                        const statusMeta = getStatusMeta(h.status, isLight);
                        return (
                          <div
                            key={`mob-hotel-${h.id}`}
                            onClick={() => setPreviewHotelId(h.id)}
                            style={{
                              padding: '0.95rem',
                              borderRadius: '12px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.55rem',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-main)' }}>
                                  {h.hotelName || '-'}
                                </div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                                  {h.region || 'Destinasi'} · {h.roomType || 'Standard'}
                                </div>
                              </div>
                              <span className={`badge ${statusMeta.badgeClass}`} style={{ fontSize: '0.7rem' }}>
                                {statusMeta.label}
                              </span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              <span>📅 {formatDisplayDate(h.checkIn, true)} → {formatDisplayDate(h.checkOut, true)}</span>
                              <span>👤 {h.staff || '-'}</span>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                paddingTop: '0.5rem',
                                borderTop: '1px solid var(--border)'
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-subtle)' }}>
                                {h.confirmationNumber ? `Conf: ${h.confirmationNumber}` : 'Belum ada Conf #'}
                              </span>
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <WhatsAppQuickMenu
                                  moduleType="hotel"
                                  record={{ ...h, guestName: h.guestList ? h.guestList.split(',')[0].trim() : 'Tamu', bookingCode: h.confirmationNumber }}
                                  compact
                                  label="WA"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPreviewHotelId(h.id)}
                                  className="btn btn-secondary"
                                  style={{ padding: '0.32rem 0.6rem', fontSize: '0.74rem' }}
                                >
                                  Detail
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Tidak ada reservasi hotel pada filter ini.
                      </div>
                    )}
                  </div>

                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    totalItems={totalItems}
                    itemsPerPage={itemsPerPage}
                    onItemsPerPageChange={(nextSize) => {
                      setTablePageSize(nextSize);
                      setCurrentPage(1);
                    }}
                  />

                  <FloatingBulkBar
                    count={selectedIds.length}
                    itemLabel="hotel"
                    onClear={() => setSelectedIds([])}
                  >
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleBulkStatus('AUTO')}
                      style={{
                        padding: '0.35rem 0.72rem',
                        fontSize: '0.78rem',
                        background: 'rgba(16, 185, 129, 0.16)',
                        color: '#10b981',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        fontWeight: 700
                      }}
                    >
                      Sync Status
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleBulkStatus('Cancelled')}
                      style={{
                        padding: '0.35rem 0.72rem',
                        fontSize: '0.78rem',
                        background: 'rgba(245, 158, 11, 0.16)',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.35)',
                        fontWeight: 700
                      }}
                    >
                      Mark Cancelled
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={handleBulkDelete}
                        style={{ padding: '0.35rem 0.72rem', fontSize: '0.78rem', fontWeight: 700 }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </FloatingBulkBar>
                </div>
                )}
              </div>
            )}
      </div>

      <HotelBookingModal
        isOpen={isModalOpen}
        onRequestClose={handleRequestCloseModal}
        onCancel={handleCloseModal}
        onSubmit={handleSubmit}
        editingHotel={editingHotel}
        isDuplicateMode={isDuplicateMode}
        isLight={isLight}
        isSubmitting={isSubmitting}
        formData={formData}
        setFormData={setFormData}
        isNewHotelMode={isNewHotelMode}
        hasSavedDraft={hasSavedDraft}
        draftSavedAt={draftSavedAt}
        restoreDraft={restoreDraft}
        clearDraft={clearDraft}
        formNights={formNights}
        formDetectedGuests={formDetectedGuests}
        handleApplyNightPreset={handleApplyNightPreset}
        dropdownRef={dropdownRef}
        countrySearch={countrySearch}
        setCountrySearch={setCountrySearch}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
        filteredCountries={filteredCountries}
        handleCountrySelect={handleCountrySelect}
        activeStaff={activeStaff}
        currentUserName={currentUserName}
        chipBg={chipBg}
        chipBorder={chipBorder}
        fieldStyle={fieldStyle}
        iconFieldStyle={iconFieldStyle}
        iconAdornmentStyle={iconAdornmentStyle}
      />

      <HotelInspectorDrawer
        hotel={previewHotel}
        onClose={() => setPreviewHotelId(null)}
        onDuplicate={(target) => {
          setPreviewHotelId(null);
          handleDuplicateStay(target);
        }}
        onEdit={(target) => {
          setPreviewHotelId(null);
          handleOpenModal(target);
        }}
        canEditRecord={canEditRecord}
        isLight={isLight}
        subtleSurface={subtleSurface}
        chipBg={chipBg}
        chipBorder={chipBorder}
        getGuestPortalPath={getGuestPortalPath}
        handleCopyText={handleCopyText}
        handleCopyGuestPortal={handleCopyGuestPortal}
        onNavigatePortal={(portalPath) => navigate(portalPath)}
      />

      <ConfirmModal
        isOpen={showConfirmClose}
        title="Buang perubahan yang belum disimpan?"
        message="Anda memiliki isian formulir reservasi hotel yang belum disimpan. Yakin ingin menutup jendela ini?"
        confirmText="Tutup & Buang"
        cancelText="Lanjutkan Mengisi"
        variant="warning"
        onConfirm={handleCloseModal}
        onCancel={() => setShowConfirmClose(false)}
      />

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmText={confirmAction?.confirmText || 'Delete'}
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => confirmAction?.onConfirm?.()}
        onCancel={() => setConfirmAction(null)}
      />

      <AiParserModal
        isOpen={showAiParserModal}
        onClose={() => setShowAiParserModal(false)}
        title="AI Auto-Fill Reservasi Hotel"
        subtitle="Unggah PDF/foto voucher hotel (Agoda, Booking.com, Traveloka, MG) atau tempel konfirmasi email."
        endpoint="/api/hotels/parse-voucher"
        staffList={activeStaff}
        placeholderText="Contoh: Hotel Gracery Shinjuku | Check-in: 20 Dec 2026 | Check-out: 24 Dec 2026 | Conf #: AGD-991827 | Guests: Mr Budi Santoso..."
        normalizeResult={(rawAi, { fileName }) =>
          buildHotelDraftsFromAi(rawAi, {
            activeStaff,
            defaultStaffName,
            fileName
          })
        }
        renderItemSummary={(item) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-main)' }}>
              {item.hotelName} {item.region ? `• ${item.region}` : ''}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Tamu: {item.guestList || '-'} • Kamar: {item.roomType || '-'}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: '600' }}>
              {item.checkIn || '?'} s/d {item.checkOut || '?'}
              {item.confirmationNumber ? ` • Conf #${item.confirmationNumber}` : ''}
              {item.supplierName ? ` • ${item.supplierName}` : ''}
            </div>
          </div>
        )}
        onApplySingle={(draft) => {
          setEditingHotel(null);
          setIsDuplicateMode(false);
          setFormData({ ...buildEmptyForm(''), ...draft });
          setCountrySearch(draft.region || '');
          setIsModalOpen(true);
          toast.success('Draft voucher hotel dimasukkan ke formulir.');
        }}
        onApplyBatch={async (items) => {
          const count = await bulkImportHotels(items, defaultStaffName);
          if (count > 0) {
            toast.success(`Berhasil mengimpor ${count} reservasi hotel dengan AI!`);
            setActiveTab('database');
          }
        }}
        batchLabel="Simpan Semua Reservasi"
      />
    </>
  );
};

export default Hotel;
