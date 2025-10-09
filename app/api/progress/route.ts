import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pdfId = searchParams.get('pdfId');

    const { quizAttempts, userProgress } = await getCollections();

    if (pdfId) {
      // Get progress for specific PDF
      const progress = await userProgress.findOne({
        pdfId: new ObjectId(pdfId),
      });

      const attempts = await quizAttempts
        .find({ pdfId: new ObjectId(pdfId) })
        .sort({ submittedAt: -1 })
        .limit(10)
        .toArray();

      return NextResponse.json({
        progress: progress || { attempts: [], totalAttempts: 0 },
        recentAttempts: attempts,
      });
    }

    // Get overall progress - fetch ALL attempts
    const allAttempts = await quizAttempts
      .find({})
      .sort({ submittedAt: -1 })
      .toArray();

    console.log(`Found ${allAttempts.length} total attempts`);

    // Calculate statistics
    const totalAttempts = allAttempts.length;
    const averageScore =
      totalAttempts > 0
        ? Math.round(allAttempts.reduce((sum, a) => sum + (a.score || 0), 0) / totalAttempts)
        : 0;

    // Identify strengths and weaknesses based on question types
    const topicPerformance: Record<string, { total: number; sum: number }> = {};
    
    for (const attempt of allAttempts) {
      const type = attempt.questionType || 'Unknown';
      if (!topicPerformance[type]) {
        topicPerformance[type] = { total: 0, sum: 0 };
      }
      topicPerformance[type].total++;
      topicPerformance[type].sum += attempt.score || 0;
    }

    const strengths: { topic: string; score: number }[] = [];
    const weaknesses: { topic: string; score: number }[] = [];

    for (const [type, data] of Object.entries(topicPerformance)) {
      const avg = data.sum / data.total;
      if (avg >= 70) {
        strengths.push({ topic: type, score: Math.round(avg) });
      } else if (avg < 50) {
        weaknesses.push({ topic: type, score: Math.round(avg) });
      }
    }

    // Transform attempts to match frontend expectations
    const transformedAttempts = allAttempts.map((attempt) => ({
      id: attempt._id.toString(),
      date: attempt.submittedAt?.toISOString() || new Date().toISOString(),
      type: (attempt.questionType || 'MCQ') as 'MCQ' | 'SAQ' | 'LAQ',
      score: attempt.score || 0,
    }));

    // Transform recent attempts for dashboard chart
    const recentForChart = transformedAttempts.slice(0, 10).map((attempt) => ({
      date: new Date(attempt.date).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      score: attempt.score,
      type: attempt.type
    }));

    const response = {
      totalQuizzes: totalAttempts,
      avgScore: averageScore,
      strengths,
      weaknesses,
      attempts: transformedAttempts,
      recent: recentForChart, // Add this for dashboard
    };

    console.log('Sending response:', {
      totalQuizzes: response.totalQuizzes,
      avgScore: response.avgScore,
      attemptsCount: response.attempts.length,
      recentCount: response.recent.length
    });

    return NextResponse.json(response);
    
  } catch (error: any) {
    console.error('Progress fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}