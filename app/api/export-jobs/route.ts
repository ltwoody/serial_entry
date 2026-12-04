import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from '@/lib/prisma';
import { buildJobFilters } from '@/lib/job-filters';

export async function GET(req: NextRequest) {
  try {
    // Query the database directly with the same filters as /api/jobs.
    // (Previously this fetched ${origin}/api/jobs over HTTP, which broke behind the HTTPS proxy
    // and without the caller's session cookie.)
    const records = await prisma.serialJob.findMany({
      where: buildJobFilters(req.nextUrl.searchParams),
      orderBy: { create_time: 'desc' },
    });

    // Create a new workbook and worksheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Job Report');

    // Define columns for the worksheet
    worksheet.columns = [

      { header: 'Received Date', key: 'received_date', width: 15, style: { numFmt: 'yyyy-mm-dd' } },
      { header: 'Serial Number', key: 'serial_number', width: 25 },
      { header: 'Replace Serial', key: 'replace_serial', width: 25 },
      { header: 'Condition', key: 'condition', width: 30 },
      { header: 'Remark', key: 'remark', width: 30 },
      { header: 'Date Receipt', key: 'date_receipt', width: 15, style: { numFmt: 'yyyy-mm-dd' } },
      { header: 'Supplier', key: 'supplier', width: 20 },
      { header: 'Job No.', key: 'job_no', width: 15 },
      { header: 'Brand Name', key: 'brand_name', width: 20 },
      { header: 'Product Code', key: 'product_code', width: 15 },
      { header: 'Product Name', key: 'product_name', width: 30 },
      { header: 'Count Round', key: 'count_round', width: 15 },
      { header: 'Create By', key: 'create_by', width: 30 },
      { header: 'Update By', key: 'update_by', width: 30 },
    ];

    // Add rows to the worksheet
    records.forEach(record => {
      worksheet.addRow({
        job_no: record.job_no,
        serial_number: record.serial_number,
        condition: record.condition,
        remark: record.remark,
        date_receipt: record.date_receipt,
        received_date: record.received_date,
        supplier: record.supplier,
        brand_name: record.brand_name,
        product_code: record.product_code,
        product_name: record.product_name,
        replace_serial: record.replace_serial,
        count_round: record.count_round,
        create_by: record.create_by,
        update_by: record.update_by,
      });
    });

    // Generate the Excel file as a buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Set headers for the response to trigger a file download
    const headers = new Headers();
    headers.append('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    headers.append('Content-Disposition', 'attachment; filename="job_report.xlsx"');

    // Return the Excel file as a response
    return new NextResponse(buffer as ArrayBuffer, {
      status: 200,
      headers: headers,
    });

  } catch (error) {
    console.error('Error generating Excel report:', error);
    return NextResponse.json({ error: 'Failed to generate Excel report' }, { status: 500 });
  }
}
