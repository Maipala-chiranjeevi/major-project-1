import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Search query is required" }, { status: 400 });
    }

    // FIX: Use the actual YouTube Data API and filter for longer videos
    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
    const url = `https://www.googleapis.com/youtube/v3/search?key=${YOUTUBE_API_KEY}&q=${encodeURIComponent(query)}&part=snippet,id&type=video&videoDuration=long&maxResults=10`;

    const youtubeResponse = await fetch(url);
    
    if (!youtubeResponse.ok) {
      console.error("YouTube API error:", youtubeResponse.statusText);
      return NextResponse.json({ error: "Failed to search YouTube videos" }, { status: youtubeResponse.status });
    }
    
    const youtubeData = await youtubeResponse.json();
    
    // Extracting video details from the YouTube API response
    const videos = youtubeData.items.map((item: any) => ({
      id: { videoId: item.id.videoId },
      snippet: {
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnails: {
          medium: {
            url: item.snippet.thumbnails.high.url, // Use high quality thumbnail
          },
        },
      },
    }));

    return NextResponse.json(videos);
  } catch (error) {
    console.error("Error searching videos:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
