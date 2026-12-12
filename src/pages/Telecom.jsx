import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import FloatingBulkBar from '../components/FloatingBulkBar';
import SkeletonLoader from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import WhatsAppQuickMenu from '../components/WhatsAppQuickMenu';
import ConfirmModal from '../components/ConfirmModal';
import AiParserModal from '../components/shared/AiParserModal';
import ArchiveToggleButton from '../components/shared/ArchiveToggleButton';
import TelecomAnalyticsTab from '../components/telecom/TelecomAnalyticsTab';
import TelecomOrderModal from '../components/telecom/TelecomOrderModal';
import TelecomSettlementModal from '../components/telecom/TelecomSettlementModal';
import TelecomInspectorDrawer from '../components/telecom/TelecomInspectorDrawer';
import { buildTelecomDraftsFromAi } from '../utils/telecomAiParser';
import { useFormDraft } from '../hooks/useFormDraft';
import CsvImportUtility from '../components/CsvImportUtility';
import Pagination from '../components/Pagination';
import ExportMenu from '../components/ExportMenu';
import BiPageHeader from '../components/bi/BiPageHeader';
import { useTelecoms } from '../context/TelecomContext';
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
  TELECOM_EXPORT_COLUMNS as exportColumns,
  parseLocalDay,
  toDateInputStr,
  addDaysToDateStr,
  formatDisplayDate,
  getDayDiffFromToday,
  getRoamingDaysCount,
  formatIdr,
  normalizeWhatsAppDigits,
  checkRequiresPhysicalReturn,
  getLifecycleMeta,
  getDepositMeta
} from '../utils/telecomHelpers';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Phone,
  BarChart2,
  FileText,
  CheckCircle2,
  DollarSign,
  ArrowUpDown,
  Eye,
  Wifi,
  Smartphone,
  Search,
  UploadCloud,
  Copy,
  RotateCcw,
  Sparkles
} from 'lucide-react';

