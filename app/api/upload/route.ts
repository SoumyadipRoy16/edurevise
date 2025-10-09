import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { extractTextFromPDF } from '@/lib/pdf-utils';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory already exists
    }

    // Save PDF file to disk with unique name
    const fileId = Date.now().toString();
    const fileExtension = file.name.split('.').pop();
    const filename = `${fileId}.${fileExtension}`;
    const filepath = join(uploadsDir, filename);
    
    await writeFile(filepath, buffer);

    // Extract text from PDF
    const { text, numPages, info } = await extractTextFromPDF(buffer);

    // Save metadata to MongoDB
    const { pdfs } = await getCollections();
    const result = await pdfs.insertOne({
      filename: file.name,
      filepath: filename, // Store the unique filename
      text: text,
      numPages: numPages,
      metadata: info,
      uploadedAt: new Date(),
      size: file.size,
    });

    return NextResponse.json({
      success: true,
      pdfId: result.insertedId,
      filename: file.name,
      numPages: numPages,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const { pdfs } = await getCollections();
    const allPdfs = await pdfs
      .find({})
      .project({ filename: 1, numPages: 1, uploadedAt: 1, size: 1, filepath: 1 })
      .toArray();

    return NextResponse.json({ pdfs: allPdfs });
  } catch (error: any) {
    console.error('Fetch PDFs error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}