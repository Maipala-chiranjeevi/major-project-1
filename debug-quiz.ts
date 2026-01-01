import { PrismaClient } from "@prisma/client";

const db = new PrismaClient({ log: [] });

async function main() {
    console.log("Starting debug simulation...");

    // 1. Setup Data
    const exam = await db.exam.create({
        data: { title: "Debug Exam", description: "Test" }
    });
    const lesson = await db.lesson.create({
        data: { title: "Debug Lesson", examId: exam.id, position: 1 }
    });
    const topic = await db.topic.create({
        data: { title: "Debug Topic", lessonId: lesson.id, position: 1 }
    });

    // Create an MCQ where Index 0 is correct
    const mcq = await db.mCQ.create({
        data: {
            topicId: topic.id,
            question: "What is 1+1?",
            options: JSON.stringify(["2", "3", "4", "5"]),
            correctAnswer: 0,
            difficulty: 1
        }
    });

    console.log("Created Topic:", topic.id);
    console.log("Created MCQ:", mcq.id, "Correct Answer:", mcq.correctAnswer);

    // 2. Simulate User Submission (Correct Answer)
    // We need a dummy user for this. Let's create one or use existing.
    // We'll create a dummy user to be safe.
    const user = await db.user.create({
        data: {
            email: `debug-${Date.now()}@example.com`,
            id: `debug-user-${Date.now()}`
        }
    });

    const responses = {
        [mcq.id]: 0 // Correct answer
    };

    // 3. Logic Simulation ( mimicking the POST API logic )
    // We can't call the API directly via fetch easily without running server, 
    // so we'll copy the LOGIC here to see if it works with Prisma.

    console.log("Simulating Submission...");

    // Scoring
    let correctAnswers = 0;
    // Assume we fetched topic and mcqs
    const fetchedMcqs = await db.mCQ.findMany({ where: { topicId: topic.id } });

    fetchedMcqs.forEach(q => {
        const selected = responses[q.id];
        console.log(`Question ${q.id}: Selected ${selected}, Correct ${q.correctAnswer}`);
        if (selected === q.correctAnswer) {
            correctAnswers++;
        }
    });

    const score = Math.round((correctAnswers / fetchedMcqs.length) * 100);
    console.log("Calculated Score:", score); // Should be 100

    const isCompleted = score >= 70;

    // DB Updates
    await db.$transaction(async (tx) => {
        await tx.quizAttempt.create({
            data: {
                userId: user.id,
                topicId: topic.id,
                score,
                answers: JSON.stringify(responses),
                completed: true
            }
        });

        await tx.userProgress.create({
            data: {
                userId: user.id,
                topicId: topic.id,
                isCompleted,
                bestScore: score,
                attempts: 1,
                completedAt: new Date()
            }
        });
    });

    // 4. Verify Progress
    const progress = await db.userProgress.findUnique({
        where: {
            userId_topicId: {
                userId: user.id,
                topicId: topic.id
            }
        }
    });

    console.log("User Progress:", progress);

    if (progress?.isCompleted && progress.bestScore === 100 && progress.attempts === 1) {
        console.log("SUCCESS: Logic is sound.");
    } else {
        console.error("FAILURE: Progress not updated correctly.");
    }

    // Cleanup
    await db.userProgress.deleteMany({ where: { userId: user.id } });
    await db.quizAttempt.deleteMany({ where: { userId: user.id } });
    await db.mCQ.deleteMany({ where: { topicId: topic.id } });
    await db.topic.delete({ where: { id: topic.id } });
    await db.lesson.delete({ where: { id: lesson.id } });
    await db.exam.delete({ where: { id: exam.id } });
    await db.user.delete({ where: { id: user.id } });
}

main().catch(console.error);
