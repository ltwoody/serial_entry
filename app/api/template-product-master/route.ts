// app/api/template-product-master/route.ts
// Returns a sample XLSX template for the Product Master upload.

import { NextResponse } from 'next/server';
import * as xlsx from 'xlsx';

export async function GET() {
  const sampleRows = [
    {
      oid: 1,
      product_code: 'S810-ST-BK',
      brand_name: 'Shokz',
      product_name: 'OpenRun Pro 2 Black',
    },
    {
      oid: 2,
      product_code: 'S810-ST-WH',
      brand_name: 'Shokz',
      product_name: 'OpenRun Pro 2 White',
    },
    {
      oid: 3,
      product_code: 'S661-ST-BK',
      brand_name: 'Shokz',
      product_name: 'OpenFit Air Black',
    },
  ];

  const worksheet = xlsx.utils.json_to_sheet(sampleRows);

  worksheet['!cols'] = [
    { wch: 8 },  // oid
    { wch: 18 }, // product_code
    { wch: 14 }, // brand_name
    { wch: 28 }, // product_name
  ];

  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, 'product_master_template');

  const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="product_master_template.xlsx"',
    },
  });
}
