import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const serialz = searchParams.get('serialz');

    if (!serialz) {
        return NextResponse.json({ error: 'Serial number required' }, { status: 400 });
    }

    try {
        const result = await prisma.serialSupplier.findUnique({
            where: { serialz },
            select: {
                serialz: true,
                item_name: true,
                fh_dd: true,
                product_name: true,
                cal_day: true,
            },
        });

        if (!result) {
            return NextResponse.json({ error: 'Serial not found' }, { status: 404 });
        }

        return NextResponse.json(result);
    } catch {
        return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }
}
