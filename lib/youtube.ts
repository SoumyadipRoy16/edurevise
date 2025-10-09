export async function searchYouTubeVideos(query: string, maxResults: number = 5) {
  const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
  
  if (!YOUTUBE_API_KEY) {
    console.warn('YouTube API key not found');
    return [];
  }

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}&videoCategoryId=27` // Education category
    );

    if (!response.ok) {
      throw new Error('YouTube API request failed');
    }

    const data = await response.json();

    return data.items.map((item: any) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.medium.url,
      channelTitle: item.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    }));
  } catch (error) {
    console.error('YouTube search error:', error);
    return [];
  }
}

export async function getRecommendedVideos(topics: string[]) {
  const allVideos = [];

  for (const topic of topics.slice(0, 3)) {
    const videos = await searchYouTubeVideos(topic, 2);
    // Map to expected format
    interface YouTubeVideo {
      videoId: string;
      title: string;
      thumbnail: string;
      channelTitle: string;
    }

    interface FormattedVideo {
      youtubeId: string;
      title: string;
      thumbnailUrl: string;
      channelTitle: string;
    }

    const formattedVideos: FormattedVideo[] = videos.map((video: YouTubeVideo) => ({
      youtubeId: video.videoId,
      title: video.title,
      thumbnailUrl: video.thumbnail,
      channelTitle: video.channelTitle
    }));
    allVideos.push(...formattedVideos);
  }

  return allVideos;
}