import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { buildJobFilters } from '@/lib/job-filters';

export async function GET(req: NextRequest) {
  try {
    const results = await prisma.serialJob.findMany({
      where: buildJobFilters(req.nextUrl.searchParams),
      orderBy: { create_time: 'desc' },
    });
    return NextResponse.json(results);
  } catch (error) {
    console.error('GET serialJob error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
