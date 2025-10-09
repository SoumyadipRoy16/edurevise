import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { generateQuizQuestions } from '@/lib/gemini';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { pdfId, questionType, count } = await request.json();

    console.log('Received request:', { pdfId, questionType, count });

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

    if (!pdf.text) {
      return NextResponse.json({ error: 'PDF has no extracted text' }, { status: 400 });
    }

    console.log('Generating quiz for PDF:', pdf.filename);

    // Convert questionType to lowercase for Gemini
    const quizData = await generateQuizQuestions(
      pdf.text,
      questionType.toLowerCase() as 'mcq' | 'saq' | 'laq',
      count || 5
    );

    console.log('Generated quiz data:', quizData);

    // Transform the questions to match frontend expected format
    const transformedQuestions = quizData.questions.map((q: any, index: number) => ({
      id: `q_${Date.now()}_${index}`,
      prompt: q.question,
      type: questionType, // Use original case (MCQ, SAQ, LAQ)
      options: q.options || undefined,
      correctIndex: q.type === 'mcq' && q.correctAnswer 
        ? ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer.toUpperCase())
        : undefined,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      pageNumber: q.pageNumber
    }));

    return NextResponse.json({
      success: true,
      questions: transformedQuestions, // Change 'quiz' to 'questions'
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