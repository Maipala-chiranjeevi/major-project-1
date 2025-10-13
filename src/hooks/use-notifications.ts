"use client"

import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSession } from 'next-auth/react'

interface Notification {
  id: string
  type: 'quiz_completed' | 'exam_enrolled' | 'achievement_unlocked' | 'system_message'
  title: string
  message: string
  timestamp: string
  data?: any
  read: boolean
}

export const useNotifications = () => {
  const { data: session } = useSession()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (session?.user?.id) {
      // Initialize socket connection
      socketRef.current = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000', {
        transports: ['websocket', 'polling']
      })

      const socket = socketRef.current

      // Connect to socket
      socket.on('connect', () => {
        console.log('Connected to notification server')
        setIsConnected(true)
        
        // Join user-specific room
        socket.emit('join-user-room', session.user.id)
      })

      socket.on('disconnect', () => {
        console.log('Disconnected from notification server')
        setIsConnected(false)
      })

      // Listen for notifications
      socket.on('notification', (notification: Omit<Notification, 'read'>) => {
        setNotifications(prev => [{
          ...notification,
          read: false
        }, ...prev])
      })

      // Listen for welcome message
      socket.on('message', (msg: { text: string; senderId: string; timestamp: string }) => {
        console.log('Socket message:', msg)
      })

      // Cleanup on unmount
      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect()
          socketRef.current = null
        }
      }
    }
  }, [session])

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    )
  }

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    )
  }

  const removeNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== notificationId))
  }

  const clearAllNotifications = () => {
    setNotifications([])
  }

  const sendNotification = (notification: {
    type: 'quiz_completed' | 'exam_enrolled' | 'achievement_unlocked' | 'system_message'
    title: string
    message: string
    userId?: string
    data?: any
  }) => {
    if (socketRef.current) {
      socketRef.current.emit('send-notification', notification)
    }
  }

  const sendQuizCompletion = (data: { topicId: string; score: number }) => {
    if (socketRef.current && session?.user?.id) {
      socketRef.current.emit('quiz-completed', {
        userId: session.user.id,
        ...data
      })
    }
  }

  const sendExamEnrollment = (data: { examId: string; examTitle: string }) => {
    if (socketRef.current && session?.user?.id) {
      socketRef.current.emit('exam-enrolled', {
        userId: session.user.id,
        ...data
      })
    }
  }

  const sendAchievement = (data: { achievement: string; description: string }) => {
    if (socketRef.current && session?.user?.id) {
      socketRef.current.emit('achievement-unlocked', {
        userId: session.user.id,
        ...data
      })
    }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  return {
    notifications,
    isConnected,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications,
    sendNotification,
    sendQuizCompletion,
    sendExamEnrollment,
    sendAchievement
  }
}