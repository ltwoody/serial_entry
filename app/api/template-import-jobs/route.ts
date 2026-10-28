// app/api/template-import-jobs/route.ts
// Returns a sample XLSX template for the Import Jobs upload.

import { NextResponse } from 'next/server';
import * as xlsx from 'xlsx';

export async function GET() {
  const sampleRows = [
    {
      serial_number: 'SN0001234',
      replace_serial: '',
      received_date: '2024-01-15',
      supplier: 'Supplier Co., Ltd.',
      date_receipt: '2024-01-10',
      brand_name: 'Shokz',
      product_code: 'S810-ST-BK',
      product_name: 'OpenRun Pro 2',
      job_no: 'JOB-2024-001',
      condition: 'Broken speaker',
      remark: 'Customer complaint',
      count_round: 1,
      replace_code: '',
      replace_product: '',
    },
    {
      serial_number: 'SN0005678',
      replace_serial: 'SN0001234',
      received_date: '2024-02-20',
      supplier: 'Another Supplier',
      date_receipt: '2024-02-18',
      brand_name: 'Shokz',
      product_code: 'S810-ST-WH',
      product_name: 'OpenRun Pro 2 White',
      job_no: 'JOB-2024-002',
      condition: 'No sound',
      remark: '',
      count_round: 2,
      replace_code: 'S810-ST-WH',
      replace_product: 'OpenRun Pro 2 White',
    },
  ];

  const worksheet = xlsx.utils.json_to_sheet(sampleRows);

  // Set column widths for readability
  worksheet['!cols'] = [
    { wch: 18 }, // serial_number
    { wch: 18 }, // replace_serial
    { wch: 14 }, // received_date
    { wch: 22 }, // supplier
    { wch: 14 }, // date_receipt
    { wch: 12 }, // brand_name
    { wch: 16 }, // product_code
    { wch: 22 }, // product_name
    { wch: 18 }, // job_no
    { wch: 20 }, // condition
    { wch: 20 }, // remark
    { wch: 12 }, // count_round
    { wch: 16 }, // replace_code
    { wch: 22 }, // replace_product
  ];

  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, 'import_jobs_template');

  const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="import_jobs_template.xlsx"',
    },
  });
}
