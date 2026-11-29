import { createContext, useContext, useEffect, useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabaseClient';
import { normalizeFinancials, isTourPast } from '../utils/tourUtils';
import { QUERY_KEYS } from '../lib/queryClient';
import { useAuth } from './AuthContext';
import { getArchiveCutoffDate, getArchiveCutoffTimestamp } from '../utils/archiveScope';
import { assertRecordVersionFresh } from '../utils/concurrencyGuard';

const TourContext = createContext(null);

const loadToursFromDb = async ({ includeArchive = false } = {}) => {
  let query = supabase
    .from('travelops_tours')
    .select('*')
    .order('created_at', { ascending: false });

  if (!includeArchive) {
    const cutoffDate = getArchiveCutoffDate(2);
    const cutoffTs = getArchiveCutoffTimestamp(2);
    query = query.or(
      `departure_date.gte.${cutoffDate},departure_date.is.null,created_at.gte.${cutoffTs}`
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  
  return (data || []).map(t => {
    let currentStatus = t.status;
    
    // Compute effective display status in UI; database persistence runs daily via Supabase pg_cron
    const tourHasEnded = isTourPast(t.departure_date, t.return_date);

    if (tourHasEnded) {
      if (currentStatus !== 'Past Date' && currentStatus !== 'Cancel' && currentStatus !== 'Cancelled') {
        currentStatus = 'Past Date';
      }
    } else if (currentStatus === 'Past Date') {
      currentStatus = 'Confirm';
    }

    const fin = normalizeFinancials(t.financials || {});
    // Also fallback to internals if depositNumber was saved there
    if (!fin.depositNumber && t.internals?.depositNumber) {
      fin.depositNumber = String(t.internals.depositNumber).trim();
    }

    const claimMdr = Boolean(t.claim_mdr !== undefined ? t.claim_mdr : t.internals?.claimMdr);
    const claimMdrAt = t.claim_mdr_at || t.internals?.claimMdrAt || null;
    const claimMdrBy = t.claim_mdr_by || t.internals?.claimMdrBy || '';

    return {
      id: t.id,
      country: t.country,
      category: t.category,
      departureDate: t.departure_date,
      returnDate: t.return_date,
      maxCapacity: t.max_capacity,
      status: currentStatus,
      financials: fin,
      depositNumber: fin.depositNumber,
      depositAmount: fin.depositAmount,
      sisaPelunasan: fin.sisaPelunasan,
      invoiceNumber: fin.invoiceNumber,
      totalOmset: fin.totalSellingPrice,
      totalSellingPrice: fin.totalSellingPrice,
      totalNettPrice: fin.totalNettPrice,
      paxInfo: t.pax_info || [],
      internals: t.internals || {},
      tourCode: t.internals?.tourCode || '',
      bookingCode: t.internals?.bookingCode || '',
      paxCount: t.internals?.paxCount || 1,
      staffName: t.internals?.staffName || '',
      claimMdr,
      claimMdrAt,
      claimMdrBy,
      updatedAt: t.updated_at || t.created_at || null,
      history: t.internals?.history || []
    };
  });
};

export const TourProvider = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [includeArchive, setIncludeArchive] = useState(false);

  const { data: tours = [], isLoading: loading } = useQuery({
    queryKey: [...QUERY_KEYS.tours, includeArchive ? 'all' : 'recent'],
    queryFn: () => loadToursFromDb({ includeArchive }),
    enabled: Boolean(user),
    staleTime: 2 * 60 * 1000
  });

  const fetchTours = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tours });
  }, [queryClient]);

  useEffect(() => {
    if (!user) return undefined;
    let debounceTimer = null;

    const channel = supabase
      .channel('travelops_tours_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'travelops_tours' },
        () => {
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tours });
          }, 400);
        }
      )
      .subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  const addTour = async (tourData) => {
    try {
      const fin = normalizeFinancials(tourData.financials || {});
      if (!fin.depositNumber) {
        throw new Error('Nomor DP (Deposit Number) wajib terinput pada database.');
      }

      let initialStatus = tourData.status || 'Pending';
      if (initialStatus !== 'Cancel' && initialStatus !== 'Cancelled') {
        if (isTourPast(tourData.departureDate, tourData.returnDate)) {
          initialStatus = 'Past Date';
        }
      }

      const isClaimMdr = Boolean(tourData.claimMdr);
      const claimMdrAt = isClaimMdr ? (tourData.claimMdrAt || new Date().toISOString()) : null;
      const claimMdrBy = isClaimMdr ? (tourData.claimMdrBy || tourData.updatedBy || tourData.staffName || 'Staff') : null;

      const newId = tourData.id || `T-${Date.now()}`;
      const newInternals = {
        ...(tourData.internals || {}),
        depositNumber: fin.depositNumber,
        tourCode: tourData.tourCode,
        bookingCode: tourData.bookingCode,
        paxCount: tourData.paxCount,
        staffName: tourData.staffName,
        claimMdr: isClaimMdr,
        claimMdrAt: claimMdrAt,
        claimMdrBy: claimMdrBy,
        history: [{
          timestamp: new Date().toISOString(),
          user: tourData.updatedBy || tourData.staffName || 'System',
          action: 'Created Record',
          details: `Initial tour record created with DP: ${fin.depositNumber}${isClaimMdr ? ' (Form Claim MDR dicentang)' : ''}`
        }]
      };
      const { error } = await supabase.from('travelops_tours').insert([{
        id: newId,
        country: tourData.country,
        category: tourData.category,
        departure_date: tourData.departureDate,
        return_date: tourData.returnDate,
        max_capacity: tourData.maxCapacity,
        status: initialStatus,
        financials: fin,
        pax_info: tourData.paxInfo,
        claim_mdr: isClaimMdr,
        claim_mdr_at: claimMdrAt,
        claim_mdr_by: claimMdrBy,
        internals: newInternals
      }]);
      if (error) throw error;

      const optimisticTour = {
        ...tourData,
        id: newId,
        status: initialStatus,
        financials: fin,
        claimMdr: isClaimMdr,
        claimMdrAt,
        claimMdrBy,
        internals: newInternals,
        history: newInternals.history
      };
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.tours }, (prev = []) => [optimisticTour, ...prev]);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tours });
    } catch (err) {
      console.error('Add tour error:', err);
      throw err;
    }
  };

  const updateTour = async (id, updatedData) => {
    try {
      const currentTour = tours.find(t => t.id === id);
      await assertRecordVersionFresh({
        supabase,
        table: 'travelops_tours',
        id,
        expectedUpdatedAt: updatedData._expectedUpdatedAt ?? currentTour?.updatedAt ?? null,
        expectedHistoryLength: currentTour?.history?.length ?? null
      });
      const dbUpdates = {};
      if (updatedData.country !== undefined) dbUpdates.country = updatedData.country;
      if (updatedData.category !== undefined) dbUpdates.category = updatedData.category;
      if (updatedData.departureDate !== undefined) dbUpdates.departure_date = updatedData.departureDate;
      if (updatedData.returnDate !== undefined) dbUpdates.return_date = updatedData.returnDate;
      if (updatedData.maxCapacity !== undefined) dbUpdates.max_capacity = updatedData.maxCapacity;
      
      let nextStatus = updatedData.status !== undefined ? updatedData.status : currentTour?.status;
      if (nextStatus !== 'Cancel' && nextStatus !== 'Cancelled') {
        const dep = updatedData.departureDate !== undefined ? updatedData.departureDate : currentTour?.departureDate;
        const ret = updatedData.returnDate !== undefined ? updatedData.returnDate : currentTour?.returnDate;
        if (isTourPast(dep, ret)) {
          nextStatus = 'Past Date';
        } else if (nextStatus === 'Past Date') {
          nextStatus = 'Confirm';
        }
      }
      if (nextStatus !== undefined) dbUpdates.status = nextStatus;

      if (updatedData.financials !== undefined) {
        const fin = normalizeFinancials(updatedData.financials);
        dbUpdates.financials = fin;
      }
      if (updatedData.paxInfo !== undefined) dbUpdates.pax_info = updatedData.paxInfo;
      
      if (updatedData.claimMdr !== undefined) {
        const isChecked = Boolean(updatedData.claimMdr);
        const wasChecked = Boolean(currentTour?.claimMdr);

        // Guard: Role Staff & Manager cannot uncheck MDR checklist!
        if (!isChecked && wasChecked) {
          const userRole = updatedData.userRole || updatedData.role;
          if (userRole && userRole !== 'Admin') {
            throw new Error('Akses Ditolak: Role Staff & Manager tidak diizinkan untuk membatalkan (un-check) Form Claim MDR yang telah divalidasi. Hubungi Admin jika terdapat kekeliruan.');
          }
        }

        const nowIso = new Date().toISOString();
        dbUpdates.claim_mdr = isChecked;
        dbUpdates.claim_mdr_at = isChecked ? (updatedData.claimMdrAt || nowIso) : null;
        dbUpdates.claim_mdr_by = isChecked ? (updatedData.claimMdrBy || updatedData.updatedBy || 'Staff') : null;
      }

      let actionDetails = 'Record information was modified.';
      if (updatedData.status !== undefined && updatedData.status !== currentTour?.status) {
        actionDetails = `Status changed to ${updatedData.status}`;
      } else if (updatedData.claimMdr !== undefined && updatedData.claimMdr !== currentTour?.claimMdr) {
        actionDetails = updatedData.claimMdr 
          ? `Form Claim MDR divalidasi pada ${new Date().toLocaleString('id-ID')}` 
          : 'Form Claim MDR dibatalkan checklist';
      }

      const existingHistory = currentTour?.history || [];
      const newHistoryLog = {
        timestamp: new Date().toISOString(),
        user: updatedData.updatedBy || 'System',
        action: 'Updated Record',
        details: actionDetails
      };

      let newInternals = { ...(updatedData.internals || currentTour?.internals || {}) };
      if (updatedData.tourCode !== undefined) newInternals.tourCode = updatedData.tourCode;
      if (updatedData.bookingCode !== undefined) newInternals.bookingCode = updatedData.bookingCode;
      if (updatedData.paxCount !== undefined) newInternals.paxCount = updatedData.paxCount;
      if (updatedData.staffName !== undefined) newInternals.staffName = updatedData.staffName;
      if (updatedData.financials?.depositNumber) newInternals.depositNumber = updatedData.financials.depositNumber;
      if (updatedData.claimMdr !== undefined) {
        newInternals.claimMdr = dbUpdates.claim_mdr;
        newInternals.claimMdrAt = dbUpdates.claim_mdr_at;
        newInternals.claimMdrBy = dbUpdates.claim_mdr_by;
      }
      newInternals.history = [newHistoryLog, ...existingHistory];
      dbUpdates.internals = newInternals;

      const { error } = await supabase.from('travelops_tours').update(dbUpdates).eq('id', id);
      if (error) throw error;
      const nowIso = new Date().toISOString();
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.tours }, (prev = []) =>
        prev.map((tour) => {
          if (tour.id !== id) return tour;
          return {
            ...tour,
            ...updatedData,
            updatedAt: nowIso,
            status: nextStatus !== undefined ? nextStatus : tour.status,
            financials: dbUpdates.financials || tour.financials,
            paxInfo: dbUpdates.pax_info || tour.paxInfo,
            claimMdr: dbUpdates.claim_mdr !== undefined ? dbUpdates.claim_mdr : tour.claimMdr,
            claimMdrAt: dbUpdates.claim_mdr_at !== undefined ? dbUpdates.claim_mdr_at : tour.claimMdrAt,
            claimMdrBy: dbUpdates.claim_mdr_by !== undefined ? dbUpdates.claim_mdr_by : tour.claimMdrBy,
            internals: newInternals,
            history: newInternals.history
          };
        })
      );
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tours });
    } catch (err) {
      console.error('Update tour error:', err);
      throw err;
    }
  };

  const deleteTour = async (id) => {
    try {
      const { error } = await supabase.from('travelops_tours').delete().eq('id', id);
      if (error) throw error;
      queryClient.setQueriesData({ queryKey: QUERY_KEYS.tours }, (prev = []) => prev.filter((t) => t.id !== id));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tours });
    } catch (err) {
      console.error('Delete tour error:', err);
    }
  };

  const bulkImportTours = async (dataArray) => {
    try {
      const toInsert = dataArray.map((tourData, i) => {
        const fin = normalizeFinancials(tourData.financials || {});
        const isClaimMdr = Boolean(tourData.claimMdr || tourData.claim_mdr);
        const claimMdrAt = isClaimMdr ? (tourData.claimMdrAt || tourData.claim_mdr_at || new Date().toISOString()) : null;
        const claimMdrBy = isClaimMdr ? (tourData.claimMdrBy || tourData.claim_mdr_by || tourData.staffName || 'Staff') : null;

        return {
          id: tourData.id || `T-${Date.now()}-${i}`,
          country: tourData.country,
          category: tourData.category || 'Leisure',
          departure_date: tourData.departureDate,
          return_date: tourData.returnDate,
          max_capacity: tourData.maxCapacity || parseInt(tourData.paxCount) || 1,
          status: tourData.status || 'Pending',
          financials: fin,
          pax_info: tourData.paxInfo || [],
          claim_mdr: isClaimMdr,
          claim_mdr_at: claimMdrAt,
          claim_mdr_by: claimMdrBy,
          internals: {
            tourCode: tourData.tourCode || '',
            bookingCode: tourData.bookingCode || '',
            depositNumber: fin.depositNumber || '',
            paxCount: tourData.paxCount || 1,
            staffName: tourData.staffName || '',
            claimMdr: isClaimMdr,
            claimMdrAt: claimMdrAt,
            claimMdrBy: claimMdrBy
          }
        };
      });
      const { error } = await supabase.from('travelops_tours').insert(toInsert);
      if (error) throw error;
      await fetchTours();
    } catch (err) {
      console.error('Bulk import tours error:', err);
      throw err;
    }
  };

  const getStats = () => {
    let totalOmset = 0;
    let totalProfit = 0;
    let activeBookings = 0;
    const statusCounts = { Pending: 0, Confirm: 0, Cancel: 0, 'Past Date': 0 };

    tours.forEach(tour => {
      totalOmset += (tour.financials?.totalOmset || 0);
      totalProfit += (tour.financials?.profit || 0);
      if (tour.status === 'Confirm' || tour.status === 'Pending') activeBookings++;
      
      if (statusCounts[tour.status] !== undefined) {
        statusCounts[tour.status]++;
      }
    });

    return { totalOmset, totalProfit, activeBookings, statusCounts, totalTours: tours.length };
  };

  return (
    <TourContext.Provider value={{ tours, addTour, updateTour, deleteTour, bulkImportTours, getStats, loading, includeArchive, setIncludeArchive }}>
      {children}
    </TourContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTours = () => useContext(TourContext);
