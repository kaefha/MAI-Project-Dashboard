import { NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename while keeping extension
    const extension = file.name.split('.').pop() || 'pdf';
    const filename = `${uuidv4()}.${extension}`;
    
    // Save to Local Storage
    const uploadDir = join(process.cwd(), 'public/uploads');
    const filepath = join(uploadDir, filename);
    
    await writeFile(filepath, buffer);
    
    const fileUrl = `/uploads/${filename}`;
    
    return NextResponse.json({ 
      message: 'File uploaded successfully',
      url: fileUrl
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ message: 'Failed to upload file', error: error.message || String(error) }, { status: 500 });
  }
}