const Telecom = () => {
  const {
    telecoms,
    loading: telecomsLoading,
    addTelecom,
    updateTelecom,
    deleteTelecom,
    bulkUpdateTelecomWorkflow,
    bulkDeleteTelecoms,
    bulkImportTelecoms,
    includeArchive,
    setIncludeArchive
  } = useTelecoms();
  const { users } = useUsers();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();
  const location = useLocation();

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

  const telTabOverride =
    location.state?.openTab === 'database' || location.state?.openId ? 'database' : undefined;
  const [activeTab, setActiveTab] = useUrlParamState('tab', 'dashboard', telTabOverride);
  const [showImport, setShowImport] = useState(false);
  const [showAiParserModal, setShowAiParserModal] = useState(false);
  const [selectedYear, setSelectedYear] = useUrlParamState('year', 'All');

  // Table scope & bulk selection
  const [tableScope, setTableScope] = useUrlParamState('scope', 'all'); // 'all' | 'upcoming' | 'active' | 'return_due' | 'deposit_held' | 'completed' | 'mine'
  const [selectedIds, setSelectedIds] = useState([]);

  // Booking / Edit Modal & Drawer States
  const [isModalOpen, setIsModalOpen] = useState(() => Boolean(location.state?.openNew));
  const [editingTel, setEditingTel] = useState(null);
  const [isDuplicateMode, setIsDuplicateMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [previewTelId, setPreviewTelId] = useState(() => location.state?.openId || null);

  // React to deep-link / Quick Create navigation even when already mounted on /telecom
  const navTs = location.state?._ts || null;
  const [lastNavTs, setLastNavTs] = useState(navTs);
  if (navTs && navTs !== lastNavTs) {
    setLastNavTs(navTs);
    if (location.state?.openNew) {
      setEditingTel(null);
      setIsDuplicateMode(false);
      setIsModalOpen(true);
    } else if (location.state?.openId) {
      setActiveTab('database');
      setPreviewTelId(location.state.openId);
    }
  }

  // Region dropdown state
  const [countrySearch, setCountrySearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const buildEmptyForm = (prefillStart = '') => {
    const startStr = prefillStart || toDateInputStr(new Date());
    return {
      nama: '',
      noTelephone: '',
      typeProduct: 'eSIM',
      region: '',
      tanggalMulai: startStr,
      tanggalSelesai: addDaysToDateStr(startStr, 6),
      estimasiPengambilan: '',
      tanggalPengambilan: '',
      tanggalPengembalian: '',
      depositStatus: 'None',
      jumlahDeposit: '',
      bank: '',
      noRekening: '',
      namaRekening: '',
      staff: defaultStaffName
    };
  };

  const [formData, setFormData] = useState(() =>
    buildEmptyForm(location.state?.prefillDate || '')
  );

  const isNewTelMode = isModalOpen && !editingTel && !isDuplicateMode;
  const { hasSavedDraft, draftSavedAt, restoreDraft, clearDraft } = useFormDraft(
    'new_telecom',
    formData,
    setFormData,
    isNewTelMode
  );

  const isTelFormDirty = useMemo(() => {
    if (!isModalOpen) return false;
    if (editingTel) {
      return (
        formData.nama !== (editingTel.nama || '') ||
        formData.noTelephone !== (editingTel.noTelephone || '') ||
        formData.region !== (editingTel.region || '')
      );
    }
    return Boolean(
      formData.nama?.trim() ||
      formData.noTelephone?.trim() ||
      formData.region?.trim()
    );
  }, [isModalOpen, editingTel, formData]);

  // Quick Handover / Return & Deposit Settlement Modal
  const [quickSettlementTel, setQuickSettlementTel] = useState(null);
  const [settlementMode, setSettlementMode] = useState('return'); // 'pickup' | 'return'
  const [settlementData, setSettlementData] = useState({
    actionDate: toDateInputStr(new Date()),
    depositStatus: 'Refunded'
  });

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Enrich records with accurate local-date Roaming & Device Lifecycle
  const enrichedTelecoms = useMemo(() => {
    return telecoms.map((t) => {
      const normalizedProduct = (t.typeProduct || '').trim() || 'Travel SIM / WiFi';
      const depositAmt = Number(t.jumlahDeposit) || 0;
      const requiresReturn = checkRequiresPhysicalReturn(
        normalizedProduct,
        depositAmt,
        t.depositStatus
      );

      const diffStart = getDayDiffFromToday(t.tanggalMulai);
      const diffEnd = getDayDiffFromToday(t.tanggalSelesai);
      const pickupTargetStr = t.estimasiPengambilan || t.tanggalMulai;
      const diffPickup = getDayDiffFromToday(pickupTargetStr);
      const roamingDays = getRoamingDaysCount(t.tanggalMulai, t.tanggalSelesai);

      let lifecycleStatus;
      if (t.tanggalPengembalian) {
        lifecycleStatus = 'Completed';
      } else if (!requiresReturn && diffEnd !== null && diffEnd < 0) {
        lifecycleStatus = 'Completed';
      } else if (requiresReturn && diffEnd !== null && diffEnd < 0) {
        lifecycleStatus = 'Overdue Return';
      } else if (requiresReturn && diffEnd === 0) {
        lifecycleStatus = 'Return Due';
      } else if (diffStart !== null && diffStart > 0) {
        lifecycleStatus = t.tanggalPengambilan ? 'Handed Over' : 'Upcoming';
      } else {
        lifecycleStatus = 'Active Roaming';
      }

      const isCompleted = lifecycleStatus === 'Completed';
      const isActiveOrHanded =
        lifecycleStatus === 'Active Roaming' ||
        lifecycleStatus === 'Handed Over' ||
        lifecycleStatus === 'Return Due';
      const isReturnDueOrOverdue =
        lifecycleStatus === 'Overdue Return' || lifecycleStatus === 'Return Due';
      const isUpcomingPickup =
        !isCompleted &&
        !t.tanggalPengambilan &&
        diffPickup !== null &&
        diffPickup >= -1 &&
        diffPickup <= 14;
      const isUpcomingPickup7d =
        !isCompleted &&
        !t.tanggalPengambilan &&
        diffPickup !== null &&
        diffPickup >= -1 &&
        diffPickup <= 7;
      const isDepositHeld = t.depositStatus === 'Sudah';
      const needsDepositRefund =
        isDepositHeld &&
        (Boolean(t.tanggalPengembalian) || (diffEnd !== null && diffEnd <= 0));

      const startYear =
        t.tanggalMulai && /^\d{4}/.test(t.tanggalMulai)
          ? t.tanggalMulai.substring(0, 4)
          : '';

      return {
        ...t,
        typeProduct: normalizedProduct,
        jumlahDeposit: depositAmt,
        requiresReturn,
        diffStart,
        diffEnd,
        diffPickup,
        roamingDays,
        lifecycleStatus,
        isCompleted,
        isActiveOrHanded,
        isReturnDueOrOverdue,
        isUpcomingPickup,
        isUpcomingPickup7d,
        isDepositHeld,
        needsDepositRefund,
        startYear
      };
    });
  }, [telecoms]);

  const previewTelecom = useMemo(
    () => enrichedTelecoms.find((t) => t.id === previewTelId) || null,
    [enrichedTelecoms, previewTelId]
  );

  const availableYears = useMemo(() => {
    const set = new Set();
    enrichedTelecoms.forEach((t) => {
      if (t.startYear) set.add(t.startYear);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [enrichedTelecoms]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  }, [countrySearch]);

  const handleOpenModal = (tel = null) => {
    setIsDuplicateMode(false);
    setShowDropdown(false);
    if (tel) {
      setEditingTel(tel);
      setFormData({
        nama: tel.nama || '',
        noTelephone: tel.noTelephone || '',
        typeProduct: tel.typeProduct || 'eSIM',
        region: tel.region || '',
        tanggalMulai: tel.tanggalMulai || '',
        tanggalSelesai: tel.tanggalSelesai || '',
        estimasiPengambilan: tel.estimasiPengambilan || '',
        tanggalPengambilan: tel.tanggalPengambilan || '',
        tanggalPengembalian: tel.tanggalPengembalian || '',
        depositStatus:
          tel.depositStatus || (Number(tel.jumlahDeposit) > 0 ? 'Belum' : 'None'),
        jumlahDeposit: tel.jumlahDeposit ? String(tel.jumlahDeposit) : '',
        bank: tel.bank || '',
        noRekening: tel.noRekening || '',
        namaRekening: tel.namaRekening || '',
        staff: tel.staff || defaultStaffName
      });
      setCountrySearch(tel.region || '');
    } else {
      setEditingTel(null);
      const fresh = buildEmptyForm('');
      setFormData(fresh);
      setCountrySearch('');
    }
    setIsModalOpen(true);
  };

  const handleDuplicateTelecom = (tel) => {
    if (!tel) return;
    setEditingTel(null);
    setIsDuplicateMode(true);
    setShowDropdown(false);
    setFormData({
      nama: '',
      noTelephone: tel.noTelephone || '',
      typeProduct: tel.typeProduct || 'eSIM',
      region: tel.region || '',
      tanggalMulai: tel.tanggalMulai || toDateInputStr(new Date()),
      tanggalSelesai: tel.tanggalSelesai || '',
      estimasiPengambilan: tel.estimasiPengambilan || '',
      tanggalPengambilan: '',
      tanggalPengembalian: '',
      depositStatus:
        tel.depositStatus === 'Refunded'
          ? Number(tel.jumlahDeposit) > 0
            ? 'Belum'
            : 'None'
          : tel.depositStatus || 'None',
      jumlahDeposit: tel.jumlahDeposit ? String(tel.jumlahDeposit) : '',
      bank: tel.bank || '',
      noRekening: tel.noRekening || '',
      namaRekening: tel.namaRekening || '',
      staff: defaultStaffName || tel.staff || ''
    });
    setCountrySearch(tel.region || '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setShowConfirmClose(false);
    setEditingTel(null);
    setIsDuplicateMode(false);
    setShowDropdown(false);
  };

  const handleRequestCloseModal = () => {
    if (isTelFormDirty && !isSubmitting) {
      setShowConfirmClose(true);
    } else {
      handleCloseModal();
    }
  };

  const handleSelectProductChip = (prod) => {
    setFormData((prev) => {
      const isWifi = prod.toLowerCase().includes('wifi');
      const next = { ...prev, typeProduct: prod };
      if (!editingTel) {
        if (isWifi && (!prev.jumlahDeposit || Number(prev.jumlahDeposit) === 0)) {
          next.jumlahDeposit = '500000';
          next.depositStatus = prev.depositStatus === 'None' ? 'Sudah' : prev.depositStatus;
        } else if (!isWifi && prev.jumlahDeposit === '500000' && prev.depositStatus !== 'Refunded') {
          next.jumlahDeposit = '';
          next.depositStatus = 'None';
        }
      }
      return next;
    });
  };

  const handleCountrySelect = (country) => {
    setCountrySearch(country);
    setFormData((prev) => ({ ...prev, region: country }));
    setShowDropdown(false);
  };

  const handleApplyDuration = (days) => {
    const startBase = formData.tanggalMulai || toDateInputStr(new Date());
    setFormData((prev) => ({
      ...prev,
      tanggalMulai: startBase,
      tanggalSelesai: addDaysToDateStr(startBase, Math.max(0, days - 1))
    }));
  };

  const handleApplyPickupOffset = (offsetDays) => {
    if (!formData.tanggalMulai) return;
    setFormData((prev) => ({
      ...prev,
      estimasiPengambilan: addDaysToDateStr(prev.tanggalMulai, offsetDays)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      toast.warning('Please enter the Traveler Name.');
      return;
    }
    if (!formData.region.trim()) {
      toast.warning('Please select or enter a Coverage Region / Country.');
      return;
    }
    if (!formData.tanggalMulai) {
      toast.warning('Please select a Roaming Start Date.');
      return;
    }
    if (
      formData.tanggalMulai &&
      formData.tanggalSelesai &&
      formData.tanggalSelesai < formData.tanggalMulai
    ) {
      toast.error('Roaming End Date cannot be earlier than Start Date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const depAmount = Number(formData.jumlahDeposit) || 0;
      const cleanDepStatus =
        depAmount === 0 && formData.depositStatus === 'Belum'
          ? 'None'
          : formData.depositStatus || (depAmount > 0 ? 'Belum' : 'None');

      const payload = {
        ...formData,
        nama: formData.nama.trim(),
        noTelephone: formData.noTelephone.trim(),
        typeProduct: (formData.typeProduct || 'eSIM').trim(),
        region: formData.region.trim(),
        jumlahDeposit: depAmount,
        depositStatus: cleanDepStatus,
        staff: formData.staff || defaultStaffName
      };

      if (editingTel) {
        await updateTelecom(editingTel.id, payload);
        toast.success(`Updated ${payload.typeProduct} order for ${payload.nama}.`);
      } else {
        await addTelecom(payload);
        clearDraft();
        toast.success(`Added ${payload.typeProduct} order for ${payload.nama}.`);
      }
      handleCloseModal();
    } catch (err) {
      toast.error(err?.message || 'Failed to save Travel SIM / WiFi record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (tel) => {
    setConfirmAction({
      title: 'Delete SIM / WiFi Order?',
      message: `Delete ${tel.typeProduct || 'Travel SIM / WiFi'} order for "${tel.nama}"? This cannot be undone.`,
      confirmText: 'Delete Order',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await deleteTelecom(tel.id);
          if (previewTelId === tel.id) setPreviewTelId(null);
          setSelectedIds((prev) => prev.filter((item) => item !== tel.id));
          toast.success(`Deleted record for "${tel.nama}".`);
        } catch (err) {
          toast.error(err?.message || 'Failed to delete record.');
        }
      }
    });
  };

  const handleOpenQuickSettlement = (tel, mode = 'return') => {
    setQuickSettlementTel(tel);
    setSettlementMode(mode);
    setSettlementData({
      actionDate:
        mode === 'pickup'
          ? tel.tanggalPengambilan || toDateInputStr(new Date())
          : tel.tanggalPengembalian || toDateInputStr(new Date()),
      depositStatus:
        tel.depositStatus === 'Sudah'
          ? mode === 'return'
            ? 'Refunded'
            : 'Sudah'
          : tel.depositStatus || 'None'
    });
  };

  const handleQuickSettlementSubmit = async (e) => {
    e.preventDefault();
    if (!quickSettlementTel) return;
    try {
      if (settlementMode === 'pickup') {
        await updateTelecom(quickSettlementTel.id, {
          tanggalPengambilan: settlementData.actionDate,
          depositStatus: settlementData.depositStatus
        });
        toast.success(`Recorded handover / dispatch for ${quickSettlementTel.nama}.`);
      } else {
        await updateTelecom(quickSettlementTel.id, {
          tanggalPengambilan:
            quickSettlementTel.tanggalPengambilan ||
            quickSettlementTel.tanggalMulai ||
            settlementData.actionDate,
          tanggalPengembalian: settlementData.actionDate,
          depositStatus: settlementData.depositStatus
        });
        toast.success(`Confirmed completion & deposit status for ${quickSettlementTel.nama}.`);
      }
      setQuickSettlementTel(null);
    } catch (err) {
      toast.error(err?.message || 'Failed to update status.');
    }
  };

  const handleQuickRefundOnly = async (tel) => {
    try {
      await updateTelecom(tel.id, {
        depositStatus: 'Refunded'
      });
      toast.success(`Marked deposit as Refunded for ${tel.nama}.`);
    } catch (err) {
      toast.error(err?.message || 'Failed to update deposit refund status.');
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateTelecomWorkflow(selectedIds, action);
      const labelMap = {
        pickup: 'Handed Over / Dispatched',
        return: 'Returned / Completed',
        deposit_refunded: 'Deposit Refunded',
        deposit_held: 'Deposit Held'
      };
      toast.success(
        `Updated ${selectedIds.length} order(s) to ${labelMap[action] || 'updated status'}.`
      );
      setSelectedIds([]);
    } catch (err) {
      toast.error(err?.message || 'Bulk update failed.');
    }
  };

  const handleBulkDelete = () => {
    if (!canDelete || selectedIds.length === 0) return;
    setConfirmAction({
      title: `Delete ${selectedIds.length} Order(s)?`,
      message: `Permanently delete ${selectedIds.length} selected Travel SIM / WiFi record(s)? This cannot be undone.`,
      confirmText: 'Delete All Selected',
      onConfirm: async () => {
        const idsToDelete = [...selectedIds];
        setConfirmAction(null);
        try {
          await bulkDeleteTelecoms(idsToDelete);
          if (previewTelId && idsToDelete.includes(previewTelId)) {
            setPreviewTelId(null);
          }
          toast.success(`Deleted ${idsToDelete.length} record(s).`);
          setSelectedIds([]);
        } catch (err) {
          toast.error(err?.message || 'Bulk delete failed.');
        }
      }
    });
  };

  const handleCsvImport = async (rows) => {
    try {
      const count = await bulkImportTelecoms(rows, defaultStaffName);
      toast.success(`Imported ${count} Travel SIM / WiFi record(s) successfully!`);
      setShowImport(false);
      setActiveTab('database');
    } catch (err) {
      toast.error(err?.message || 'Failed to import spreadsheet.');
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

  const handleCopyBankSummary = (tel) => {
    const parts = [
      tel.bank ? `Bank: ${tel.bank}` : null,
      tel.noRekening ? `Account: ${tel.noRekening}` : null,
      tel.namaRekening ? `Holder: ${tel.namaRekening}` : null,
      tel.jumlahDeposit ? `Refund Amount: ${formatIdr(tel.jumlahDeposit)}` : null
    ].filter(Boolean);
    if (parts.length === 0) return;
    handleCopyText(parts.join(' | '), `Copied refund bank details for ${tel.nama}`);
  };

  const handleSendPickupWhatsApp = (tel) => {
    const traveler = tel.nama || 'Valued Traveler';
    const prod = tel.typeProduct || 'Travel SIM / Pocket WiFi';
    const isEsim = prod.toLowerCase().includes('esim');
    const period = [
      formatDisplayDate(tel.tanggalMulai, true),
      tel.tanggalSelesai ? `to ${formatDisplayDate(tel.tanggalSelesai, true)}` : null
    ]
      .filter(Boolean)
      .join(' ');
    const pickupNote = tel.tanggalPengambilan
      ? `\n- Handover / Sent Date: ${formatDisplayDate(tel.tanggalPengambilan, true)}`
      : tel.estimasiPengambilan
      ? `\n- Scheduled Handover: ${formatDisplayDate(tel.estimasiPengambilan, true)}`
      : '';
    const depositLine =
      Number(tel.jumlahDeposit) > 0
        ? `\n- Security Deposit: ${formatIdr(tel.jumlahDeposit)} (${
            tel.depositStatus === 'Sudah'
              ? 'Received'
              : tel.depositStatus === 'Refunded'
              ? 'Refunded'
              : 'Pending'
          })`
        : '';
    const tip = isEsim
      ? 'Tip: Install your eSIM QR code while connected to Wi-Fi before departure, and turn on Data Roaming upon landing.'
      : 'Please check your SIM / Pocket WiFi kit upon receipt and turn on Data Roaming once you arrive at your destination.';

    const message = `Hello ${traveler},\n\nHere are your *${prod}* roaming details for *${tel.region || 'your trip'}*:\n- Coverage: ${tel.region || '-'}\n- Roaming Period: ${period}${pickupNote}${depositLine}\n\n${tip}\n\nSafe travels,\nTravelOps Team`;

    const digits = normalizeWhatsAppDigits(tel.noTelephone);
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleSendReturnRefundWhatsApp = (tel) => {
    const traveler = tel.nama || 'Valued Traveler';
    const prod = tel.typeProduct || 'Pocket WiFi / Travel SIM';
    let message;

    if (tel.depositStatus === 'Refunded') {
      const bankNote = tel.bank
        ? ` to your *${tel.bank}* account (${tel.noRekening || '-'} a/n ${tel.namaRekening || traveler})`
        : '';
      message = `Hello ${traveler},\n\nThank you for returning the *${prod}* (${tel.region || '-'})! Your security deposit of *${formatIdr(tel.jumlahDeposit)}* has been refunded${bankNote}.\n\nWe look forward to assisting your next journey!\nTravelOps Team`;
    } else if (tel.tanggalPengembalian && tel.depositStatus === 'Sudah') {
      const bankNote = tel.bank
        ? ` to ${tel.bank} ${tel.noRekening || ''} (${tel.namaRekening || traveler})`
        : '';
      message = `Hello ${traveler},\n\nWe have received your returned *${prod}* on ${formatDisplayDate(tel.tanggalPengembalian, true)}. Your security deposit refund of *${formatIdr(tel.jumlahDeposit)}*${bankNote} is currently being processed by our finance team.\n\nThank you,\nTravelOps Team`;
    } else {
      const endFormatted = tel.tanggalSelesai
        ? formatDisplayDate(tel.tanggalSelesai, true)
        : 'your trip end date';
      const refundNote =
        Number(tel.jumlahDeposit) > 0
          ? ` Once received and checked, we will process your *${formatIdr(tel.jumlahDeposit)}* security deposit refund right away.`
          : '';
      message = `Hello ${traveler},\n\nWelcome back from *${tel.region || 'your trip'}*! This is a friendly reminder regarding the return of your *${prod}* kit (roaming period ended ${endFormatted}).${refundNote}\n\nPlease let us know your preferred courier or drop-off schedule.\n\nBest regards,\nTravelOps Team`;
    }

    const digits = normalizeWhatsAppDigits(tel.noTelephone);
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // Scope counts for All Orders pills
  const scopeCounts = useMemo(() => {
    let upcoming = 0;
    let active = 0;
    let returnDue = 0;
    let depositHeld = 0;
    let completed = 0;
    let mine = 0;

    enrichedTelecoms.forEach((t) => {
      if (t.lifecycleStatus === 'Upcoming' || t.isUpcomingPickup7d) upcoming += 1;
      if (t.lifecycleStatus === 'Active Roaming' || t.lifecycleStatus === 'Handed Over') {
        active += 1;
      }
      if (t.isReturnDueOrOverdue) returnDue += 1;
      if (t.isDepositHeld) depositHeld += 1;
      if (t.isCompleted) completed += 1;
      if (currentUserName && t.staff === currentUserName) mine += 1;
    });

    return {
      all: enrichedTelecoms.length,
      upcoming,
      active,
      return_due: returnDue,
      deposit_held: depositHeld,
      completed,
      mine
    };
  }, [enrichedTelecoms, currentUserName]);

  const scopedTelecoms = useMemo(() => {
    return enrichedTelecoms.filter((t) => {
      if (tableScope === 'upcoming') {
        return t.lifecycleStatus === 'Upcoming' || t.isUpcomingPickup7d;
      }
      if (tableScope === 'active') {
        return (
          t.lifecycleStatus === 'Active Roaming' || t.lifecycleStatus === 'Handed Over'
        );
      }
      if (tableScope === 'return_due') return t.isReturnDueOrOverdue;
      if (tableScope === 'deposit_held') return t.isDepositHeld;
      if (tableScope === 'completed') return t.isCompleted;
      if (tableScope === 'mine') return Boolean(currentUserName) && t.staff === currentUserName;
      return true;
    });
  }, [enrichedTelecoms, tableScope, currentUserName]);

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
  } = useDataTable(scopedTelecoms, { key: 'tanggalMulai', direction: 'desc' }, tablePageSize);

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

  const visibleTelecoms = isVirtualized
    ? virtualItems.map((vi) => paginatedData[vi.index]).filter(Boolean)
    : paginatedData;

  const exportableTableData = useMemo(() => {
    let list = [...scopedTelecoms];
    if (globalSearch) {
      const q = globalSearch.toLowerCase();
      list = list.filter((item) =>
        [
          item.nama,
          item.noTelephone,
          item.typeProduct,
          item.region,
          item.tanggalMulai,
          item.tanggalSelesai,
          item.bank,
          item.noRekening,
          item.namaRekening,
          item.staff,
          item.lifecycleStatus,
          item.depositStatus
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
  }, [scopedTelecoms, globalSearch, filters]);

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

  const drillIntoOrders = ({ scope = 'all', search = '' }) => {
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
        ? enrichedTelecoms
        : enrichedTelecoms.filter((t) => t.startYear === selectedYear);

    const activeList = yearFiltered.filter(
      (t) =>
        t.lifecycleStatus === 'Active Roaming' || t.lifecycleStatus === 'Handed Over'
    );
    const upcoming7dList = yearFiltered.filter(
      (t) => t.lifecycleStatus === 'Upcoming' || t.isUpcomingPickup7d
    );
    const returnDueList = yearFiltered.filter((t) => t.isReturnDueOrOverdue);
    const overdueCount = yearFiltered.filter(
      (t) => t.lifecycleStatus === 'Overdue Return'
    ).length;
    const heldDepositsList = yearFiltered.filter((t) => t.isDepositHeld);
    const totalHeldDepositIdr = heldDepositsList.reduce(
      (sum, t) => sum + (Number(t.jumlahDeposit) || 0),
      0
    );
    const readyToRefundCount = heldDepositsList.filter(
      (t) => t.needsDepositRefund
    ).length;
    const completedList = yearFiltered.filter((t) => t.isCompleted);

    const durations = yearFiltered
      .map((t) => t.roamingDays)
      .filter((d) => d !== null && d > 0);
    const avgDurationDays =
      durations.length > 0
        ? Math.round(durations.reduce((sum, v) => sum + v, 0) / durations.length)
        : null;

    // Watchlist 1: Upcoming Handovers & Pickups (next 14 days)
    const pickupWatchlist = yearFiltered
      .filter(
        (t) =>
          !t.isCompleted &&
          !t.tanggalPengambilan &&
          ((t.diffPickup !== null && t.diffPickup >= -2 && t.diffPickup <= 14) ||
            t.lifecycleStatus === 'Upcoming')
      )
      .sort((a, b) => (a.diffPickup ?? 999) - (b.diffPickup ?? 999))
      .slice(0, 6);

    // Watchlist 2: Device Returns & Unrefunded Deposits
    const returnRefundWatchlist = yearFiltered
      .filter(
        (t) =>
          t.isReturnDueOrOverdue ||
          t.needsDepositRefund ||
          (t.requiresReturn &&
            !t.tanggalPengembalian &&
            t.diffEnd !== null &&
            t.diffEnd <= 3)
      )
      .sort((a, b) => (a.diffEnd ?? 999) - (b.diffEnd ?? 999))
      .slice(0, 6);

    // Chart 1: Monthly Orders vs Completed
    const monthlyBuckets = MONTH_LABELS.map((m) => ({
      name: m,
      Orders: 0,
      Completed: 0
    }));
    yearFiltered.forEach((t) => {
      const sDate = parseLocalDay(t.tanggalMulai);
      if (sDate) {
        monthlyBuckets[sDate.getMonth()].Orders += 1;
        if (t.isCompleted) {
          monthlyBuckets[sDate.getMonth()].Completed += 1;
        }
      }
    });

    // Chart 2: Product Mix
    const prodMap = {};
    yearFiltered.forEach((t) => {
      const p = t.typeProduct || 'Travel SIM / WiFi';
      prodMap[p] = (prodMap[p] || 0) + 1;
    });
    const productMixData = Object.keys(prodMap)
      .map((name, idx) => ({
        name,
        value: prodMap[name],
        color: CHART_COLORS[idx % CHART_COLORS.length]
      }))
      .sort((a, b) => b.value - a.value);

    // Chart 3: Top Coverage Regions
    const regMap = {};
    yearFiltered.forEach((t) => {
      const r = (t.region || '').trim() || 'Unspecified';
      regMap[r] = (regMap[r] || 0) + 1;
    });
    const topRegionsData = Object.keys(regMap)
      .map((name) => ({ name, count: regMap[name] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);

    // Chart 4: Workload by Consultant
    const staffMap = {};
    yearFiltered.forEach((t) => {
      const s = (t.staff || '').trim() || 'Unassigned';
      const shortName = s.split(' ')[0];
      if (!staffMap[s]) {
        staffMap[s] = { name: shortName, fullName: s, Active: 0, Completed: 0 };
      }
      if (t.isCompleted) staffMap[s].Completed += 1;
      else staffMap[s].Active += 1;
    });
    const staffChartData = Object.values(staffMap).sort(
      (a, b) => b.Active + b.Completed - (a.Active + a.Completed)
    );

    return {
      totalCount: yearFiltered.length,
      activeCount: activeList.length,
      upcoming7dCount: upcoming7dList.length,
      returnDueCount: returnDueList.length,
      overdueCount,
      heldDepositCount: heldDepositsList.length,
      totalHeldDepositIdr,
      readyToRefundCount,
      completedCount: completedList.length,
      avgDurationDays,
      pickupWatchlist,
      returnRefundWatchlist,
      monthlyBuckets,
      productMixData,
      topRegionsData,
      staffChartData
    };
  }, [enrichedTelecoms, selectedYear]);

  const pageIds = useMemo(() => paginatedData.map((d) => d.id), [paginatedData]);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllOnPage = () => {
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

  const formInputStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    color: 'var(--text-main)',
    borderRadius: '0.6rem',
    width: '100%',
    padding: '0.68rem 0.9rem',
    fontSize: '0.875rem',
    outline: 'none'
  };

  const formIconInputStyle = {
    ...formInputStyle,
    paddingLeft: '2.35rem'
  };

  const formIconStyle = {
    position: 'absolute',
    left: '0.78rem',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--primary)',
    pointerEvents: 'none'
  };

  const chipButtonStyle = (isActive) => ({
    padding: '0.28rem 0.65rem',
    borderRadius: '999px',
    fontSize: '0.74rem',
    fontWeight: 600,
    cursor: 'pointer',
    border: isActive ? '1px solid var(--primary)' : '1px solid var(--border)',
    background: isActive
      ? isLight
        ? 'rgba(0, 168, 255, 0.14)'
        : 'rgba(56, 189, 248, 0.18)'
      : 'var(--bg-surface)',
    color: isActive ? 'var(--primary)' : 'var(--text-muted)',
    transition: 'all 0.15s ease'
  });

  const liveFormDays = getRoamingDaysCount(
    formData.tanggalMulai,
    formData.tanggalSelesai
  );

  return (
    <>
      <div className="page-container fade-in">
            {/* Page Header */}
            <BiPageHeader
              eyebrow="ROAMING, eSIM & POCKET WIFI DESK"
              title="Travel SIM & eSIM"
              subtitle="Manage eSIM dispatches, physical SIM handovers, Pocket WiFi device returns, and security deposit refunds."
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
                    <Sparkles size={15} /> AI Auto-Fill (Order / Chat WA)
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
                  <ExportMenu
                    data={exportableTableData}
                    columns={exportColumns}
                    filename="TravelOps_SIM_WiFi"
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleOpenModal()}
                    style={{ fontSize: '0.82rem', padding: '0.5rem 0.95rem' }}
                  >
                    <Plus size={15} /> New SIM / WiFi Order
                  </button>
                </>
              }
            />

            {/* Collapsible Spreadsheet Import Panel */}
            {showImport && (
              <div
                className="card fade-in"
                style={{
                  marginBottom: '1.5rem',
                  border: '1px solid var(--primary)',
                  background: isLight
                    ? 'linear-gradient(180deg, #f5fbff 0%, #ffffff 100%)'
                    : 'rgba(14, 24, 45, 0.85)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem'
                  }}
                >
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '1rem',
                        color: 'var(--text-main)'
                      }}
                    >
                      Batch Import Travel SIM, eSIM &amp; Pocket WiFi Orders
                    </h3>
                    <p
                      style={{
                        margin: '0.2rem 0 0 0',
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)'
                      }}
                    >
                      Upload a `.csv` or `.xlsx` roster. Supports both English and legacy Indonesian column headers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
                <CsvImportUtility
                  onImport={handleCsvImport}
                  templateHeaders={IMPORT_TEMPLATE_HEADERS}
                />
              </div>
            )}

            {/* Main View Tabs + Year Pills */}
            <div
              className="tabs-container"
              style={{
                marginBottom: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                borderBottom: '1px solid var(--border)',
                flexWrap: 'wrap'
              }}
            >
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  <BarChart2 size={16} /> Roaming Overview
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'database' ? 'active' : ''}`}
                  onClick={() => setActiveTab('database')}
                >
                  <FileText size={16} /> All Orders &amp; Devices
                  <span
                    style={{
                      marginLeft: '0.35rem',
                      padding: '0.1rem 0.48rem',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      background:
                        activeTab === 'database'
                          ? 'rgba(0, 168, 255, 0.18)'
                          : 'var(--bg-surface)',
                      color:
                        activeTab === 'database'
                          ? 'var(--primary)'
                          : 'var(--text-muted)'
                    }}
                  >
                    {enrichedTelecoms.length}
                  </span>
                </button>
              </div>

              {activeTab === 'dashboard' && availableYears.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    paddingBottom: '0.45rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-muted)',
                      marginRight: '0.2rem'
                    }}
                  >
                    Start Year:
                  </span>
                  {['All', ...availableYears].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedYear(yr)}
                      style={chipButtonStyle(selectedYear === yr)}
                    >
                      {yr === 'All' ? 'All Years' : yr}
                    </button>
                  ))}
                </div>
              )}

              <ArchiveToggleButton
                compact
                includeArchive={includeArchive}
                onToggle={() => setIncludeArchive((prev) => !prev)}
              />
            </div>

            {activeTab === 'dashboard' ? (
              <TelecomAnalyticsTab
                overviewMetrics={overviewMetrics}
                drillIntoOrders={drillIntoOrders}
                setPreviewTelId={setPreviewTelId}
                canEditRecord={canEditRecord}
                handleOpenQuickSettlement={handleOpenQuickSettlement}
                handleSendPickupWhatsApp={handleSendPickupWhatsApp}
                handleQuickRefundOnly={handleQuickRefundOnly}
                handleSendReturnRefundWhatsApp={handleSendReturnRefundWhatsApp}
              />
            ) : (
              /* ALL ORDERS & DEVICES DATABASE TAB */
              <div className="fade-in">
                {/* Quick Scope Filter Pills */}
                <div
                  style={{
                    display: 'flex',
                    gap: '0.45rem',
                    flexWrap: 'wrap',
                    marginBottom: '1rem'
                  }}
                >
                  {[
                    { id: 'all', label: 'All Orders', count: scopeCounts.all },
                    {
                      id: 'upcoming',
                      label: 'Upcoming Pickup',
                      count: scopeCounts.upcoming
                    },
                    { id: 'active', label: 'Active Roaming', count: scopeCounts.active },
                    {
                      id: 'return_due',
                      label: 'Return Due / Overdue',
                      count: scopeCounts.return_due
                    },
                    {
                      id: 'deposit_held',
                      label: 'Deposit Held',
                      count: scopeCounts.deposit_held
                    },
                    {
                      id: 'completed',
                      label: 'Completed',
                      count: scopeCounts.completed
                    },
                    { id: 'mine', label: 'My Workload', count: scopeCounts.mine }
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
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.42rem 0.8rem',
                          borderRadius: '999px',
                          fontSize: '0.79rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: active
                            ? '1px solid var(--primary)'
                            : '1px solid var(--border)',
                          background: active
                            ? isLight
                              ? 'rgba(0, 168, 255, 0.12)'
                              : 'rgba(56, 189, 248, 0.16)'
                            : 'var(--bg-card)',
                          color: active ? 'var(--primary)' : 'var(--text-main)'
                        }}
                      >
                        <span>{pill.label}</span>
                        <span
                          style={{
                            padding: '0.05rem 0.42rem',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            background: active
                              ? 'rgba(0, 168, 255, 0.2)'
                              : 'var(--bg-surface)',
                            color: active ? 'var(--primary)' : 'var(--text-muted)'
                          }}
                        >
                          {pill.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Unified Instant Search & Bulk Action Toolbar */}
                <div
                  className="card"
                  style={{
                    padding: '0.85rem 1rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      flex: '1 1 320px',
                      maxWidth: '480px'
                    }}
                  >
                    <Search
                      size={16}
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)'
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Search traveler, phone, product, region, bank account, or staff..."
                      value={globalSearch}
                      onChange={(e) => handleGlobalSearch(e.target.value)}
                      style={{
                        ...formInputStyle,
                        paddingLeft: '2.4rem',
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
                          cursor: 'pointer'
                        }}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap'
                    }}
                  >
                    {selectedIds.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '0.6rem',
                          background: isLight
                            ? 'rgba(0, 168, 255, 0.08)'
                            : 'rgba(56, 189, 248, 0.12)',
                          border: '1px solid rgba(0, 168, 255, 0.25)',
                          flexWrap: 'wrap'
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: 'var(--primary)'
                          }}
                        >
                          {selectedIds.length} selected
                        </span>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleBulkAction('pickup')}
                          style={{
                            padding: '0.28rem 0.6rem',
                            fontSize: '0.75rem',
                            background: 'rgba(0, 168, 255, 0.14)',
                            color: 'var(--primary)'
                          }}
                        >
                          <Smartphone size={13} /> Mark Picked Up
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleBulkAction('return')}
                          style={{
                            padding: '0.28rem 0.6rem',
                            fontSize: '0.75rem',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#10b981'
                          }}
                        >
                          <CheckCircle2 size={13} /> Mark Returned
                        </button>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleBulkAction('deposit_refunded')}
                          style={{
                            padding: '0.28rem 0.6rem',
                            fontSize: '0.75rem',
                            background: 'rgba(245, 158, 11, 0.15)',
                            color: '#f59e0b'
                          }}
                        >
                          <DollarSign size={13} /> Refund Deposit
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn"
                            onClick={handleBulkDelete}
                            style={{
                              padding: '0.28rem 0.6rem',
                              fontSize: '0.75rem',
                              background: 'rgba(239, 68, 68, 0.14)',
                              color: '#ef4444'
                            }}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        )}
                      </div>
                    )}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="btn"
                        onClick={handleResetAllFilters}
                        style={{
                          padding: '0.45rem 0.75rem',
                          fontSize: '0.78rem',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-muted)'
                        }}
                      >
                        <RotateCcw size={14} /> Reset Filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Data Table Card */}
                {telecomsLoading && telecoms.length === 0 ? (
                  <SkeletonLoader type="table" />
                ) : (
                <div
                  className="card"
                  style={{
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.25)',
                    overflow: 'hidden'
                  }}
                >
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
                              onChange={toggleSelectAllOnPage}
                              aria-label="Select all orders on page"
                            />
                          </th>
                          <th className="sticky-col-left">
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'nama'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('nama')}
                            >
                              TRAVELER &amp; PHONE <ArrowUpDown size={13} />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'region'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('region')}
                            >
                              PRODUCT &amp; COVERAGE <ArrowUpDown size={13} />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'tanggalMulai'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('tanggalMulai')}
                            >
                              ROAMING PERIOD <ArrowUpDown size={13} />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'lifecycleStatus'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('lifecycleStatus')}
                            >
                              HANDOVER &amp; STATUS <ArrowUpDown size={13} />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'jumlahDeposit'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('jumlahDeposit')}
                            >
                              DEPOSIT &amp; REFUND <ArrowUpDown size={13} />
                            </div>
                          </th>
                          <th>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                cursor: 'pointer',
                                color:
                                  sortConfig?.key === 'staff'
                                    ? 'var(--primary)'
                                    : 'inherit'
                              }}
                              onClick={() => handleSort('staff')}
                            >
                              CONSULTANT <ArrowUpDown size={13} />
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
                        {visibleTelecoms.map((tel) => {
                          const lifeMeta = getLifecycleMeta(
                            tel.lifecycleStatus,
                            isLight
                          );
                          const depMeta = getDepositMeta(
                            tel.depositStatus,
                            tel.jumlahDeposit,
                            isLight
                          );
                          const isSelected = selectedIds.includes(tel.id);

                          return (
                            <tr
                              key={tel.id}
                              onClick={() => setPreviewTelId(tel.id)}
                              style={{
                                cursor: 'pointer',
                                background: isSelected
                                  ? isLight
                                    ? 'rgba(0, 168, 255, 0.06)'
                                    : 'rgba(56, 189, 248, 0.08)'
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
                                  onChange={() => toggleSelectOne(tel.id)}
                                  aria-label={`Select ${tel.nama}`}
                                />
                              </td>
                              <td className="sticky-col-left">
                                <div
                                  style={{
                                    fontWeight: 700,
                                    color: 'var(--text-main)'
                                  }}
                                >
                                  {tel.nama}
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.76rem',
                                    color: 'var(--text-muted)',
                                    marginTop: '0.15rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.3rem'
                                  }}
                                >
                                  <Phone size={11} /> {tel.noTelephone || '-'}
                                </div>
                              </td>
                              <td>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    flexWrap: 'wrap'
                                  }}
                                >
                                  <span
                                    className="badge badge-primary"
                                    style={{ fontSize: '0.68rem' }}
                                  >
                                    {tel.typeProduct}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    color: 'var(--text-main)',
                                    marginTop: '0.25rem'
                                  }}
                                >
                                  {tel.region || '-'}
                                </div>
                              </td>
                              <td>
                                <div
                                  style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    color: 'var(--text-main)'
                                  }}
                                >
                                  {formatDisplayDate(tel.tanggalMulai, true)}
                                  {tel.tanggalSelesai
                                    ? ` → ${formatDisplayDate(tel.tanggalSelesai, false)}`
                                    : ' → Open'}
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.73rem',
                                    color: 'var(--text-muted)',
                                    marginTop: '0.18rem'
                                  }}
                                >
                                  {tel.roamingDays
                                    ? `${tel.roamingDays} day${tel.roamingDays > 1 ? 's' : ''} roaming`
                                    : 'Flexible duration'}
                                </div>
                              </td>
                              <td>
                                <div>
                                  <span
                                    className={`badge ${lifeMeta.badgeClass}`}
                                    style={lifeMeta.customStyle || undefined}
                                  >
                                    {lifeMeta.label}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.72rem',
                                    color: 'var(--text-muted)',
                                    marginTop: '0.25rem'
                                  }}
                                >
                                  {tel.tanggalPengembalian
                                    ? `Returned ${formatDisplayDate(tel.tanggalPengembalian, false)}`
                                    : tel.tanggalPengambilan
                                    ? `Handed ${formatDisplayDate(tel.tanggalPengambilan, false)}`
                                    : tel.estimasiPengambilan
                                    ? `Est. pickup ${formatDisplayDate(tel.estimasiPengambilan, false)}`
                                    : 'No handover date'}
                                </div>
                              </td>
                              <td>
                                <div>
                                  <span
                                    className={`badge ${depMeta.badgeClass}`}
                                    style={depMeta.customStyle || undefined}
                                  >
                                    {depMeta.label}
                                  </span>
                                </div>
                                {tel.jumlahDeposit > 0 && (
                                  <div
                                    style={{
                                      fontSize: '0.78rem',
                                      fontWeight: 700,
                                      color: 'var(--text-main)',
                                      marginTop: '0.22rem'
                                    }}
                                  >
                                    {formatIdr(tel.jumlahDeposit)}
                                    {tel.bank ? ` · ${tel.bank}` : ''}
                                  </div>
                                )}
                              </td>
                              <td>
                                <span
                                  style={{
                                    fontSize: '0.82rem',
                                    fontWeight: 600,
                                    color: 'var(--text-main)'
                                  }}
                                >
                                  {tel.staff || 'Unassigned'}
                                </span>
                              </td>
                              <td className="sticky-col-right" onClick={(e) => e.stopPropagation()}>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.35rem' }}>
                                  <button
                                    type="button"
                                    className="btn"
                                    title="Inspect Order Details"
                                    onClick={() => setPreviewTelId(tel.id)}
                                    style={{
                                      padding: '0.42rem',
                                      background: 'rgba(0, 168, 255, 0.12)',
                                      color: 'var(--primary)'
                                    }}
                                  >
                                    <Eye size={15} />
                                  </button>

                                  {canEditRecord(tel.staff) && !tel.isCompleted && (
                                    <button
                                      type="button"
                                      className="btn"
                                      title={
                                        !tel.tanggalPengambilan &&
                                        tel.lifecycleStatus === 'Upcoming'
                                          ? 'Record Pickup / QR Sent'
                                          : 'Confirm Return / Complete'
                                      }
                                      onClick={() =>
                                        handleOpenQuickSettlement(
                                          tel,
                                          !tel.tanggalPengambilan &&
                                            tel.lifecycleStatus === 'Upcoming'
                                            ? 'pickup'
                                            : 'return'
                                        )
                                      }
                                      style={{
                                        padding: '0.42rem',
                                        background: 'rgba(16, 185, 129, 0.14)',
                                        color: '#10b981'
                                      }}
                                    >
                                      <CheckCircle2 size={15} />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    className="btn"
                                    title="Duplicate for Group / Family Traveler"
                                    onClick={() => handleDuplicateTelecom(tel)}
                                    style={{
                                      padding: '0.42rem',
                                      background: 'rgba(99, 102, 241, 0.12)',
                                      color: '#6366f1'
                                    }}
                                  >
                                    <Copy size={15} />
                                  </button>

                                  {canEditRecord(tel.staff) && (
                                    <button
                                      type="button"
                                      className="btn"
                                      title="Edit Order"
                                      onClick={() => handleOpenModal(tel)}
                                      style={{
                                        padding: '0.42rem',
                                        background: 'var(--bg-surface)',
                                        border: '1px solid var(--border)',
                                        color: 'var(--text-main)'
                                      }}
                                    >
                                      <Edit2 size={15} />
                                    </button>
                                  )}

                                  {canDelete && (
                                    <button
                                      type="button"
                                      className="btn"
                                      title="Delete Order"
                                      onClick={() => handleDelete(tel)}
                                      style={{
                                        padding: '0.42rem',
                                        background: 'rgba(239, 68, 68, 0.12)',
                                        color: '#ef4444'
                                      }}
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

                        {paginatedData.length === 0 && (
                          <tr>
                            <td colSpan="8" style={{ padding: 0 }}>
                              <EmptyState
                                icon={<Wifi size={22} />}
                                title={
                                  enrichedTelecoms.length === 0
                                    ? 'Belum ada order SIM, eSIM, atau Pocket WiFi'
                                    : 'Tidak ada order yang sesuai filter aktif'
                                }
                                description={
                                  enrichedTelecoms.length === 0
                                    ? 'Klik "New SIM / WiFi Order" untuk membuat catatan konektivitas baru.'
                                    : 'Ubah kata kunci pencarian atau reset filter untuk menampilkan semua order.'
                                }
                                actionLabel={hasActiveFilters ? 'Reset Semua Filter' : ''}
                                onAction={hasActiveFilters ? handleResetAllFilters : null}
                                compact
                              />
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Operational Card View (<= 768px) */}
                  <div className="mobile-card-list">
                    {paginatedData.length > 0 ? (
                      paginatedData.map((tel) => {
                        const lifeMeta = getLifecycleMeta(tel.lifecycleStatus, isLight);
                        return (
                          <div
                            key={`mob-tel-${tel.id}`}
                            onClick={() => setPreviewTelId(tel.id)}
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
                                  {tel.nama || '-'}
                                </div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                                  {tel.typeProduct || 'SIM/WiFi'} · {tel.region || '-'}
                                </div>
                              </div>
                              <span className={`badge ${lifeMeta.badgeClass}`} style={{ fontSize: '0.7rem' }}>
                                {lifeMeta.label}
                              </span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              <span>📅 {formatDisplayDate(tel.tanggalMulai, true)} → {formatDisplayDate(tel.tanggalSelesai, true)}</span>
                              <span>👤 {tel.staff || '-'}</span>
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
                              <span style={{ fontSize: '0.74rem', color: 'var(--text-subtle)' }}>
                                {tel.noTelephone || 'No HP -'}
                              </span>
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <WhatsAppQuickMenu
                                  moduleType="telecom"
                                  record={{
                                    ...tel,
                                    namaTamu: tel.nama,
                                    jenisProduk: tel.typeProduct,
                                    negara: tel.region
                                  }}
                                  phone={tel.noTelephone}
                                  compact
                                  label="WA"
                                />
                                <button
                                  type="button"
                                  onClick={() => setPreviewTelId(tel.id)}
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
                        Tidak ada order SIM / WiFi pada filter ini.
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
                    itemLabel="order"
                    onClear={() => setSelectedIds([])}
                  >
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleBulkAction('pickup')}
                      style={{
                        padding: '0.35rem 0.72rem',
                        fontSize: '0.78rem',
                        background: 'rgba(56, 189, 248, 0.16)',
                        color: 'var(--primary)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                        fontWeight: 700
                      }}
                    >
                      Handed Over
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleBulkAction('return')}
                      style={{
                        padding: '0.35rem 0.72rem',
                        fontSize: '0.78rem',
                        background: 'rgba(16, 185, 129, 0.16)',
                        color: '#10b981',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        fontWeight: 700
                      }}
                    >
                      Returned / Done
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleBulkAction('deposit_refunded')}
                      style={{
                        padding: '0.35rem 0.72rem',
                        fontSize: '0.78rem',
                        background: 'rgba(245, 158, 11, 0.16)',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.35)',
                        fontWeight: 700
                      }}
                    >
                      Refund Deposit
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

      <TelecomOrderModal
        isOpen={isModalOpen}
        onRequestClose={handleRequestCloseModal}
        onCancel={handleCloseModal}
        onSubmit={handleSubmit}
        editingTel={editingTel}
        isDuplicateMode={isDuplicateMode}
        isLight={isLight}
        isSubmitting={isSubmitting}
        formData={formData}
        setFormData={setFormData}
        isNewTelMode={isNewTelMode}
        hasSavedDraft={hasSavedDraft}
        draftSavedAt={draftSavedAt}
        restoreDraft={restoreDraft}
        clearDraft={clearDraft}
        liveFormDays={liveFormDays}
        handleSelectProductChip={handleSelectProductChip}
        dropdownRef={dropdownRef}
        countrySearch={countrySearch}
        setCountrySearch={setCountrySearch}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
        filteredCountries={filteredCountries}
        handleCountrySelect={handleCountrySelect}
        handleApplyDuration={handleApplyDuration}
        handleApplyPickupOffset={handleApplyPickupOffset}
        activeStaff={activeStaff}
        formInputStyle={formInputStyle}
        formIconInputStyle={formIconInputStyle}
        formIconStyle={formIconStyle}
        chipButtonStyle={chipButtonStyle}
      />

      <TelecomSettlementModal
        tel={quickSettlementTel}
        mode={settlementMode}
        settlementData={settlementData}
        setSettlementData={setSettlementData}
        onClose={() => setQuickSettlementTel(null)}
        onSubmit={handleQuickSettlementSubmit}
        onCopyBankSummary={handleCopyBankSummary}
        isLight={isLight}
        formInputStyle={formInputStyle}
      />

      <TelecomInspectorDrawer
        tel={previewTelecom}
        onClose={() => setPreviewTelId(null)}
        onDuplicate={(target) => {
          setPreviewTelId(null);
          handleDuplicateTelecom(target);
        }}
        onEdit={(target) => {
          setPreviewTelId(null);
          handleOpenModal(target);
        }}
        canEditRecord={canEditRecord}
        isLight={isLight}
        handleOpenQuickSettlement={handleOpenQuickSettlement}
        handleQuickRefundOnly={handleQuickRefundOnly}
        handleSendPickupWhatsApp={handleSendPickupWhatsApp}
        handleSendReturnRefundWhatsApp={handleSendReturnRefundWhatsApp}
        handleCopyText={handleCopyText}
        handleCopyBankSummary={handleCopyBankSummary}
      />

      <ConfirmModal
        isOpen={showConfirmClose}
        title="Buang perubahan yang belum disimpan?"
        message="Anda memiliki isian formulir order SIM / WiFi yang belum disimpan. Yakin ingin menutup jendela ini?"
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
        title="AI Auto-Fill Order SIM, eSIM & WiFi"
        subtitle="Unggah PDF/screenshot e-voucher/slip order, atau tempel langsung chat pemesanan WhatsApp tamu."
        endpoint="/api/telecoms/parse-order"
        staffList={activeStaff}
        defaultMode="text"
        placeholderText="Contoh chat WA: Mau pesan Pocket WiFi Jepang tgl 1-8 Feb 2027 a/n Ibu Clara Tan (081288990011), deposit 500rb BCA 5270192831 a/n Clara Tan..."
        normalizeResult={(rawAi, { fileName }) =>
          buildTelecomDraftsFromAi(rawAi, {
            activeStaff,
            defaultStaffName,
            fileName
          })
        }
        renderItemSummary={(item) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-main)' }}>
              {item.nama} • <span style={{ color: 'var(--primary)' }}>{item.typeProduct}</span> ({item.region})
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Telp: {item.noTelephone || '-'} • Sewa: {item.tanggalMulai || '?'} s/d {item.tanggalSelesai || '?'}
            </div>
            {(item.jumlahDepositNumeric > 0 || item.bank) && (
              <div style={{ fontSize: '0.74rem', color: 'var(--success)', fontWeight: '600' }}>
                Deposit: Rp {item.jumlahDepositNumeric.toLocaleString('id-ID')} ({item.depositStatus})
                {item.bank ? ` • ${item.bank} ${item.noRekening}` : ''}
              </div>
            )}
          </div>
        )}
        onApplySingle={(draft) => {
          setEditingTel(null);
          setIsDuplicateMode(false);
          setFormData({ ...buildEmptyForm(''), ...draft });
          setCountrySearch(draft.region || '');
          setIsModalOpen(true);
          toast.success('Draft order SIM / WiFi dimasukkan ke formulir.');
        }}
        onApplyBatch={async (items) => {
          const rows = items.map((i) => ({
            ...i,
            jumlahDeposit: i.jumlahDepositNumeric ?? (Number(i.jumlahDeposit) || 0)
          }));
          const count = await bulkImportTelecoms(rows, defaultStaffName);
          if (count > 0) {
            toast.success(`Berhasil mengimpor ${count} order SIM / WiFi dengan AI!`);
            setActiveTab('database');
          }
        }}
        batchLabel="Simpan Semua Order"
      />
    </>
  );
};

export default Telecom;
