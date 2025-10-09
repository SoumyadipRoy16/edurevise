import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { pdfId, answers, questions, questionType } = await request.json();

    if (!pdfId || !answers || !questions) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Calculate score
    let correctCount = 0;
    const results = questions.map((question: any, index: number) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === question.correctAnswer;
      
      if (isCorrect) correctCount++;

      return {
        question: question.question,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation,
      };
    });

    const score = (correctCount / questions.length) * 100;

    // Save attempt to MongoDB
    const { quizAttempts, userProgress } = await getCollections();
    
    const attempt = {
      pdfId: new ObjectId(pdfId),
      questionType,
      score,
      correctCount,
      totalQuestions: questions.length,
      results,
      submittedAt: new Date(),
    };

    await quizAttempts.insertOne(attempt);

    // Update user progress
    await userProgress.updateOne(
      { pdfId: new ObjectId(pdfId) },
      {
        $push: { attempts: { score, date: new Date(), questionType } } as any,
        $inc: { totalAttempts: 1 },
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      score,
      correctCount,
      totalQuestions: questions.length,
      results,
    });
  } catch (error: any) {
    console.error('Quiz submit error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}