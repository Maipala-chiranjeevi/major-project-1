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

    const systemPrompt = `You are an expert educational content creator. Generate multiple choice questions (MCQs) based on the user's requirements. 
    The response should be in JSON format with the following structure:
    {
      "mcqs": [
        {
          "question": "Question text",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": 0,
          "explanation": "Explanation of why the correct answer is right"
        }
      ]
    }
    
    Generate 5-10 MCQs that test understanding of the topic. Each question should have 4 options, with only one correct answer.
    The correctAnswer field should be the index (0-based) of the correct option.
    Include a brief explanation for each question to help with learning.
    Make sure the questions are clear, unambiguous, and test different aspects of the topic.`;

    const combinedPrompt = `System: ${systemPrompt}\nUser: ${prompt}`;
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(combinedPrompt);
    let content = result.response.text();

    if (!content) {
      return NextResponse.json(
        { error: "Failed to generate MCQs" },
        { status: 500 }
      );
    }

    // This line is crucial for fixing the JSON parsing error
    content = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    try {
      const parsedContent = JSON.parse(content);
      return NextResponse.json(parsedContent);
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      return NextResponse.json(
        { error: "Failed to parse generated MCQs" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error generating MCQs:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}