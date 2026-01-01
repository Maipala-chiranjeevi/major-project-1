import { PrismaClient } from "@prisma/client";
import * as fs from 'fs';

const db = new PrismaClient({ log: [] });

async function main() {
    const log = (msg: string) => {
        console.log(msg);
        fs.appendFileSync('validation.log', msg + '\n');
    };

    log("Starting Content Validation...");

    const mcqs = await db.mCQ.findMany({
        include: { topic: true }
    });

    log(`Found ${mcqs.length} MCQs.`);

    let errorCount = 0;

    for (const mcq of mcqs) {
        let options: string[] = [];
        try {
            options = JSON.parse(mcq.options);
        } catch (e) {
            console.error(`[ERROR] MCQ ${mcq.id} (Topic: ${mcq.topic.title}): Invalid JSON options.`);
            errorCount++;
            continue;
        }

        if (!Array.isArray(options)) {
            console.error(`[ERROR] MCQ ${mcq.id} (Topic: ${mcq.topic.title}): Options is not an array.`);
            errorCount++;
            continue;
        }

        if (typeof mcq.correctAnswer !== 'number') {
            console.error(`[ERROR] MCQ ${mcq.id} (Topic: ${mcq.topic.title}): correctAnswer is not a number (${typeof mcq.correctAnswer}).`);
            errorCount++;
            continue;
        }

        if (mcq.correctAnswer < 0 || mcq.correctAnswer >= options.length) {
            console.error(`[ERROR] MCQ ${mcq.id} (Topic: ${mcq.topic.title}): correctAnswer index ${mcq.correctAnswer} is out of bounds (options length: ${options.length}).`);
            errorCount++;
        }
    }

    if (errorCount === 0) {
        console.log("SUCCESS: All MCQs are valid.");
    } else {
        console.log(`FAILURE: Found ${errorCount} invalid MCQs.`);
    }
}

main().catch(console.error);
