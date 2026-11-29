import { useState, useRef, useMemo } from 'react';
import {
  Sparkles,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  ClipboardPaste,
  X,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  Check
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { useToast } from '../../context/ToastContext';
import { readSpreadsheetMatrix } from '../../utils/aiParserShared';
import ModalPortal from './ModalPortal';

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const IMAGE_OR_PDF_EXT = /\.(pdf|jpe?g|png|webp)$/i;
const SPREADSHEET_EXT = /\.(xlsx|xls|csv)$/i;

const PROCESSING_STEPS = [
  'Menyiapkan konten dokumen / tabel / teks untuk AI...',
  'AI Gemini mengekstrak seluruh entitas & angka operasional...',
  'Menormalisasi tanggal, mata uang IDR, dan profil staf...'
];

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });

/**
 * Unified frosted-glass AI Auto-Fill & Batch Import modal reused across CRUD modules
 * (Hotel, Cruise, Telecom, Sales, Productivity, Overtime, and Corporate Sales).
 */
const AiParserModal = ({
  isOpen,
  onClose,
  title = 'AI Auto-Fill Dokumen',
  subtitle = 'Unggah file atau tempel teks konfirmasi untuk mengisi form secara otomatis.',
  endpoint,
  staffList = [],
  allowFile = true,
  allowSpreadsheet = true,
  allowTextPaste = true,
  defaultMode = 'file',
  placeholderText = 'Tempel email konfirmasi supplier, pesan WhatsApp, atau jadwal di sini...',
  normalizeResult,
  renderItemSummary,
  onApplySingle,
  onApplyBatch,
  singleLabel = 'Terapkan ke Form',
  batchLabel = 'Simpan Semua ke Database'
}) => {
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const [inputMode, setInputMode] = useState(() => {
    if (defaultMode === 'text' && allowTextPaste) return 'text';
    if (allowFile) return 'file';
    return 'text';
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawText, setRawText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isSavingBatch, setIsSavingBatch] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState('');
  const [parsedResult, setParsedResult] = useState(null);

  const staffNames = useMemo(
    () =>
      (staffList || [])
        .map((s) => (typeof s === 'string' ? s : s?.name || ''))
        .filter(Boolean),
    [staffList]
  );

  if (!isOpen) return null;

  const resetAll = () => {
    setSelectedFile(null);
    setRawText('');
    setError('');
    setParsedResult(null);
    setStageIndex(0);
  };

  const acceptAttr = [
    '.pdf,.jpg,.jpeg,.png,.webp',
    allowSpreadsheet ? '.xlsx,.xls,.csv' : ''
  ]
    .filter(Boolean)
    .join(',');

  const validateAndSelectFile = (file) => {
    if (!file) return;
    const name = (file.name || '').toLowerCase();
    const isMedia = IMAGE_OR_PDF_EXT.test(name) || /^(application\/pdf|image\/(png|jpeg|jpg|webp))$/i.test(file.type);
    const isSheet = allowSpreadsheet && SPREADSHEET_EXT.test(name);

    if (!isMedia && !isSheet) {
      setError(
        allowSpreadsheet
          ? 'Format belum didukung. Gunakan PDF, JPG/PNG/WEBP, atau Excel/CSV.'
          : 'Format belum didukung. Gunakan PDF, JPG, PNG, atau WEBP.'
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('Ukuran file melebihi batas maksimal 12 MB.');
      return;
    }

    setError('');
    setParsedResult(null);
    setSelectedFile(file);
    setInputMode('file');
  };

  const handlePaste = (e) => {
    if (!allowFile) return;
    const clipboardItems = Array.from(e.clipboardData?.items || []);
    const imageItem = clipboardItems.find((it) => it.type && it.type.startsWith('image/'));
    if (imageItem) {
      const pastedFile = imageItem.getAsFile();
      if (pastedFile) {
        e.preventDefault();
        validateAndSelectFile(pastedFile);
        toast.info('Screenshot dari clipboard siap dipindai AI.');
      }
    }
  };

  const handleAnalyze = async () => {
    if (!endpoint) return;
    const usingText = inputMode === 'text' && rawText.trim().length > 0;
    if (!usingText && !selectedFile) {
      setError('Unggah file terlebih dahulu atau tempel teks konfirmasi.');
      return;
    }

    setIsParsing(true);
    setError('');
    setStageIndex(0);
    const timer = setInterval(() => {
      setStageIndex((prev) => Math.min(2, prev + 1));
    }, 1800);

    try {
      const payload = {
        staffList: staffNames
      };

      if (usingText) {
        payload.rawText = rawText.trim();
        payload.fileName = 'Pasted_Text_Input';
      } else if (selectedFile) {
        const lower = (selectedFile.name || '').toLowerCase();
        if (SPREADSHEET_EXT.test(lower)) {
          const matrix = await readSpreadsheetMatrix(selectedFile);
          payload.previewRows = matrix.previewRows;
          payload.sheetName = matrix.sheetName;
          payload.fileName = selectedFile.name;
        } else {
          const dataUrl = await readFileAsDataUrl(selectedFile);
          payload.fileBase64 = dataUrl;
          payload.mimeType =
            selectedFile.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'image/png');
          payload.fileName = selectedFile.name;
        }
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token || '';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.success || !json.data) {
        throw new Error(json.error || json.message || `Gagal memproses data AI (HTTP ${response.status}).`);
      }

      const normalized = normalizeResult
        ? normalizeResult(json.data, {
            staffList,
            fileName: payload.fileName
          })
        : {
            items: Array.isArray(json.data) ? json.data : [json.data],
            confidence: json.data.confidence || 'medium',
            warnings: json.data.warnings || [],
            missingFields: json.data.missingFields || []
          };

      if (!normalized.items || normalized.items.length === 0) {
        throw new Error('AI tidak menemukan entri data valid dari sumber yang diberikan.');
      }

      setParsedResult(normalized);
    } catch (err) {
      setError(err?.message || 'Gagal mengekstrak data dengan AI.');
    } finally {
      clearInterval(timer);
      setIsParsing(false);
    }
  };

  const handleRemoveItem = (idx) => {
    setParsedResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, i) => i !== idx)
      };
    });
  };

  const handleBatchSave = async () => {
    if (!parsedResult?.items?.length || !onApplyBatch) return;
    setIsSavingBatch(true);
    try {
      await onApplyBatch(parsedResult.items);
      resetAll();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan data hasil AI.');
    } finally {
      setIsSavingBatch(false);
    }
  };

  const confidenceColor =
    parsedResult?.confidence === 'high'
      ? '#10b981'
      : parsedResult?.confidence === 'low'
        ? '#f43f5e'
        : '#f59e0b';

  return (
    <ModalPortal>
      <div
        className="modal-overlay"
        role="dialog"
      aria-modal="true"
      aria-label={title}
      onPaste={handlePaste}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isParsing && !isSavingBatch) onClose?.();
      }}
    >
      <div
        className="card glass fade-in"
        style={{
          width: 'min(760px, 95vw)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.1rem 1.35rem',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--primary-soft)',
                border: '1px solid var(--border-glow)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: '800', color: 'var(--text-main)' }}>
                {title}
              </h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isParsing || isSavingBatch}
            aria-label="Tutup Modal AI"
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ padding: '1.2rem 1.35rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!parsedResult && (
            <>
              {allowFile && allowTextPaste && (
                <div className="tabs-container" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className={`tab-btn ${inputMode === 'file' ? 'active' : ''}`}
                    onClick={() => setInputMode('file')}
                  >
                    <UploadCloud size={14} /> Upload File / Screenshot (Ctrl+V)
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${inputMode === 'text' ? 'active' : ''}`}
                    onClick={() => setInputMode('text')}
                  >
                    <ClipboardPaste size={14} /> Tempel Teks Email / WA
                  </button>
                </div>
              )}

              {inputMode === 'file' && allowFile && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    validateAndSelectFile(e.dataTransfer?.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${dragOver ? 'var(--primary)' : 'var(--border-hover)'}`,
                    borderRadius: '14px',
                    padding: '1.6rem 1.2rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: dragOver ? 'var(--primary-soft)' : 'rgba(255, 255, 255, 0.02)',
                    transition: 'border-color 0.16s, background-color 0.16s'
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={acceptAttr}
                    style={{ display: 'none' }}
                    onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
                  />
                  {selectedFile ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
                      <div style={{ color: 'var(--primary)' }}>
                        {SPREADSHEET_EXT.test(selectedFile.name) ? (
                          <FileSpreadsheet size={30} />
                        ) : selectedFile.name.toLowerCase().endsWith('.pdf') ? (
                          <FileText size={30} />
                        ) : (
                          <ImageIcon size={30} />
                        )}
                      </div>
                      <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        {selectedFile.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {(selectedFile.size / 1024).toFixed(1)} KB • Klik atau seret file lain untuk mengganti
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
                      <UploadCloud size={30} color="var(--primary)" />
                      <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        Tarik &amp; letakkan file di sini, klik untuk memilih, atau tekan Ctrl+V
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {allowSpreadsheet
                          ? 'Mendukung PDF, JPG, PNG, WEBP, serta Excel (.xlsx/.xls) & CSV (Maks. 12 MB)'
                          : 'Mendukung PDF, JPG, PNG, dan WEBP (Maks. 12 MB)'}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {inputMode === 'text' && allowTextPaste && (
                <div>
                  <textarea
                    rows={7}
                    className="form-control"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder={placeholderText}
                    style={{ fontSize: '0.84rem', lineHeight: 1.5, resize: 'vertical' }}
                  />
                  <div style={{ marginTop: '0.35rem', fontSize: '0.74rem', color: 'var(--text-subtle)' }}>
                    Tip: Anda dapat langsung menyalin seluruh isi email konfirmasi atau pesan chat WhatsApp.
                  </div>
                </div>
              )}
            </>
          )}

          {isParsing && (
            <div
              style={{
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid var(--border-glow)',
                background: 'var(--primary-soft)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem'
              }}
            >
              <Loader2 size={18} className="spin" color="var(--primary)" />
              <span style={{ fontSize: '0.84rem', fontWeight: '600', color: 'var(--text-main)' }}>
                {PROCESSING_STEPS[stageIndex]}
              </span>
            </div>
          )}

          {error && (
            <div
              style={{
                padding: '0.85rem 1rem',
                borderRadius: '10px',
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.35)',
                color: '#fb7185',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem'
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Review Parsed Output */}
          {parsedResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  padding: '0.75rem 0.95rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-surface)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: '700' }}>
                  <CheckCircle2 size={16} color="#10b981" />
                  <span>{parsedResult.items.length} entri berhasil diekstrak</span>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    padding: '0.18rem 0.55rem',
                    borderRadius: '9999px',
                    border: `1px solid ${confidenceColor}`,
                    color: confidenceColor
                  }}
                >
                  Confidence: {parsedResult.confidence}
                </span>
              </div>

              {parsedResult.warnings?.length > 0 && (
                <div
                  style={{
                    padding: '0.75rem 0.95rem',
                    borderRadius: '10px',
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    fontSize: '0.78rem',
                    color: 'var(--text-main)'
                  }}
                >
                  <div style={{ fontWeight: '700', color: '#fbbf24', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <AlertTriangle size={14} /> Catatan Pemeriksaan AI
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                    {parsedResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '340px', overflowY: 'auto' }}>
                {parsedResult.items.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '0.85rem 0.95rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {renderItemSummary ? (
                        renderItemSummary(item, idx)
                      ) : (
                        <pre style={{ margin: 0, fontSize: '0.75rem', whiteSpace: 'pre-wrap' }}>
                          {JSON.stringify(item, null, 2)}
                        </pre>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                      {onApplySingle && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                          onClick={() => {
                            onApplySingle(item);
                            resetAll();
                            onClose?.();
                          }}
                        >
                          <Check size={13} /> Isi Form
                        </button>
                      )}
                      {parsedResult.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          aria-label="Hapus item"
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--border)',
                            color: 'var(--text-subtle)',
                            borderRadius: '8px',
                            padding: '0.35rem',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '0.95rem 1.35rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          {parsedResult ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetAll}
                disabled={isSavingBatch}
              >
                <RotateCcw size={14} /> Pindai Ulang
              </button>
              <div style={{ display: 'flex', gap: '0.55rem', marginLeft: 'auto' }}>
                {parsedResult.items.length === 1 && onApplySingle && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onApplySingle(parsedResult.items[0]);
                      resetAll();
                      onClose?.();
                    }}
                  >
                    <Check size={15} /> {singleLabel}
                  </button>
                )}
                {onApplyBatch && (parsedResult.items.length > 1 || !onApplySingle) && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleBatchSave}
                    disabled={isSavingBatch || parsedResult.items.length === 0}
                  >
                    {isSavingBatch ? <Loader2 size={15} className="spin" /> : <CheckCircle2 size={15} />}
                    {batchLabel} ({parsedResult.items.length})
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isParsing}>
                Batal
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAnalyze}
                disabled={isParsing || (inputMode === 'text' ? !rawText.trim() : !selectedFile)}
              >
                {isParsing ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {isParsing ? 'Memproses AI...' : 'Ekstrak Data dengan AI'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
};

export default AiParserModal;
