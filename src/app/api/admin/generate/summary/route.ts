import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { topicId, prompt } = await req.json()

    if (!topicId || !prompt) {
      return NextResponse.json({ error: "Topic ID and prompt are required" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not defined");
      return NextResponse.json({ error: "Server configuration error: Missing AI API key" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const systemPrompt = `You are an expert educational content creator. Generate a comprehensive summary based on the user's requirements. 
    The summary should be well-structured, informative, and educational. Focus on key concepts, important details, and provide clear explanations.
    The summary should be comprehensive enough to help students understand the topic thoroughly.`

    const combinedPrompt = `System: ${systemPrompt}\nUser: ${prompt}`;
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(combinedPrompt);
    const summary = result.response.text();

    if (!summary) {
      return NextResponse.json({ error: "Failed to generate summary" }, { status: 500 })
    }

    return NextResponse.json({ summary })

  } catch (error) {
    console.error("Error generating summary:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}