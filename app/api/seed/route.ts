import { NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';

// NCERT Class XI Physics sample PDFs
const SEED_PDFS = [
  {
    filename: 'NCERT_Class_11_Physics_Chapter_1.pdf',
    url: 'https://ncert.nic.in/textbook/pdf/keph101.pdf',
    text: 'Physical World sample text...',
    numPages: 10,
  },
  {
    filename: 'NCERT_Class_11_Physics_Chapter_2.pdf',
    url: 'https://ncert.nic.in/textbook/pdf/keph102.pdf',
    text: 'Units and Measurements sample text...',
    numPages: 12,
  },
];

export async function POST() {
  try {
    const { pdfs } = await getCollections();

    // Check if already seeded
    const count = await pdfs.countDocuments();
    if (count > 0) {
      return NextResponse.json({
        message: 'Database already seeded',
        count,
      });
    }

    // Insert seed data
    const seedData = SEED_PDFS.map((pdf) => ({
      ...pdf,
      uploadedAt: new Date(),
      size: 0,
      metadata: {},
    }));

    await pdfs.insertMany(seedData);

    return NextResponse.json({
      success: true,
      message: 'Database seeded successfully',
      count: seedData.length,
    });
  } catch (error: any) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}