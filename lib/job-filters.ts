// Builds the Prisma `where` clause for serialJob from report query parameters.
// Shared by /api/jobs (on-screen report) and /api/export-jobs (Excel export) so both return the same rows.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildJobFilters(params: URLSearchParams): Record<string, any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filters: Record<string, any> = {};

  const from = params.get('received_date_from');
  const to = params.get('received_date_to');
  if (from || to) {
    filters.received_date = {};
    if (from) filters.received_date.gte = new Date(from);
    if (to) {
      const dateTo = new Date(to);
      dateTo.setHours(23, 59, 59, 999); // include the whole "to" day
      filters.received_date.lte = dateTo;
    }
  } else {
    const single = params.get('received_date');
    if (single) filters.received_date = new Date(single);
  }

  const dateReceipt = params.get('date_receipt');
  if (dateReceipt) filters.date_receipt = new Date(dateReceipt);

  const round = params.get('count_round');
  if (round) filters.count_round = Number(round);

  for (const field of ['serial_number', 'supplier', 'product_code', 'brand_name', 'job_no', 'product_name', 'replace_serial', 'rowuid']) {
    const value = params.get(field);
    if (value) filters[field] = { contains: value, mode: 'insensitive' as const };
  }

  return filters;
}
