import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { recommendYouTubeTopics } from '@/lib/gemini';
import { getRecommendedVideos } from '@/lib/youtube';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { pdfId } = await request.json();

    if (!pdfId) {
      return NextResponse.json(
        { error: 'PDF ID is required' },
        { status: 400 }
      );
    }

    // Don't call YouTube API if pdfId is "all"
    if (pdfId === "all") {
      return NextResponse.json({
        success: true,
        topics: [],
        videos: []
      });
    }

    // Validate ObjectId
    if (!ObjectId.isValid(pdfId)) {
      return NextResponse.json({ error: 'Invalid PDF ID' }, { status: 400 });
    }

    const { pdfs } = await getCollections();
    const pdf = await pdfs.findOne({ _id: new ObjectId(pdfId) });

    if (!pdf) {
      return NextResponse.json({ error: 'PDF not found' }, { status: 404 });
    }

    // Use Gemini to extract topics
    const topics = await recommendYouTubeTopics(pdf.text);

    // Get YouTube videos for these topics
    const videos = await getRecommendedVideos(topics);

    return NextResponse.json({
      success: true,
      topics,
      videos,
    });
  } catch (error: any) {
    console.error('YouTube recommendation error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query');

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    const { searchYouTubeVideos } = await import('@/lib/youtube');
    const videos = await searchYouTubeVideos(query, 10);

    return NextResponse.json({
      success: true,
      videos,
    });
  } catch (error: any) {
    console.error('YouTube search error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}