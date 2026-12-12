import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FloatingBulkBar from '../components/FloatingBulkBar';
import SkeletonLoader from '../components/SkeletonLoader';
import WhatsAppQuickMenu from '../components/WhatsAppQuickMenu';
import ConfirmModal from '../components/ConfirmModal';
import AiParserModal from '../components/shared/AiParserModal';
import ArchiveToggleButton from '../components/shared/ArchiveToggleButton';
import CruiseAnalyticsTab from '../components/cruise/CruiseAnalyticsTab';
import CruiseBookingModal from '../components/cruise/CruiseBookingModal';
import CruiseInspectorDrawer from '../components/cruise/CruiseInspectorDrawer';
import {
  BRAND_SHIPS_MAP,
  DEFAULT_SHIP_SUGGESTIONS,
  MONTH_LABELS,
  CHART_COLORS,
  IMPORT_TEMPLATE_HEADERS,
  parseLocalDay,
  toDateInputStr,
  addDaysToDateStr,
  calculateVoyageNights,
  formatDisplayDate,
  isCancelledCruise,
  getDayDiffFromToday,
  splitPassengerInput,
  getStatusMeta
} from '../utils/cruiseHelpers';
import { buildCruiseDraftsFromAi } from '../utils/cruiseAiParser';
import { useFormDraft } from '../hooks/useFormDraft';
import CsvImportUtility from '../components/CsvImportUtility';
import Pagination from '../components/Pagination';
import ExportMenu from '../components/ExportMenu';
import BiPageHeader from '../components/bi/BiPageHeader';
import { useCruises } from '../context/CruiseContext';
import { useUsers } from '../context/UserContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useDataTable } from '../hooks/useDataTable';
import { useVirtualTable } from '../hooks/useVirtualTable';
import { useUrlParamState } from '../hooks/useUrlFilters';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  BarChart2,
  FileText,
  Compass,
  Eye,
  ArrowUpDown,
  Search,
  UploadCloud,
  Copy,
  Share2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  XCircle
} from 'lucide-react';

