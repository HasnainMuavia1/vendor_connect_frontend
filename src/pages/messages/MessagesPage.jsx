import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../store/authStore'
import { 
  PaperAirplaneIcon,
  PaperClipIcon,
  FaceSmileIcon,
  MagnifyingGlassIcon,
  EllipsisVerticalIcon,
  PhotoIcon,
  DocumentIcon,
  XMarkIcon,
  CheckIcon
} from '@heroicons/react/24/outline'

import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { messageAPI } from '../../services/api'
import websocketService from '../../services/websocket'
import toast from 'react-hot-toast'

const MessagesPage = () => {
  const [selectedChat, setSelectedChat] = useState(null)
  const [messageText, setMessageText] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState(new Set())
  const [onlineUsers, setOnlineUsers] = useState(new Set())
  const [attachments, setAttachments] = useState([])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  // Fetch chats
  const { data: chats, isLoading: chatsLoading } = useQuery({
    queryKey: ['chats', { search: searchTerm }],
    queryFn: () => messageAPI.getChats({ search: searchTerm }),
    staleTime: 2 * 60 * 1000,
  })

  // Fetch messages for selected chat
  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', selectedChat?._id],
    queryFn: () => selectedChat ? messageAPI.getChatMessages(selectedChat._id) : null,
    enabled: !!selectedChat,
    staleTime: 30 * 1000, // 30 seconds
  })

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (messageData) => messageAPI.sendMessage(messageData),
    onSuccess: (data) => {
      setMessageText('')
      setAttachments([])
      queryClient.invalidateQueries(['messages', selectedChat._id])
      queryClient.invalidateQueries(['chats'])
      
      // Send via WebSocket for real-time delivery
      websocketService.sendMessage({
        chatId: selectedChat._id,
        content: data.data.content,
        attachments: data.data.attachments
      })
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to send message')
    }
  })

  // Upload attachment mutation
  const uploadAttachmentMutation = useMutation({
    mutationFn: (formData) => messageAPI.uploadAttachment(formData),
    onSuccess: (data) => {
      setAttachments(prev => [...prev, data.data])
    },
    onError: (_error) => {
      toast.error('Failed to upload attachment')
    }
  })

  // WebSocket setup
  useEffect(() => {
    if (user?.token) {
      websocketService.connect(user.token).catch(console.error)
    }

    // WebSocket event listeners
    const handleNewMessage = (data) => {
      queryClient.invalidateQueries(['messages', data.chatId])
      queryClient.invalidateQueries(['chats'])
    }

    const handleTypingStart = (data) => {
      if (data.userId !== user._id) {
        setTypingUsers(prev => new Set([...prev, data.userId]))
      }
    }

    const handleTypingStop = (data) => {
      setTypingUsers(prev => {
        const newSet = new Set(prev)
        newSet.delete(data.userId)
        return newSet
      })
    }

    const handleUserOnline = (data) => {
      setOnlineUsers(prev => new Set([...prev, data.userId]))
    }

    const handleUserOffline = (data) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev)
        newSet.delete(data.userId)
        return newSet
      })
    }

    websocketService.on('new_message', handleNewMessage)
    websocketService.on('typing_start', handleTypingStart)
    websocketService.on('typing_stop', handleTypingStop)
    websocketService.on('user_online', handleUserOnline)
    websocketService.on('user_offline', handleUserOffline)

    return () => {
      websocketService.off('new_message', handleNewMessage)
      websocketService.off('typing_start', handleTypingStart)
      websocketService.off('typing_stop', handleTypingStop)
      websocketService.off('user_online', handleUserOnline)
      websocketService.off('user_offline', handleUserOffline)
    }
  }, [user, queryClient])

  // Join/leave chat rooms
  useEffect(() => {
    if (selectedChat) {
      websocketService.joinChat(selectedChat._id)
      return () => {
        websocketService.leaveChat(selectedChat._id)
      }
    }
  }, [selectedChat])

  // Auto-scroll to bottom
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!messageText.trim() && attachments.length === 0) return
    if (!selectedChat) return

    const messageData = {
      chatId: selectedChat._id,
      content: messageText.trim(),
      attachments: attachments.map(att => att._id)
    }

    sendMessageMutation.mutate(messageData)
  }

  const handleTyping = (e) => {
    setMessageText(e.target.value)
    
    if (!isTyping && selectedChat) {
      setIsTyping(true)
      websocketService.startTyping(selectedChat._id)
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      if (selectedChat) {
        websocketService.stopTyping(selectedChat._id)
      }
    }, 1000)
  }

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files)
    files.forEach(file => {
      const formData = new FormData()
      formData.append('attachment', file)
      uploadAttachmentMutation.mutate(formData)
    })
  }

  const removeAttachment = (attachmentId) => {
    setAttachments(prev => prev.filter(att => att._id !== attachmentId))
  }

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (timestamp) => {
    const date = new Date(timestamp)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString()
    }
  }

  const getMessageStatus = (message) => {
    if (message.senderId === user._id) {
      if (message.readBy?.length > 1) {
        return <CheckIcon className="h-4 w-4 text-blue-500" />
      } else {
        return <CheckIcon className="h-4 w-4 text-gray-400" />
      }
    }
    return null
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-white rounded-xl shadow-soft border border-gray-200 overflow-hidden">
      {/* Chat List Sidebar */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        {/* Search */}
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              className="input pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {chatsLoading ? (
            <div className="flex items-center justify-center h-32">
              <LoadingSpinner size="md" />
            </div>
          ) : chats?.data?.data?.length > 0 ? (
            chats.data.data.map((chat) => {
              const otherParticipant = chat.participants.find(p => p._id !== user._id)
              const isOnline = onlineUsers.has(otherParticipant?._id)
              const isSelected = selectedChat?._id === chat._id
              
              return (
                <div
                  key={chat._id}
                  onClick={() => setSelectedChat(chat)}
                  className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                    isSelected ? 'bg-primary-50 border-primary-200' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      {otherParticipant?.profileImage ? (
                        <img
                          src={otherParticipant.profileImage}
                          alt={otherParticipant.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-600">
                            {otherParticipant?.name?.charAt(0)}
                          </span>
                        </div>
                      )}
                      {isOnline && (
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-gray-900 truncate">
                          {otherParticipant?.name}
                        </h3>
                        <span className="text-xs text-gray-500">
                          {chat.lastMessage && formatTime(chat.lastMessage.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-600 truncate">
                          {chat.lastMessage?.content || 'No messages yet'}
                        </p>
                        {chat.unreadCount > 0 && (
                          <span className="bg-primary-600 text-white text-xs rounded-full px-2 py-1 min-w-[1.25rem] text-center">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">No conversations yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {(() => {
                    const otherParticipant = selectedChat.participants.find(p => p._id !== user._id)
                    const isOnline = onlineUsers.has(otherParticipant?._id)
                    
                    return (
                      <>
                        <div className="relative">
                          {otherParticipant?.profileImage ? (
                            <img
                              src={otherParticipant.profileImage}
                              alt={otherParticipant.name}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-gray-600">
                                {otherParticipant?.name?.charAt(0)}
                              </span>
                            </div>
                          )}
                          {isOnline && (
                            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
                          )}
                        </div>
                        <div>
                          <h2 className="font-semibold text-gray-900">{otherParticipant?.name}</h2>
                          <p className="text-sm text-gray-500">
                            {isOnline ? 'Online' : 'Offline'}
                          </p>
                        </div>
                      </>
                    )
                  })()}
                </div>
                <button className="p-2 hover:bg-gray-100 rounded-lg">
                  <EllipsisVerticalIcon className="h-5 w-5 text-gray-500" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messagesLoading ? (
                <div className="flex items-center justify-center h-32">
                  <LoadingSpinner size="md" text="Loading messages..." />
                </div>
              ) : messages?.data?.data?.length > 0 ? (
                messages.data.data.map((message, index) => {
                  const isOwnMessage = message.senderId === user._id
                  const showDate = index === 0 || 
                    formatDate(message.createdAt) !== formatDate(messages.data.data[index - 1].createdAt)
                  
                  return (
                    <div key={message._id}>
                      {showDate && (
                        <div className="text-center my-4">
                          <span className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
                            {formatDate(message.createdAt)}
                          </span>
                        </div>
                      )}
                      <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          isOwnMessage 
                            ? 'bg-primary-600 text-white' 
                            : 'bg-gray-100 text-gray-900'
                        }`}>
                          {message.content && (
                            <p className="text-sm">{message.content}</p>
                          )}
                          {message.attachments?.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment) => (
                                <div key={attachment._id} className="flex items-center space-x-2">
                                  {attachment.type?.startsWith('image/') ? (
                                    <PhotoIcon className="h-4 w-4" />
                                  ) : (
                                    <DocumentIcon className="h-4 w-4" />
                                  )}
                                  <a 
                                    href={attachment.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-sm underline"
                                  >
                                    {attachment.filename}
                                  </a>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className={`flex items-center justify-between mt-1 text-xs ${
                            isOwnMessage ? 'text-primary-100' : 'text-gray-500'
                          }`}>
                            <span>{formatTime(message.createdAt)}</span>
                            {getMessageStatus(message)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">No messages yet. Start the conversation!</p>
                </div>
              )}
              
              {/* Typing indicator */}
              {typingUsers.size > 0 && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-2 rounded-lg">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
                <div className="flex flex-wrap gap-2">
                  {attachments.map((attachment) => (
                    <div key={attachment._id} className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border">
                      {attachment.type?.startsWith('image/') ? (
                        <PhotoIcon className="h-4 w-4 text-gray-500" />
                      ) : (
                        <DocumentIcon className="h-4 w-4 text-gray-500" />
                      )}
                      <span className="text-sm text-gray-700">{attachment.filename}</span>
                      <button
                        onClick={() => removeAttachment(attachment._id)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <form onSubmit={handleSendMessage} className="flex items-end space-x-2">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                    >
                      <PaperClipIcon className="h-5 w-5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <div className="flex-1 relative">
                      <textarea
                        value={messageText}
                        onChange={handleTyping}
                        placeholder="Type a message..."
                        className="input resize-none pr-12"
                        rows={1}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleSendMessage(e)
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        <FaceSmileIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={(!messageText.trim() && attachments.length === 0) || sendMessageMutation.isLoading}
                  className="btn-primary p-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendMessageMutation.isLoading ? (
                    <LoadingSpinner size="sm" color="white" />
                  ) : (
                    <PaperAirplaneIcon className="h-5 w-5" />
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                <svg fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a conversation</h3>
              <p className="text-gray-500">Choose a conversation from the sidebar to start messaging.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MessagesPage
