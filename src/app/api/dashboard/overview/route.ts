import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({"totalMaterials":0,"activeProjects":0,"pendingRfc":0,"activePo":0,"onDelivery":0,"pendingTransfers":0,"totalWarehouses":0,"totalAssetValue":0});
}
