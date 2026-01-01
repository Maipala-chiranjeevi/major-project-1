
import { PrismaClient } from "@prisma/client";
import * as fs from 'fs';

const db = new PrismaClient({ log: [] });

async function main() {
    const log = (msg: string) => {
        console.log(msg);
        fs.appendFileSync('validation.log', msg + '\n');
    };

    log("Starting Progress Debug...");

    // 1. Get a user (assuming first user)
    const user = await db.user.findFirst({
        include: { quizAttempts: true }
    });

    if (!user) {
        log("No user found.");
        return;
    }

    log(`Debugging for User: ${user.email} (${user.id})`);

    // 2. Fetch User Exams (mimicking API)
    const userExams = await db.userExam.findMany({
        where: {
            userId: user.id
        },
        include: {
            exam: {
                include: {
                    lessons: {
                        include: {
                            _count: {
                                select: {
                                    topics: true
                                }
                            }
                        }
                    }
                }
            }
        }
    });

    log(`Found ${userExams.length} enrolled exams.`);

    // 3. Fetch User Progress (mimicking API)
    const userProgress = await db.userProgress.findMany({
        where: {
            userId: user.id
        },
        include: {
            topic: {
                include: {
                    lesson: {
                        include: {
                            exam: true
                        }
                    }
                }
            }
        }
    });

    log(`Found ${userProgress.length} progress records.`);

    // 4. Calculate Progress per Exam
    for (const uExam of userExams) {
        const examId = uExam.exam.id;
        const examTitle = uExam.exam.title;

        // Calculate Total Topics
        const totalTopics = uExam.exam.lessons.reduce((sum, lesson) => {
            // Prisma returns _count object
            // @ts-ignore
            return sum + (lesson._count?.topics || 0);
        }, 0);

        log(`Exam: ${examTitle} (${examId})`);
        log(`  - Total Topics (DB): ${totalTopics}`);

        // Calculate Completed Topics
        const completedTopics = userProgress.filter(p => {
            const match = p.topic.lesson.exam.id === examId;
            return match && p.isCompleted;
        }).length;

        log(`  - Completed Topics (User): ${completedTopics}`);

        // Progress
        if (totalTopics === 0) {
            log(`  - Progress: 0% (No topics)`);
        } else {
            const percentage = Math.round((completedTopics / totalTopics) * 100);
            log(`  - Progress: ${percentage}%`);
        }
    }
}

main().catch(console.error);
