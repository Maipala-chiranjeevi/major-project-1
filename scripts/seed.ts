import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

async function seed() {
  try {
    console.log('Seeding database...')

    // Create admin user
    const adminUser = await db.user.upsert({
      where: { email: 'admin@test.com' },
      update: {},
      create: {
        email: 'admin@test.com',
        name: 'Admin User',
        role: 'ADMIN',
      },
    })

    // Create regular user
    const regularUser = await db.user.upsert({
      where: { email: 'user@test.com' },
      update: {},
      create: {
        email: 'user@test.com',
        name: 'Regular User',
        role: 'USER',
      },
    })

    // Create sample exam
    const exam = await db.exam.upsert({
      where: { id: 'exam-1' },
      update: {},
      create: {
        id: 'exam-1',
        title: 'Web Development Fundamentals',
        description: 'Comprehensive exam covering HTML, CSS, JavaScript, and React',
      },
    })

    // Create lessons for the exam
    const lesson1 = await db.lesson.upsert({
      where: { id: 'lesson-1' },
      update: {},
      create: {
        id: 'lesson-1',
        title: 'HTML & CSS Basics',
        examId: exam.id,
        position: 1,
      },
    })

    const lesson2 = await db.lesson.upsert({
      where: { id: 'lesson-2' },
      update: {},
      create: {
        id: 'lesson-2',
        title: 'JavaScript Fundamentals',
        examId: exam.id,
        position: 2,
      },
    })

    // Create topics for lessons
    const topic1 = await db.topic.upsert({
      where: { id: 'topic-1' },
      update: {},
      create: {
        id: 'topic-1',
        title: 'HTML Structure and Semantics',
        lessonId: lesson1.id,
        position: 1,
      },
    })

    const topic2 = await db.topic.upsert({
      where: { id: 'topic-2' },
      update: {},
      create: {
        id: 'topic-2',
        title: 'CSS Styling and Layout',
        lessonId: lesson1.id,
        position: 2,
      },
    })

    const topic3 = await db.topic.upsert({
      where: { id: 'topic-3' },
      update: {},
      create: {
        id: 'topic-3',
        title: 'JavaScript Variables and Functions',
        lessonId: lesson2.id,
        position: 1,
      },
    })

    // Create sample content for topic1
    await db.summary.upsert({
      where: { topicId: topic1.id },
      update: {},
      create: {
        topicId: topic1.id,
        content: `HTML (HyperText Markup Language) is the standard markup language for creating web pages. It provides the structure and semantics of web content.

Key concepts:
- HTML elements are the building blocks of HTML pages
- Elements are represented by tags
- Document structure includes <!DOCTYPE html>, <html>, <head>, and <body>
- Semantic HTML improves accessibility and SEO
- Common elements include headings, paragraphs, links, images, and lists

Best practices:
- Use semantic elements like <header>, <nav>, <main>, <article>, <section>, <footer>
- Ensure proper nesting of elements
- Use alt attributes for images
- Validate your HTML code`,
      },
    })

    await db.flashcard.createMany({
      data: [
        {
          topicId: topic1.id,
          front: 'What does HTML stand for?',
          back: 'HyperText Markup Language',
          position: 1,
        },
        {
          topicId: topic1.id,
          front: 'What is the purpose of the <!DOCTYPE html> declaration?',
          back: 'It tells the browser that the document is an HTML5 document',
          position: 2,
        },
        {
          topicId: topic1.id,
          front: 'What is a semantic HTML element?',
          back: 'An element that clearly describes its meaning to both the browser and developer',
          position: 3,
        },
      ],
    })

    await db.mCQ.createMany({
      data: [
        {
          topicId: topic1.id,
          question: 'Which HTML tag is used to create a heading?',
          options: '["<head>", "<h1>", "<header>", "<heading>"]',
          correctAnswer: 1,
          explanation: 'The <h1> to <h6> tags are used to create headings in HTML',
          difficulty: 1,
        },
        {
          topicId: topic1.id,
          question: 'What is the correct way to create a link in HTML?',
          options: '["<link href="url">Link</link>", "<a href="url">Link</a>", "<url>Link</url>", "<href>Link</href>"]',
          correctAnswer: 1,
          explanation: 'The <a> tag with href attribute is used to create links',
          difficulty: 1,
        },
        {
          topicId: topic1.id,
          question: 'Which attribute is used to provide alternative text for images?',
          options: '["title", "alt", "text", "description"]',
          correctAnswer: 1,
          explanation: 'The alt attribute provides alternative text for images, important for accessibility',
          difficulty: 2,
        },
      ],
    })

    // Enroll users in the exam
    await db.userExam.createMany({
      data: [
        {
          userId: adminUser.id,
          examId: exam.id,
        },
        {
          userId: regularUser.id,
          examId: exam.id,
        },
      ],
    })

    console.log('Database seeded successfully!')
    console.log('Test users:')
    console.log('Admin: admin@test.com / password')
    console.log('User: user@test.com / password')

  } catch (error) {
    console.error('Error seeding database:', error)
  } finally {
    await db.$disconnect()
  }
}

seed()