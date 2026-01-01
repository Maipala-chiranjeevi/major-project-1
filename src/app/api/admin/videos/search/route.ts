import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { query, language = "en" } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Search query is required" }, { status: 400 });
    }

    const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

    const enhancedQuery = `${query} full course exam preparation`;

    // ✅ Only allow English or Telugu
    const langFilter = language === "te" ? "te" : "en";

    const searchUrl = `https://www.googleapis.com/youtube/v3/search?` +
      `key=${YOUTUBE_API_KEY}` +
      `&q=${encodeURIComponent(enhancedQuery)}` +
      `&part=snippet` +
      `&type=video` +
      `&videoDuration=long` +
      `&regionCode=IN` +
      `&relevanceLanguage=${langFilter}` +
      `&order=viewCount` +
      `&maxResults=25`;

    const res = await fetch(searchUrl);
    const data = await res.json();

    const videoIds = data.items.map((v: any) => v.id.videoId).join(",");
    if (!videoIds) return NextResponse.json([]);

    const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?` +
      `key=${YOUTUBE_API_KEY}` +
      `&id=${videoIds}` +
      `&part=contentDetails,snippet`;

    const detRes = await fetch(detailsUrl);
    const detData = await detRes.json();

    const blacklist = ["quiz", "short", "topic", "chapter", "mcq"];

    const videos = detData.items
      .filter((item: any) => {
        const title = item.snippet.title.toLowerCase();
        if (blacklist.some(w => title.includes(w))) return false;

        const duration = item.contentDetails.duration;
        const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
        const hours = parseInt(match?.[1] || "0");
        const minutes = parseInt(match?.[2] || "0");
        const totalMinutes = hours * 60 + minutes;

        return totalMinutes >= 120; // ✅ keep videos 2+ hours
      })
      .map((item: any) => ({
        id: { videoId: item.id },
        snippet: {
          title: item.snippet.title,
          description: item.snippet.description,
          thumbnails: {
            medium: {
              url: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url,
            },
          },
          language: langFilter,
        },
      }));

    return NextResponse.json(videos);
  } catch (error) {
    console.error("Error searching videos:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
