import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({"totalAssetValue":0,"warehouses":[],"lowStock":[],"recentMovements":[]});
}
