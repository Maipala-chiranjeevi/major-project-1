// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "next-auth";
// import { authOptions } from "@/lib/auth";
// import OpenAI from "openai";

// export async function POST(req: NextRequest) {
//   try {
//     const session = await getServerSession(authOptions);

//     if (!session || session.user?.role !== "ADMIN") {
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     }

//     const { examId, prompt } = await req.json();

//     if (!examId || !prompt) {
//       return NextResponse.json({ error: "Exam ID and prompt are required" }, { status: 400 });
//     }

//     // Initialize OpenAI with your API key
//     const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

//     const systemPrompt = `You are an expert educational content creator. Generate a comprehensive exam syllabus based on the user's requirements. 
//     The response should be in JSON format with the following structure:
//     {
//       "title": "Exam Title",
//       "description": "Brief description of the exam",
//       "lessons": [
//         {
//           "title": "Lesson Title",
//           "topics": [
//             {
//               "title": "Topic Title",
//               "description": "Brief topic description"
//             }
//           ]
//         }
//       ]
//     }

//     Generate 3-5 lessons, each with 3-5 topics. Make sure the content is educational, well-structured, and covers the subject comprehensively.
//     Return ONLY the JSON object without any markdown formatting or code blocks.`;

//     // Send prompt to fine-tuned OpenAI model
//     const response = await openai.chat.completions.create({
//       model: process.env.FINE_TUNED_MODEL_NAME!, // e.g., "ft:gpt-4o-mini:your-org:syllabus-gen:2025-10-23"
//       messages: [
//         { role: "system", content: systemPrompt },
//         { role: "user", content: prompt }
//       ],
//       temperature: 0.7
//     });

//     let content = response.choices[0].message?.content || "";

//     // Clean up any accidental markdown/code blocks
//     content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

//     try {
//       const parsedContent = JSON.parse(content);
//       return NextResponse.json(parsedContent);
//     } catch (parseError) {
//       console.error("Error parsing AI response:", parseError);
//       console.error("Raw content:", content);
//       return NextResponse.json({ error: "Failed to parse generated content" }, { status: 500 });
//     }

//   } catch (error) {
//     console.error("Error generating syllabus:", error);
//     return NextResponse.json({ error: "Internal server error" }, { status: 500 });
//   }
// }
