import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { topicId, prompt } = await req.json();

    if (!topicId || !prompt) {
      return NextResponse.json(
        { error: "Topic ID and prompt are required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not defined");
      return NextResponse.json({ error: "Server configuration error: Missing AI API key" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const systemPrompt = `You are an expert educational content creator. Generate flashcards based on the user's requirements. 
    The response should be in JSON format with the following structure:
    {
      "flashcards": [
        {
          "front": "Question or key term",
          "back": "Answer or definition"
        }
      ]
    }
    
    Generate 5-10 flashcards that cover the key concepts of the topic. Each flashcard should have a clear question/term on the front and a concise answer/definition on the back.
    Make sure the content is educational, accurate, and helps with memorization.`;

    const combinedPrompt = `System: ${systemPrompt}\nUser: ${prompt}`;
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(combinedPrompt);
    let content = result.response.text();

    if (!content) {
      return NextResponse.json(
        { error: "Failed to generate flashcards" },
        { status: 500 }
      );
    }

    // **FIX:** Clean the response to remove markdown and other text
    content = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    try {
      const parsedContent = JSON.parse(content);
      return NextResponse.json(parsedContent);
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      // Log the raw content to see what the API is actually returning
      console.error("Raw content from API:", content);
      return NextResponse.json(
        { error: "Failed to parse generated flashcards" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error generating flashcards:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}