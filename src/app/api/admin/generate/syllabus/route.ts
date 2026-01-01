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

    const { examId, prompt } = await req.json()

    if (!examId || !prompt) {
      return NextResponse.json({ error: "Exam ID and prompt are required" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY is not defined");
      return NextResponse.json({ error: "Server configuration error: Missing AI API key" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const systemPrompt = `You are an expert educational content creator. Generate a comprehensive exam syllabus based on the user's requirements. 
    The response should be in JSON format with the following structure:
    {
      "title": "Exam Title",
      "description": "Brief description of the exam",
      "lessons": [
        {
          "title": "Lesson Title",
          "topics": [
            {
              "title": "Topic Title",
              "description": "Brief topic description"
            }
          ]
        }
      ]
    }
    
    Generate 3-5 lessons, each with 3-5 topics. Make sure the content is educational, well-structured, and covers the subject comprehensively.
    Return ONLY the JSON object without any markdown formatting or code blocks.`

    const combinedPrompt = `System: ${systemPrompt}\nUser: ${prompt}`;
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(combinedPrompt);
    let content = result.response.text();

    if (!content) {
      return NextResponse.json({ error: "Failed to generate content" }, { status: 500 })
    }

    // Clean up the content - remove markdown code blocks if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

    try {
      const parsedContent = JSON.parse(content)
      return NextResponse.json(parsedContent)
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError)
      console.error("Raw content:", content)
      return NextResponse.json({ error: "Failed to parse generated content" }, { status: 500 })
    }

  } catch (error) {
    console.error("Error generating syllabus:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}