const Cruise = () => {
  const {
    cruises,
    loading: cruisesLoading,
    addCruise,
    updateCruise,
    deleteCruise,
    bulkUpdateCruiseStatus,
    bulkDeleteCruises,
    bulkImportCruises,
    includeArchive,
    setIncludeArchive
  } = useCruises();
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
  const canEditRecord = (recordStaff) =>
    isAdmin || isManager || (isStaff && recordStaff === currentUserName);

  const cruiseTabOverride =
    location.state?.openTab === 'database' || location.state?.openId ? 'database' : undefined;
  const [activeTab, setActiveTab] = useUrlParamState('tab', 'dashboard', cruiseTabOverride);
  const [showImport, setShowImport] = useState(false);
  const [showAiParserModal, setShowAiParserModal] = useState(false);
  const [selectedYear, setSelectedYear] = useUrlParamState('year', 'All');

  // Table scope & bulk selection
  const [tableScope, setTableScope] = useUrlParamState('scope', 'all'); // 'all' | 'active' | 'soon' | 'payment_due' | 'missing_ref' | 'mine' | 'past' | 'cancelled'
  const [selectedIds, setSelectedIds] = useState([]);

  // Modal & Drawer state
  const [isModalOpen, setIsModalOpen] = useState(() => Boolean(location.state?.openNew));
  const [editingCruise, setEditingCruise] = useState(null);
  const [isDuplicateMode, setIsDuplicateMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [previewCruiseId, setPreviewCruiseId] = useState(() => location.state?.openId || null);
  const [participantInput, setParticipantInput] = useState('');

  // React to deep-link / Quick Create navigation even when already mounted on /cruise
  const navTs = location.state?._ts || null;
  const [lastNavTs, setLastNavTs] = useState(navTs);
  if (navTs && navTs !== lastNavTs) {
    setLastNavTs(navTs);
    if (location.state?.openNew) {
      setEditingCruise(null);
      setIsDuplicateMode(false);
      setIsModalOpen(true);
    } else if (location.state?.openId) {
      setActiveTab('database');
      setPreviewCruiseId(location.state.openId);
    }
  }

  const buildEmptyForm = (prefillDate = '', prefillBrand = '', prefillShip = '') => ({
    cruiseBrand: prefillBrand || '',
    shipName: prefillShip || '',
    cruiseLine: '',
    sailingStart: prefillDate || '',
    sailingEnd: prefillDate ? addDaysToDateStr(prefillDate, 3) : '',
    finalPaymentDate: '',
    route: '',
    picName: '',
    participants: [],
    phoneNumber: '',
    email: '',
    reservationCode: '',
    staff: defaultStaffName,
    statusMode: 'AUTO'
  });

  const [formData, setFormData] = useState(() =>
    buildEmptyForm(
      location.state?.prefillDate || '',
      location.state?.prefillBrand || '',
      location.state?.prefillShip || ''
    )
  );

  const isNewCruiseMode = isModalOpen && !editingCruise && !isDuplicateMode;
  const { hasSavedDraft, draftSavedAt, restoreDraft, clearDraft } = useFormDraft(
    'new_cruise',
    formData,
    setFormData,
    isNewCruiseMode
  );

  const isCruiseFormDirty = useMemo(() => {
    if (!isModalOpen) return false;
    if (editingCruise) {
      return (
        formData.shipName !== (editingCruise.shipName || '') ||
        formData.cruiseBrand !== (editingCruise.cruiseBrand || '') ||
        formData.picName !== (editingCruise.picName || '') ||
        formData.reservationCode !== (editingCruise.reservationCode || '')
      );
    }
    return Boolean(
      formData.shipName?.trim() ||
      formData.cruiseBrand?.trim() ||
      formData.picName?.trim() ||
      formData.reservationCode?.trim()
    );
  }, [isModalOpen, editingCruise, formData]);

  const previewCruise = useMemo(
    () => cruises.find((c) => c.id === previewCruiseId) || null,
    [cruises, previewCruiseId]
  );

  const handleOpenModal = (cruise = null) => {
    setIsDuplicateMode(false);
    setParticipantInput('');
    if (cruise) {
      setEditingCruise(cruise);
      setFormData({
        cruiseBrand: cruise.cruiseBrand || '',
        shipName: cruise.shipName || '',
        cruiseLine: cruise.cruiseLine || '',
        sailingStart: cruise.sailingStart || '',
        sailingEnd: cruise.sailingEnd || '',
        finalPaymentDate: cruise.finalPaymentDate || '',
        route: cruise.route || '',
        picName: cruise.picName || '',
        participants: Array.isArray(cruise.participants) ? [...cruise.participants] : [],
        phoneNumber: cruise.phoneNumber || '',
        email: cruise.email || '',
        reservationCode: cruise.reservationCode || cruise.bookingRef || '',
        staff: cruise.staff || defaultStaffName,
        statusMode: isCancelledCruise(cruise.status) ? 'Cancelled' : 'AUTO'
      });
    } else {
      setEditingCruise(null);
      setFormData(buildEmptyForm(''));
    }
    setIsModalOpen(true);
  };

  const handleDuplicateCabin = (cruise) => {
    if (!cruise) return;
    setEditingCruise(null);
    setIsDuplicateMode(true);
    setParticipantInput('');
    setFormData({
      cruiseBrand: cruise.cruiseBrand || '',
      shipName: cruise.shipName || '',
      cruiseLine: cruise.cruiseLine || '',
      sailingStart: cruise.sailingStart || '',
      sailingEnd: cruise.sailingEnd || '',
      finalPaymentDate: cruise.finalPaymentDate || '',
      route: cruise.route || '',
      picName: '',
      participants: [],
      phoneNumber: '',
      email: '',
      reservationCode: '',
      staff: defaultStaffName || cruise.staff || '',
      statusMode: 'AUTO'
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setShowConfirmClose(false);
    setEditingCruise(null);
    setIsDuplicateMode(false);
    setParticipantInput('');
  };

  const handleRequestCloseModal = () => {
    if (isCruiseFormDirty && !isSubmitting) {
      setShowConfirmClose(true);
    } else {
      handleCloseModal();
    }
  };

  const handleAddParticipantsFromInput = () => {
    const names = splitPassengerInput(participantInput);
    if (names.length === 0) return;
    setFormData((prev) => {
      const existingLower = new Set(prev.participants.map((p) => p.toLowerCase()));
      const additions = names.filter((n) => !existingLower.has(n.toLowerCase()));
      return {
        ...prev,
        participants: [...prev.participants, ...additions]
      };
    });
    setParticipantInput('');
  };

  const handleParticipantKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddParticipantsFromInput();
    }
  };

  const removeParticipant = (idxToRemove) => {
    setFormData((prev) => ({
      ...prev,
      participants: prev.participants.filter((_, idx) => idx !== idxToRemove)
    }));
  };

  const handleApplyNightPreset = (nights) => {
    const baseStart = formData.sailingStart || toDateInputStr(new Date());
    const nextEnd = addDaysToDateStr(baseStart, nights);
    setFormData((prev) => ({
      ...prev,
      sailingStart: baseStart,
      sailingEnd: nextEnd
    }));
  };

  const handleApplyPaymentLead = (daysBefore) => {
    if (!formData.sailingStart) {
      toast.info('Select a Sailing Start date first to calculate payment deadline.');
      return;
    }
    const deadline = addDaysToDateStr(formData.sailingStart, -daysBefore);
    setFormData((prev) => ({
      ...prev,
      finalPaymentDate: deadline
    }));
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

  const getVoyagePortalPath = (cruise) => {
    const code = (cruise?.reservationCode || cruise?.bookingRef || '').trim() || cruise?.id || '';
    return code ? `/track/${encodeURIComponent(code)}` : '';
  };

  const handleCopyVoyagePortal = (cruise) => {
    const path = getVoyagePortalPath(cruise);
    if (!path) return;
    const url = `${window.location.origin}${path}`;
    handleCopyText(
      url,
      `Voyage Pass link copied for ${cruise.shipName || cruise.cruiseBrand || 'sailing'}`
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.cruiseBrand.trim() || !formData.shipName.trim()) {
      toast.warning('Please enter both Cruise Brand and Ship Name.');
      return;
    }
    if (!formData.sailingStart || !formData.sailingEnd) {
      toast.warning('Please select both Sailing Start and Sailing End dates.');
      return;
    }
    const nights = calculateVoyageNights(formData.sailingStart, formData.sailingEnd);
    if (nights === null) {
      toast.error('Sailing End date must be on or after the Sailing Start date.');
      return;
    }
    if (!formData.picName.trim()) {
      toast.warning('Please enter the Lead Passenger (PIC) name.');
      return;
    }

    // Merge any un-submitted text in participantInput
    let mergedParticipants = [...formData.participants];
    if (participantInput.trim()) {
      const extra = splitPassengerInput(participantInput);
      const existingLower = new Set(mergedParticipants.map((p) => p.toLowerCase()));
      extra.forEach((name) => {
        if (!existingLower.has(name.toLowerCase())) {
          mergedParticipants.push(name);
          existingLower.add(name.toLowerCase());
        }
      });
    }

    setIsSubmitting(true);
    try {
      const payload = {
        cruiseBrand: formData.cruiseBrand.trim(),
        shipName: formData.shipName.trim(),
        cruiseLine: formData.cruiseLine.trim(),
        sailingStart: formData.sailingStart,
        sailingEnd: formData.sailingEnd,
        finalPaymentDate: formData.finalPaymentDate || null,
        route: formData.route.trim(),
        picName: formData.picName.trim(),
        participants: mergedParticipants,
        paxCount: 1 + mergedParticipants.length,
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email.trim(),
        reservationCode: formData.reservationCode.trim(),
        staff: formData.staff || defaultStaffName,
        status: formData.statusMode === 'Cancelled' ? 'Cancelled' : 'AUTO'
      };

      if (editingCruise) {
        await updateCruise(editingCruise.id, payload);
        toast.success(`Updated voyage on ${payload.shipName} (${payload.picName}).`);
      } else {
        await addCruise(payload);
        clearDraft();
        toast.success(`Created cruise booking on ${payload.shipName} (${payload.picName}).`);
      }
      handleCloseModal();
    } catch (err) {
      toast.error(err?.message || 'Failed to save cruise booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (cruise) => {
    setConfirmAction({
      title: 'Delete Cruise Booking?',
      message: `Delete cruise booking for "${cruise.picName}" on ${cruise.shipName || cruise.cruiseBrand}? This cannot be undone.`,
      confirmText: 'Delete Booking',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await deleteCruise(cruise.id);
          if (previewCruiseId === cruise.id) setPreviewCruiseId(null);
          setSelectedIds((prev) => prev.filter((item) => item !== cruise.id));
          toast.success(`Deleted booking for "${cruise.picName}".`);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete cruise booking.');
        }
      }
    });
  };

  const handleBulkStatus = async (targetStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateCruiseStatus(selectedIds, targetStatus);
      toast.success(
        targetStatus === 'Cancelled'
          ? `Marked ${selectedIds.length} voyage(s) as Cancelled.`
          : `Synced voyage status for ${selectedIds.length} booking(s).`
      );
      setSelectedIds([]);
    } catch (err) {
      toast.error(err?.message || 'Bulk status update failed.');
    }
  };

  const handleBulkDelete = () => {
    if (!canDelete || selectedIds.length === 0) return;
    setConfirmAction({
      title: `Delete ${selectedIds.length} Cruise Booking(s)?`,
      message: `Permanently delete ${selectedIds.length} selected cruise booking(s)? This cannot be undone.`,
      confirmText: 'Delete All Selected',
      onConfirm: async () => {
        const idsToDelete = [...selectedIds];
        setConfirmAction(null);
        try {
          await bulkDeleteCruises(idsToDelete);
          if (previewCruiseId && idsToDelete.includes(previewCruiseId)) {
            setPreviewCruiseId(null);
          }
          toast.success(`Deleted ${idsToDelete.length} cruise booking(s).`);
          setSelectedIds([]);
        } catch (err) {
          toast.error(err?.message || 'Bulk delete failed.');
        }
      }
    });
  };

  const handleCsvImport = async (rows) => {
    try {
      const count = await bulkImportCruises(rows, defaultStaffName);
      toast.success(`Imported ${count} cruise booking(s) successfully!`);
      setShowImport(false);
      setActiveTab('database');
    } catch (err) {
      toast.error(err?.message || 'Failed to import spreadsheet.');
    }
  };

  // Enrich cruises with computed voyage nights, totalPax, passenger manifest text, and countdowns
  const enrichedCruises = useMemo(() => {
    return cruises.map((c) => {
      const participants = Array.isArray(c.participants) ? c.participants : [];
      const totalPax =
        participants.length > 0
          ? 1 + participants.length
          : Math.max(1, Number(c.paxCount) || 1);
      const nights = calculateVoyageNights(c.sailingStart, c.sailingEnd) ?? 0;
      const paxNights = Math.max(nights, 1) * totalPax;
      const diffSailing = getDayDiffFromToday(c.sailingStart);
      const diffPayment = getDayDiffFromToday(c.finalPaymentDate);
      const refCode = (c.reservationCode || c.bookingRef || '').trim();
      const hasRef = Boolean(refCode);
      const sailingYear =
        c.sailingStart && /^\d{4}/.test(c.sailingStart) ? c.sailingStart.substring(0, 4) : '';
      const isCanc = isCancelledCruise(c.status);

      // Payment is due soon if sailing hasn't completed/cancelled and finalPaymentDate is <= 14 days from today (including overdue)
      const isPaymentUrgent =
        !isCanc &&
        c.status !== 'Past Date' &&
        Boolean(c.finalPaymentDate) &&
        diffPayment !== null &&
        diffPayment <= 14;

      const accompanyingText = participants.join(', ');
      const allPassengersText = [c.picName, ...participants].filter(Boolean).join(', ');

      return {
        ...c,
        refCode,
        hasRef,
        participants,
        totalPax,
        nights,
        paxNights: nights > 0 ? paxNights : 0,
        diffSailing,
        diffPayment,
        isPaymentUrgent,
        sailingYear,
        accompanyingText,
        allPassengersText
      };
    });
  }, [cruises]);

  const availableYears = useMemo(() => {
    const set = new Set();
    enrichedCruises.forEach((c) => {
      if (c.sailingYear) set.add(c.sailingYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [enrichedCruises]);

  // Scope counts for All Voyages pills
  const scopeCounts = useMemo(() => {
    let active = 0;
    let soon = 0;
    let paymentDue = 0;
    let missingRef = 0;
    let mine = 0;
    let past = 0;
    let cancelled = 0;

    enrichedCruises.forEach((c) => {
      const isCanc = isCancelledCruise(c.status);
      if (isCanc) {
        cancelled += 1;
      } else {
        if (c.status === 'Active' || c.status === 'Upcoming') active += 1;
        if (
          c.status === 'Active' ||
          (c.diffSailing !== null && c.diffSailing >= 0 && c.diffSailing <= 14)
        ) {
          soon += 1;
        }
        if (c.isPaymentUrgent) {
          paymentDue += 1;
        }
        if (!c.hasRef && c.status !== 'Past Date') {
          missingRef += 1;
        }
        if (c.status === 'Past Date') {
          past += 1;
        }
      }
      if (currentUserName && c.staff === currentUserName) {
        mine += 1;
      }
    });

    return {
      all: enrichedCruises.length,
      active,
      soon,
      payment_due: paymentDue,
      missing_ref: missingRef,
      mine,
      past,
      cancelled
    };
  }, [enrichedCruises, currentUserName]);

  const scopedCruises = useMemo(() => {
    return enrichedCruises.filter((c) => {
      const isCanc = isCancelledCruise(c.status);
      if (tableScope === 'active') return !isCanc && (c.status === 'Active' || c.status === 'Upcoming');
      if (tableScope === 'soon') {
        return (
          !isCanc &&
          (c.status === 'Active' ||
            (c.diffSailing !== null && c.diffSailing >= 0 && c.diffSailing <= 14))
        );
      }
      if (tableScope === 'payment_due') return c.isPaymentUrgent;
      if (tableScope === 'missing_ref') return !isCanc && c.status !== 'Past Date' && !c.hasRef;
      if (tableScope === 'mine') return Boolean(currentUserName) && c.staff === currentUserName;
      if (tableScope === 'past') return !isCanc && c.status === 'Past Date';
      if (tableScope === 'cancelled') return isCanc;
      return true;
    });
  }, [enrichedCruises, tableScope, currentUserName]);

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
  } = useDataTable(scopedCruises, { key: 'sailingStart', direction: 'desc' }, tablePageSize);

  const {
    scrollRef: tableScrollRef,
    isVirtualized,
    virtualItems,
    paddingTop,
    paddingBottom
  } = useVirtualTable({
    count: paginatedData.length,
    estimateSize: 64,
    overscan: 8,
    threshold: 40
  });

  const visibleCruises = isVirtualized
    ? virtualItems.map((vi) => paginatedData[vi.index]).filter(Boolean)
    : paginatedData;

  const exportableTableData = useMemo(() => {
    let list = [...scopedCruises];
    if (globalSearch) {
      const q = globalSearch.toLowerCase();
      list = list.filter((item) =>
        [
          item.cruiseBrand,
          item.shipName,
          item.refCode,
          item.cruiseLine,
          item.route,
          item.picName,
          item.allPassengersText,
          item.phoneNumber,
          item.email,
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
  }, [scopedCruises, globalSearch, filters]);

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

  const drillIntoVoyages = ({ scope = 'all', search = '' }) => {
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
        ? enrichedCruises
        : enrichedCruises.filter((c) => c.sailingYear === selectedYear);

    const nonCancelled = yearFiltered.filter((c) => !isCancelledCruise(c.status));
    const atSeaList = nonCancelled.filter((c) => c.status === 'Active');
    const upcomingList = nonCancelled.filter((c) => c.status === 'Upcoming');
    const sailing14d = upcomingList.filter(
      (c) => c.diffSailing !== null && c.diffSailing >= 0 && c.diffSailing <= 14
    );
    const paymentDueList = nonCancelled.filter((c) => c.isPaymentUrgent);
    const missingRefList = nonCancelled.filter(
      (c) => c.status !== 'Past Date' && !c.hasRef
    );

    const totalPassengers = nonCancelled.reduce((sum, c) => sum + c.totalPax, 0);
    const totalPaxNights = nonCancelled.reduce((sum, c) => sum + c.paxNights, 0);
    const totalVoyageNights = nonCancelled.reduce((sum, c) => sum + c.nights, 0);
    const avgNights =
      nonCancelled.length > 0 ? (totalVoyageNights / nonCancelled.length).toFixed(1) : '0.0';

    // Actionable Radar: At Sea, Sailing in <= 14d, or Final Payment Due in <= 14d
    const radarVoyages = enrichedCruises
      .filter(
        (c) =>
          !isCancelledCruise(c.status) &&
          (c.status === 'Active' ||
            (c.diffSailing !== null && c.diffSailing >= 0 && c.diffSailing <= 14) ||
            c.isPaymentUrgent)
      )
      .sort((a, b) => (a.sailingStart || '').localeCompare(b.sailingStart || ''))
      .slice(0, 6);

    // Monthly Sailings & Passengers
    const monthlyBuckets = MONTH_LABELS.map((m) => ({
      month: m,
      Sailings: 0,
      Passengers: 0
    }));
    nonCancelled.forEach((c) => {
      const d = parseLocalDay(c.sailingStart);
      if (d) {
        const idx = d.getMonth();
        monthlyBuckets[idx].Sailings += 1;
        monthlyBuckets[idx].Passengers += c.totalPax;
      }
    });

    // Cruise Brands Breakdown
    const brandCounts = {};
    nonCancelled.forEach((c) => {
      const brand = c.cruiseBrand || 'Other Line';
      brandCounts[brand] = (brandCounts[brand] || 0) + 1;
    });
    const brandData = Object.keys(brandCounts)
      .map((name, idx) => ({
        name,
        value: brandCounts[name],
        pct:
          nonCancelled.length > 0
            ? Math.round((brandCounts[name] / nonCancelled.length) * 100)
            : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length]
      }))
      .sort((a, b) => b.value - a.value);

    // Bookings by Consultant (PIC)
    const staffCounts = {};
    nonCancelled.forEach((c) => {
      const s = c.staff || 'Unassigned';
      if (!staffCounts[s]) {
        const parts = s.trim().split(/\s+/);
        const label = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
        staffCounts[s] = { fullName: s, name: label, Bookings: 0, Passengers: 0 };
      }
      staffCounts[s].Bookings += 1;
      staffCounts[s].Passengers += c.totalPax;
    });
    const staffData = Object.values(staffCounts).sort((a, b) => b.Bookings - a.Bookings);

    // Top Ships Ranking
    const shipCounts = {};
    nonCancelled.forEach((c) => {
      const ship = (c.shipName || c.cruiseBrand || 'Unspecified Ship').trim();
      if (!shipCounts[ship]) {
        shipCounts[ship] = {
          name: ship,
          brand: c.cruiseBrand || '',
          bookings: 0,
          pax: 0
        };
      }
      shipCounts[ship].bookings += 1;
      shipCounts[ship].pax += c.totalPax;
    });
    const shipData = Object.values(shipCounts)
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 6);

    return {
      nonCancelledCount: nonCancelled.length,
      atSeaCount: atSeaList.length,
      upcomingCount: upcomingList.length,
      activeAndUpcomingCount: atSeaList.length + upcomingList.length,
      sailing14dCount: sailing14d.length,
      paymentDueCount: paymentDueList.length,
      missingRefCount: missingRefList.length,
      totalPassengers,
      totalPaxNights,
      avgNights,
      radarVoyages,
      monthlyBuckets,
      brandData,
      staffData,
      shipData
    };
  }, [enrichedCruises, selectedYear]);

  const exportColumns = [
    { header: 'Cruise Brand', key: 'cruiseBrand', format: null },
    { header: 'Ship Name', key: 'shipName', format: null },
    { header: 'Reservation Code', key: 'refCode', format: null },
    { header: 'Cabin / Category', key: 'cruiseLine', format: null },
    { header: 'Sailing Start', key: 'sailingStart', format: null },
    { header: 'Sailing End', key: 'sailingEnd', format: null },
    { header: 'Nights', key: 'nights', format: null },
    { header: 'Final Payment Date', key: 'finalPaymentDate', format: null },
    { header: 'Route', key: 'route', format: null },
    { header: 'Lead Passenger (PIC)', key: 'picName', format: null },
    { header: 'Accompanying Passengers', key: 'accompanyingText', format: null },
    { header: 'Total Pax', key: 'totalPax', format: null },
    { header: 'Phone Number', key: 'phoneNumber', format: null },
    { header: 'Email', key: 'email', format: null },
    { header: 'Staff', key: 'staff', format: null },
    { header: 'Status', key: 'status', format: null }
  ];

  // Page-level selection helpers
  const pageIds = paginatedData.map((c) => c.id);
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

  const formNights = calculateVoyageNights(formData.sailingStart, formData.sailingEnd);
  const pendingTypedPax = splitPassengerInput(participantInput).length;
  const formTotalPax = 1 + formData.participants.length + pendingTypedPax;
  const shipSuggestions =
    BRAND_SHIPS_MAP[formData.cruiseBrand] || DEFAULT_SHIP_SUGGESTIONS;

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
              eyebrow="VOYAGE & CABIN OPERATIONS"
              title="Cruise Management"
              subtitle="Manage cruise lines, cabin categories, passenger manifests, final payment deadlines, and digital Voyage Passes."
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
                    <Sparkles size={15} /> AI Auto-Fill (Konfirmasi)
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate('/cruise-guide')}
                    style={{
                      fontSize: '0.82rem',
                      padding: '0.5rem 0.9rem'
                    }}
                  >
                    <Compass size={15} /> Panduan Sales Cruise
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
                    <Plus size={15} /> Add Cruise Booking
                  </button>
                </>
              }
            />

            {/* Collapsible Spreadsheet Import */}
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
                <BarChart2 size={16} /> Overview & Sailings
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'database' ? 'active' : ''}`}
                onClick={() => setActiveTab('database')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <FileText size={16} /> All Voyages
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
                  {cruises.length}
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
                  data={activeTab === 'database' ? exportableTableData : enrichedCruises}
                  columns={exportColumns}
                  filename={activeTab === 'database' ? 'Cruise_Voyages_Filtered' : 'Cruise_Voyages_All'}
                />
              </div>
            </div>

            {activeTab === 'dashboard' ? (
              <CruiseAnalyticsTab
                overviewMetrics={overviewMetrics}
                scopeCounts={scopeCounts}
                selectedYear={selectedYear}
                isLight={isLight}
                subtleSurface={subtleSurface}
                chipBorder={chipBorder}
                drillIntoVoyages={drillIntoVoyages}
                setPreviewCruiseId={setPreviewCruiseId}
                handleOpenModal={handleOpenModal}
                handleCopyText={handleCopyText}
                handleCopyVoyagePortal={handleCopyVoyagePortal}
                canEditRecord={canEditRecord}
              />
            ) : (
              /* ALL VOYAGES TAB */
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
                      { id: 'all', label: 'All Voyages', count: scopeCounts.all },
                      { id: 'active', label: 'At Sea & Upcoming', count: scopeCounts.active },
                      { id: 'soon', label: 'Sailing Soon (14d)', count: scopeCounts.soon },
                      { id: 'payment_due', label: 'Payment Due (14d)', count: scopeCounts.payment_due },
                      { id: 'missing_ref', label: 'Missing Ref', count: scopeCounts.missing_ref },
                      { id: 'mine', label: 'My Bookings', count: scopeCounts.mine },
                      { id: 'past', label: 'Completed', count: scopeCounts.past },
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
                        placeholder="Search cruise line, ship, reservation code, cabin, route, lead PIC, passenger names, phone, or staff..."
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
                        <span>{selectedIds.length} voyage(s) selected</span>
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

                {/* Theme-Aware Voyages Table */}
                {cruisesLoading && cruises.length === 0 ? (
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
                              aria-label="Select all voyages on page"
                              style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                            />
                          </th>
                          <th className="sticky-col-left">
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('shipName')}
                            >
                              SHIP, BRAND & REF
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'shipName' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('sailingStart')}
                            >
                              SAILING & PAYMENT
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'sailingStart' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('route')}
                            >
                              ROUTE & CABIN
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'route' ? 'var(--primary)' : 'currentColor'}
                              />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                              onClick={() => handleSort('picName')}
                            >
                              LEAD PIC & PAX
                              <ArrowUpDown
                                size={13}
                                color={sortConfig.key === 'picName' ? 'var(--primary)' : 'currentColor'}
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
                            <td colSpan="8" style={{ height: `${paddingTop}px`, padding: 0, border: 'none' }} />
                          </tr>
                        )}
                        {visibleCruises.map((crs) => {
                          const statusMeta = getStatusMeta(crs.status, isLight);
                          const isSelected = selectedIds.includes(crs.id);
                          const isCancelled = isCancelledCruise(crs.status);
                          const editable = canEditRecord(crs.staff);

                          let countdownTag = null;
                          if (
                            !isCancelled &&
                            crs.status === 'Upcoming' &&
                            crs.diffSailing !== null &&
                            crs.diffSailing >= 0 &&
                            crs.diffSailing <= 14
                          ) {
                            countdownTag =
                              crs.diffSailing === 0
                                ? 'Today'
                                : crs.diffSailing === 1
                                ? 'Tomorrow'
                                : `In ${crs.diffSailing}d`;
                          }

                          return (
                            <tr
                              key={crs.id}
                              onClick={() => setPreviewCruiseId(crs.id)}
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
                                  onChange={() => toggleSelectOne(crs.id)}
                                  aria-label={`Select ${crs.shipName || crs.cruiseBrand}`}
                                  style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                                />
                              </td>

                              <td className="sticky-col-left">
                                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                                  {crs.shipName || crs.cruiseBrand || '-'}
                                </div>
                                {crs.cruiseBrand && crs.shipName && (
                                  <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                                    {crs.cruiseBrand}
                                  </div>
                                )}
                                <div
                                  style={{ marginTop: '0.2rem' }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {crs.hasRef ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyText(
                                          crs.refCode,
                                          `Copied reservation code ${crs.refCode}`
                                        )
                                      }
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: 0,
                                        color: 'var(--primary)',
                                        fontSize: '0.76rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                      }}
                                      title="Click to copy reservation code"
                                    >
                                      Ref: {crs.refCode} <Copy size={11} />
                                    </button>
                                  ) : !isCancelled && crs.status !== 'Past Date' && editable ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenModal(crs)}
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
                                      + Add Ref #
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                      No Ref #
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td>
                                <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                                  {formatDisplayDate(crs.sailingStart, false)} → {formatDisplayDate(crs.sailingEnd, true)}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.22rem' }}>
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
                                    {crs.nights} {crs.nights === 1 ? 'Night' : 'Nights'}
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

                                {crs.finalPaymentDate && (
                                  <div
                                    style={{
                                      fontSize: '0.73rem',
                                      marginTop: '0.22rem',
                                      fontWeight: crs.isPaymentUrgent ? 700 : 500,
                                      color: crs.isPaymentUrgent
                                        ? crs.diffPayment < 0
                                          ? '#ef4444'
                                          : '#f59e0b'
                                        : 'var(--text-muted)'
                                    }}
                                  >
                                    Pay Due: {formatDisplayDate(crs.finalPaymentDate, true)}
                                  </div>
                                )}
                              </td>

                              <td>
                                <div
                                  style={{
                                    maxWidth: '210px',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    fontWeight: 600,
                                    fontSize: '0.83rem',
                                    color: 'var(--text-main)'
                                  }}
                                  title={crs.route}
                                >
                                  {crs.route || '-'}
                                </div>
                                {crs.cruiseLine && (
                                  <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600, marginTop: '0.15rem' }}>
                                    {crs.cruiseLine}
                                  </div>
                                )}
                              </td>

                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-main)' }}>
                                    {crs.picName || '-'}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '0.71rem',
                                      fontWeight: 700,
                                      padding: '0.08rem 0.45rem',
                                      borderRadius: '999px',
                                      background: chipBg,
                                      border: `1px solid ${chipBorder}`,
                                      color: 'var(--primary)',
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {crs.totalPax} Pax
                                  </span>
                                </div>
                                {crs.participants.length > 0 && (
                                  <div
                                    style={{
                                      maxWidth: '175px',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      fontSize: '0.76rem',
                                      color: 'var(--text-muted)',
                                      marginTop: '0.15rem'
                                    }}
                                    title={crs.participants.join(', ')}
                                  >
                                    +{crs.participants.join(', ')}
                                  </div>
                                )}
                              </td>

                              <td style={{ fontSize: '0.83rem', fontWeight: 600 }}>
                                {crs.staff || '-'}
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
                                    onClick={() => setPreviewCruiseId(crs.id)}
                                    title="Inspect Voyage"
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
                                    onClick={() => handleCopyVoyagePortal(crs)}
                                    title="Copy Cruise Voyage Pass Link"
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
                                    onClick={() => handleDuplicateCabin(crs)}
                                    title="Duplicate Cabin on Same Sailing"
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
                                      onClick={() => handleOpenModal(crs)}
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
                                      onClick={() => handleDelete(crs)}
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
                            <td colSpan="8" style={{ height: `${paddingBottom}px`, padding: 0, border: 'none' }} />
                          </tr>
                        )}

                        {cruises.length === 0 && (
                          <tr>
                            <td colSpan="8" style={{ textAlign: 'center', padding: '2.75rem 1.5rem', color: 'var(--text-muted)' }}>
                              No cruise bookings recorded yet. Click <strong>Add Cruise Booking</strong> or <strong>Import Excel / CSV</strong> to get started.
                            </td>
                          </tr>
                        )}

                        {cruises.length > 0 && paginatedData.length === 0 && (
                          <tr>
                            <td colSpan="8" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-muted)' }}>
                              <div>No cruise voyages match your active filters.</div>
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
                      paginatedData.map((crs) => {
                        const statusMeta = getStatusMeta(crs.status, isLight);
                        return (
                          <div
                            key={`mob-cruise-${crs.id}`}
                            onClick={() => setPreviewCruiseId(crs.id)}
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
                                  {crs.shipName || crs.cruiseBrand || '-'}
                                </div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                                  {crs.picName || 'Tamu'} · {crs.route || 'Rute'}
                                </div>
                              </div>
                              <span className={`badge ${statusMeta.badgeClass}`} style={{ fontSize: '0.7rem' }}>
                                {statusMeta.label}
                              </span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              <span>⛵ {formatDisplayDate(crs.sailingStart, true)} → {formatDisplayDate(crs.sailingEnd, true)}</span>
                              <span>👤 {crs.staff || '-'}</span>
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
                                {crs.refCode ? `Ref: ${crs.refCode}` : 'No Ref'}
                              </span>
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <WhatsAppQuickMenu
                                  moduleType="cruise"
                                  record={{ ...crs, guestName: crs.picName, bookingRef: crs.refCode || crs.reservationCode || crs.bookingRef }}
                                  phone={crs.phoneNumber}
                                  compact
                                  label="WA"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPreviewCruiseId(crs.id)}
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
                        Tidak ada pelayaran cruise pada filter ini.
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
                    itemLabel="cruise"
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


      {/* ADD / EDIT / DUPLICATE CABIN MODAL */}
      <CruiseBookingModal
        isModalOpen={isModalOpen}
        editingCruise={editingCruise}
        isDuplicateMode={isDuplicateMode}
        isSubmitting={isSubmitting}
        formData={formData}
        setFormData={setFormData}
        formNights={formNights}
        formTotalPax={formTotalPax}
        participantInput={participantInput}
        setParticipantInput={setParticipantInput}
        shipSuggestions={shipSuggestions}
        activeStaff={activeStaff}
        currentUserName={currentUserName}
        isNewCruiseMode={isNewCruiseMode}
        hasSavedDraft={hasSavedDraft}
        draftSavedAt={draftSavedAt}
        restoreDraft={restoreDraft}
        clearDraft={clearDraft}
        handleCloseModal={handleCloseModal}
        handleRequestCloseModal={handleRequestCloseModal}
        handleSubmit={handleSubmit}
        handleAddParticipantsFromInput={handleAddParticipantsFromInput}
        handleParticipantKeyDown={handleParticipantKeyDown}
        removeParticipant={removeParticipant}
        handleApplyNightPreset={handleApplyNightPreset}
        handleApplyPaymentLead={handleApplyPaymentLead}
        isLight={isLight}
        subtleSurface={subtleSurface}
        chipBg={chipBg}
        chipBorder={chipBorder}
        fieldStyle={fieldStyle}
        iconFieldStyle={iconFieldStyle}
        iconAdornmentStyle={iconAdornmentStyle}
      />

      {/* SLIDE-OVER CRUISE INSPECTOR DRAWER */}
      <CruiseInspectorDrawer
        previewCruise={previewCruise}
        setPreviewCruiseId={setPreviewCruiseId}
        navigate={navigate}
        isLight={isLight}
        subtleSurface={subtleSurface}
        chipBg={chipBg}
        chipBorder={chipBorder}
        canEditRecord={canEditRecord}
        handleOpenModal={handleOpenModal}
        handleDuplicateCabin={handleDuplicateCabin}
        handleCopyText={handleCopyText}
        getVoyagePortalPath={getVoyagePortalPath}
        handleCopyVoyagePortal={handleCopyVoyagePortal}
      />

      <ConfirmModal
        isOpen={showConfirmClose}
        title="Buang perubahan yang belum disimpan?"
        message="Anda memiliki isian formulir booking cruise yang belum disimpan. Yakin ingin menutup jendela ini?"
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
        title="AI Auto-Fill Pelayaran Cruise"
        subtitle="Unggah PDF/foto booking confirmation (Royal Caribbean, Genting Dream, Princess, dll) atau tempel email konfirmasi."
        endpoint="/api/cruises/parse-confirmation"
        staffList={activeStaff}
        placeholderText="Contoh: Ship: Genting Dream | Sailing: 10 Jan 2027 - 13 Jan 2027 | Ref: RWC-88219 | Guests: Hendra Wijaya, Maya Sari..."
        normalizeResult={(rawAi, { fileName }) =>
          buildCruiseDraftsFromAi(rawAi, {
            activeStaff,
            defaultStaffName,
            fileName
          })
        }
        renderItemSummary={(item) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-main)' }}>
              {item.cruiseBrand} • {item.shipName || '-'}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              PIC: {item.picName || '-'} ({item.paxCount} pax) • Route: {item.route || '-'}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--primary)', fontWeight: '600' }}>
              Sail: {item.sailingStart || '?'} s/d {item.sailingEnd || '?'}
              {item.reservationCode ? ` • Ref: ${item.reservationCode}` : ''}
              {item.finalPaymentDate ? ` • Final Pay: ${item.finalPaymentDate}` : ''}
            </div>
          </div>
        )}
        onApplySingle={(draft) => {
          setEditingCruise(null);
          setIsDuplicateMode(false);
          setParticipantInput('');
          setFormData({ ...buildEmptyForm(''), ...draft });
          setIsModalOpen(true);
          toast.success('Draft konfirmasi cruise dimasukkan ke formulir.');
        }}
        onApplyBatch={async (items) => {
          const count = await bulkImportCruises(items, defaultStaffName);
          if (count > 0) {
            toast.success(`Berhasil mengimpor ${count} booking cruise dengan AI!`);
            setActiveTab('database');
          }
        }}
        batchLabel="Simpan Semua Cruise"
      />
    </>
  );
};

export default Cruise;
