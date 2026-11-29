/**
 * Optimistic concurrency guard that prevents silent overwrites when multiple staff
 * edit the same booking/document simultaneously.
 */

export async function assertRecordVersionFresh({
  supabase,
  table,
  id,
  expectedUpdatedAt = null,
  expectedHistoryLength = null
}) {
  if (!supabase || !table || !id) return;
  if (!expectedUpdatedAt && expectedHistoryLength === null) return;

  const { data: remote, error } = await supabase
    .from(table)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !remote) return;

  if (expectedUpdatedAt && remote.updated_at && String(remote.updated_at) !== String(expectedUpdatedAt)) {
    throw new Error(
      'Konflik Edit Paralel: Data ini baru saja diperbarui oleh staf lain. Muat ulang data terlebih dahulu sebelum menyimpan perubahan.'
    );
  }

  if (
    expectedHistoryLength !== null &&
    expectedHistoryLength !== undefined &&
    Array.isArray(remote.internals?.history) &&
    remote.internals.history.length > Number(expectedHistoryLength)
  ) {
    throw new Error(
      'Konflik Edit Paralel: Riwayat tour ini baru saja diperbarui oleh staf lain. Muat ulang data sebelum menyimpan agar perubahan tidak tertimpa.'
    );
  }
}
