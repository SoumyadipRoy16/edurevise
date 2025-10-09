import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { generateQuizQuestions } from '@/lib/gemini';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { pdfId, questionType, count } = await request.json();

    if (!pdfId || !questionType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Fetch PDF text from MongoDB
    const { pdfs } = await getCollections();
    const pdf = await pdfs.findOne({ _id: new ObjectId(pdfId) });

    if (!pdf) {
      return NextResponse.json({ error: 'PDF not found' }, { status: 404 });
    }

    // Generate quiz using Gemini
    const quizData = await generateQuizQuestions(
      pdf.text,
      questionType,
      count || 5
    );

    return NextResponse.json({
      success: true,
      quiz: quizData.questions,
      pdfName: pdf.filename,
    });
  } catch (error: any) {
    console.error('Quiz generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate quiz' },
      { status: 500 }
    );
  }
}