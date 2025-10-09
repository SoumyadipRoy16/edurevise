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

    // Get overall progress
    const allAttempts = await quizAttempts
      .find({})
      .sort({ submittedAt: -1 })
      .limit(20)
      .toArray();

    const allProgress = await userProgress.find({}).toArray();

    // Calculate statistics
    const totalAttempts = allAttempts.length;
    const averageScore =
      totalAttempts > 0
        ? allAttempts.reduce((sum, a) => sum + a.score, 0) / totalAttempts
        : 0;

    // Identify strengths and weaknesses
    const topicPerformance: any = {};
    
    for (const attempt of allAttempts) {
      const type = attempt.questionType;
      if (!topicPerformance[type]) {
        topicPerformance[type] = { total: 0, sum: 0 };
      }
      topicPerformance[type].total++;
      topicPerformance[type].sum += attempt.score;
    }

    const strengths = [];
    const weaknesses = [];

    for (const [type, data] of Object.entries(topicPerformance)) {
      const avg = (data as any).sum / (data as any).total;
      if (avg >= 70) {
        strengths.push({ topic: type.toUpperCase(), score: avg.toFixed(1) });
      } else if (avg < 50) {
        weaknesses.push({ topic: type.toUpperCase(), score: avg.toFixed(1) });
      }
    }

    return NextResponse.json({
      totalAttempts,
      averageScore: averageScore.toFixed(1),
      strengths,
      weaknesses,
      recentAttempts: allAttempts.slice(0, 10),
      allProgress,
    });
  } catch (error: any) {
    console.error('Progress fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}