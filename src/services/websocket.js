import { io } from 'socket.io-client'
import toast from 'react-hot-toast'

class WebSocketService {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 1000
    this.listeners = new Map()
  }

  connect(token) {
    if (this.socket && this.isConnected) {
      return Promise.resolve()
    }

    return new Promise((resolve, reject) => {
      try {
        this.socket = io(window.location.origin, {
          auth: {
            token: token
          },
          transports: ['websocket', 'polling'],
          timeout: 10000,
          forceNew: true
        })

        this.socket.on('connect', () => {
          console.log('WebSocket connected')
          this.isConnected = true
          this.reconnectAttempts = 0
          resolve()
        })

        this.socket.on('disconnect', (reason) => {
          console.log('WebSocket disconnected:', reason)
          this.isConnected = false
          
          if (reason === 'io server disconnect') {
            // Server initiated disconnect, try to reconnect
            this.handleReconnect()
          }
        })

        this.socket.on('connect_error', (error) => {
          console.error('WebSocket connection error:', error)
          this.isConnected = false
          
          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.handleReconnect()
          } else {
            reject(error)
          }
        })

        // Message events
        this.socket.on('new_message', (data) => {
          this.emit('new_message', data)
          
          // Show notification if not in the current chat
          if (data.chatId !== this.currentChatId) {
            toast.success(`New message from ${data.senderName}`)
          }
        })

        this.socket.on('message_updated', (data) => {
          this.emit('message_updated', data)
        })

        this.socket.on('message_deleted', (data) => {
          this.emit('message_deleted', data)
        })

        this.socket.on('message_reaction', (data) => {
          this.emit('message_reaction', data)
        })

        this.socket.on('typing_start', (data) => {
          this.emit('typing_start', data)
        })

        this.socket.on('typing_stop', (data) => {
          this.emit('typing_stop', data)
        })

        this.socket.on('user_online', (data) => {
          this.emit('user_online', data)
        })

        this.socket.on('user_offline', (data) => {
          this.emit('user_offline', data)
        })

        // Notification events
        this.socket.on('new_notification', (data) => {
          this.emit('new_notification', data)
          toast.info(data.title)
        })

        // Order events
        this.socket.on('order_status_updated', (data) => {
          this.emit('order_status_updated', data)
          toast.success(`Order #${data.orderId.slice(-6)} status updated to ${data.status}`)
        })

        // Vendor suggestion events
        this.socket.on('vendor_suggested', (data) => {
          this.emit('vendor_suggested', data)
          toast.info('New vendor suggestion received')
        })

        this.socket.on('suggestion_responded', (data) => {
          this.emit('suggestion_responded', data)
          toast.success(`Suggestion ${data.status}`)
        })

      } catch (error) {
        console.error('WebSocket setup error:', error)
        reject(error)
      }
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.isConnected = false
      this.listeners.clear()
    }
  }

  handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached')
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`)
    
    setTimeout(() => {
      if (this.socket) {
        this.socket.connect()
      }
    }, delay)
  }

  // Event listener management
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback)
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error('Error in WebSocket event callback:', error)
        }
      })
    }
  }

  // Chat methods
  joinChat(chatId) {
    if (this.socket && this.isConnected) {
      this.currentChatId = chatId
      this.socket.emit('join_chat', { chatId })
    }
  }

  leaveChat(chatId) {
    if (this.socket && this.isConnected) {
      this.currentChatId = null
      this.socket.emit('leave_chat', { chatId })
    }
  }

  sendMessage(messageData) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send_message', messageData)
    }
  }

  editMessage(messageId, content) {
    if (this.socket && this.isConnected) {
      this.socket.emit('edit_message', { messageId, content })
    }
  }

  deleteMessage(messageId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('delete_message', { messageId })
    }
  }

  addReaction(messageId, emoji) {
    if (this.socket && this.isConnected) {
      this.socket.emit('add_reaction', { messageId, emoji })
    }
  }

  removeReaction(messageId, emoji) {
    if (this.socket && this.isConnected) {
      this.socket.emit('remove_reaction', { messageId, emoji })
    }
  }

  startTyping(chatId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('typing_start', { chatId })
    }
  }

  stopTyping(chatId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('typing_stop', { chatId })
    }
  }

  // Utility methods
  isSocketConnected() {
    return this.socket && this.isConnected
  }

  getConnectionStatus() {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts
    }
  }
}

// Create singleton instance
const websocketService = new WebSocketService()

export default websocketService
