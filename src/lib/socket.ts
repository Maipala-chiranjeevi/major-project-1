import { Server } from 'socket.io';

interface NotificationData {
  type: 'quiz_completed' | 'exam_enrolled' | 'achievement_unlocked' | 'system_message';
  title: string;
  message: string;
  userId?: string;
  data?: any;
}

export const setupSocket = (io: Server) => {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Join user-specific room if userId is provided
    socket.on('join-user-room', (userId: string) => {
      socket.join(`user-${userId}`);
      console.log(`User ${userId} joined their room`);
    });

    // Handle notifications
    socket.on('send-notification', (notification: NotificationData) => {
      console.log('Notification received:', notification);
      
      // Broadcast to specific user if userId is provided, otherwise broadcast to all
      if (notification.userId) {
        io.to(`user-${notification.userId}`).emit('notification', {
          ...notification,
          timestamp: new Date().toISOString(),
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      } else {
        io.emit('notification', {
          ...notification,
          timestamp: new Date().toISOString(),
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      }
    });

    // Handle quiz completion notifications
    socket.on('quiz-completed', (data: { userId: string; topicId: string; score: number }) => {
      const notification: NotificationData = {
        type: 'quiz_completed',
        title: 'Quiz Completed!',
        message: `You scored ${data.score}% on your quiz!`,
        userId: data.userId,
        data: { topicId: data.topicId, score: data.score }
      };
      
      io.to(`user-${data.userId}`).emit('notification', {
        ...notification,
        timestamp: new Date().toISOString(),
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      });
    });

    // Handle exam enrollment notifications
    socket.on('exam-enrolled', (data: { userId: string; examId: string; examTitle: string }) => {
      const notification: NotificationData = {
        type: 'exam_enrolled',
        title: 'New Exam Enrolled!',
        message: `You have been enrolled in ${data.examTitle}`,
        userId: data.userId,
        data: { examId: data.examId }
      };
      
      io.to(`user-${data.userId}`).emit('notification', {
        ...notification,
        timestamp: new Date().toISOString(),
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      });
    });

    // Handle achievement notifications
    socket.on('achievement-unlocked', (data: { userId: string; achievement: string; description: string }) => {
      const notification: NotificationData = {
        type: 'achievement_unlocked',
        title: 'Achievement Unlocked!',
        message: `${data.achievement}: ${data.description}`,
        userId: data.userId,
        data: { achievement: data.achievement }
      };
      
      io.to(`user-${data.userId}`).emit('notification', {
        ...notification,
        timestamp: new Date().toISOString(),
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      });
    });

    // Handle system messages
    socket.on('system-message', (data: { message: string; targetUsers?: string[] }) => {
      const notification: NotificationData = {
        type: 'system_message',
        title: 'System Message',
        message: data.message
      };
      
      if (data.targetUsers && data.targetUsers.length > 0) {
        // Send to specific users
        data.targetUsers.forEach(userId => {
          io.to(`user-${userId}`).emit('notification', {
            ...notification,
            timestamp: new Date().toISOString(),
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          });
        });
      } else {
        // Broadcast to all users
        io.emit('notification', {
          ...notification,
          timestamp: new Date().toISOString(),
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
      }
    });

    // Handle messages (legacy support)
    socket.on('message', (msg: { text: string; senderId: string }) => {
      socket.emit('message', {
        text: `Echo: ${msg.text}`,
        senderId: 'system',
        timestamp: new Date().toISOString(),
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });

    // Send welcome message
    socket.emit('message', {
      text: 'Welcome to Real-time Notification Server!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });
};

// Helper function to send notifications from server-side
export const sendNotification = (io: Server, notification: NotificationData) => {
  if (notification.userId) {
    io.to(`user-${notification.userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString(),
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    });
  } else {
    io.emit('notification', {
      ...notification,
      timestamp: new Date().toISOString(),
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    });
  }
};