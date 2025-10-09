import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { pdfId, answers, questions, questionType } = await request.json();

    console.log('Received submission:', {
      pdfId,
      questionType,
      answersCount: Object.keys(answers || {}).length,
      questionsCount: questions?.length
    });

    if (!pdfId || !answers || !questions) {
      return NextResponse.json(
        { error: 'Missing required fields: pdfId, answers, or questions' },
        { status: 400 }
      );
    }

    // Calculate score based on question type
    let correctCount = 0;
    const breakdown: Array<{
      id: string;
      correct: boolean;
      explanation?: string;
      userAnswer?: any;
      correctAnswer?: any;
    }> = [];

    questions.forEach((question: any) => {
      const userAnswer = answers[question.id];
      let isCorrect = false;

      if (question.type === 'MCQ') {
        // For MCQ, compare the selected option index with correctIndex
        const correctIndex = question.correctIndex;
        isCorrect = userAnswer === correctIndex;
        
        breakdown.push({
          id: question.id,
          correct: isCorrect,
          explanation: question.explanation || '',
          userAnswer: question.options?.[userAnswer] || 'No answer',
          correctAnswer: question.options?.[correctIndex] || question.correctAnswer
        });
      } else if (question.type === 'SAQ' || question.type === 'LAQ') {
        // For text answers, check if user provided an answer
        // In a real app, you'd use AI to grade these or mark for manual review
        const hasAnswer = userAnswer && userAnswer.trim().length > 0;
        
        // For now, we'll mark it as needing review if there's an answer
        // You could integrate Gemini here to auto-grade
        isCorrect = hasAnswer; // Placeholder - implement AI grading
        
        breakdown.push({
          id: question.id,
          correct: isCorrect,
          explanation: question.explanation || 'Answer needs manual review',
          userAnswer: userAnswer || 'No answer provided',
          correctAnswer: question.correctAnswer || 'See explanation'
        });
      }

      if (isCorrect) correctCount++;
    });

    const totalQuestions = questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);

    console.log('Quiz graded:', { score, correctCount, totalQuestions });

    // Save attempt to MongoDB
    const { quizAttempts, userProgress } = await getCollections();
    
    const attempt = {
      pdfId: new ObjectId(pdfId),
      questionType: questionType || 'MCQ',
      score,
      correctCount,
      totalQuestions,
      breakdown,
      answers,
      questions,
      submittedAt: new Date(),
    };

    const insertResult = await quizAttempts.insertOne(attempt);
    console.log('Saved attempt:', insertResult.insertedId);

    // Update user progress
    await userProgress.updateOne(
      { pdfId: new ObjectId(pdfId) },
      {
        $push: { 
          attempts: { 
            score, 
            date: new Date(), 
            questionType: questionType || 'MCQ' 
          } 
        } as any,
        $inc: { totalAttempts: 1 } as any,
        $setOnInsert: { createdAt: new Date() } as any
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      score,
      correctCount,
      totalQuestions,
      breakdown
    });
    
  } catch (error: any) {
    console.error('Quiz submit error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit quiz' },
      { status: 500 }
    );
  }
}