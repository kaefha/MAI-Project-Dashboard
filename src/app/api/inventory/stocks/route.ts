import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({"data":[],"total":0,"meta":{"total":0,"page":1,"limit":50,"totalPages":1}});
}
