import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { message: 'Database removed. Pending Spreadsheet integration.' },
    { status: 501 }
  );
}

export async function PUT() {
  return NextResponse.json(
    { message: 'Database removed. Pending Spreadsheet integration.' },
    { status: 501 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { message: 'Database removed. Pending Spreadsheet integration.' },
    { status: 501 }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { message: 'Database removed. Pending Spreadsheet integration.' },
    { status: 501 }
  );
}
