import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  BellIcon,
  CheckIcon,
  XMarkIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  TrashIcon,
  EyeIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { notificationAPI } from '../../services/api'
import websocketService from '../../services/websocket'
import toast from 'react-hot-toast'

const NotificationsPage = () => {
  const [filter, setFilter] = useState('all') // all, unread, read
  const [typeFilter, setTypeFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedNotifications, setSelectedNotifications] = useState([])
  
  const queryClient = useQueryClient()

  const { data: notifications, isLoading, error } = useQuery({
    queryKey: ['notifications', { 
      unread: filter === 'unread' ? true : filter === 'read' ? false : undefined,
      type: typeFilter || undefined,
      search: searchTerm || undefined
    }],
    queryFn: () => notificationAPI.getNotifications({ 
      unread: filter === 'unread' ? true : filter === 'read' ? false : undefined,
      type: typeFilter || undefined,
      search: searchTerm || undefined,
      limit: 50
    }),
    staleTime: 30 * 1000, // 30 seconds
  })

  const { data: unreadCount } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => notificationAPI.getUnreadCount(),
    staleTime: 10 * 1000, // 10 seconds
  })

  const markAsReadMutation = useMutation({
    mutationFn: (notificationId) => notificationAPI.markAsRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications'])
      queryClient.invalidateQueries(['notifications-unread-count'])
    },
    onError: (error) => {
      toast.error('Failed to mark notification as read')
    }
  })

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationAPI.markAllAsRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries(['notifications'])
      queryClient.invalidateQueries(['notifications-unread-count'])
    },
    onError: (error) => {
      toast.error('Failed to mark all notifications as read')
    }
  })

  const deleteNotificationMutation = useMutation({
    mutationFn: (notificationId) => notificationAPI.deleteNotification(notificationId),
    onSuccess: () => {
      toast.success('Notification deleted')
      queryClient.invalidateQueries(['notifications'])
      queryClient.invalidateQueries(['notifications-unread-count'])
    },
    onError: (error) => {
      toast.error('Failed to delete notification')
    }
  })

  // WebSocket setup for real-time notifications
  useEffect(() => {
    const handleNewNotification = (data) => {
      queryClient.invalidateQueries(['notifications'])
      queryClient.invalidateQueries(['notifications-unread-count'])
    }

    websocketService.on('new_notification', handleNewNotification)

    return () => {
      websocketService.off('new_notification', handleNewNotification)
    }
  }, [queryClient])

  const getNotificationIcon = (type, priority) => {
    const iconClasses = `h-5 w-5 ${
      priority === 'high' ? 'text-red-500' :
      priority === 'medium' ? 'text-yellow-500' :
      'text-blue-500'
    }`

    switch (type) {
      case 'order':
        return <CheckCircleIcon className={iconClasses} />
      case 'message':
        return <BellIcon className={iconClasses} />
      case 'vendor_suggestion':
        return <InformationCircleIcon className={iconClasses} />
      case 'system':
        return <ExclamationTriangleIcon className={iconClasses} />
      case 'review':
        return <ExclamationCircleIcon className={iconClasses} />
      default:
        return <BellIcon className={iconClasses} />
    }
  }

  const getNotificationTypeLabel = (type) => {
    switch (type) {
      case 'order': return 'Order'
      case 'message': return 'Message'
      case 'vendor_suggestion': return 'Suggestion'
      case 'system': return 'System'
      case 'review': return 'Review'
      default: return 'Notification'
    }
  }

  const handleMarkAsRead = (notificationId) => {
    markAsReadMutation.mutate(notificationId)
  }

  const handleDelete = (notificationId) => {
    if (confirm('Are you sure you want to delete this notification?')) {
      deleteNotificationMutation.mutate(notificationId)
    }
  }

  const handleBulkAction = (action) => {
    if (selectedNotifications.length === 0) {
      toast.error('Please select notifications first')
      return
    }

    if (action === 'mark_read') {
      selectedNotifications.forEach(id => {
        markAsReadMutation.mutate(id)
      })
      setSelectedNotifications([])
    } else if (action === 'delete') {
      if (confirm(`Are you sure you want to delete ${selectedNotifications.length} notifications?`)) {
        selectedNotifications.forEach(id => {
          deleteNotificationMutation.mutate(id)
        })
        setSelectedNotifications([])
      }
    }
  }

  const toggleSelectAll = () => {
    if (selectedNotifications.length === notifications?.data?.data?.length) {
      setSelectedNotifications([])
    } else {
      setSelectedNotifications(notifications?.data?.data?.map(n => n._id) || [])
    }
  }

  const formatTimeAgo = (timestamp) => {
    const now = new Date()
    const time = new Date(timestamp)
    const diffInSeconds = Math.floor((now - time) / 1000)

    if (diffInSeconds < 60) {
      return 'Just now'
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60)
      return `${minutes}m ago`
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600)
      return `${hours}h ago`
    } else {
      const days = Math.floor(diffInSeconds / 86400)
      return `${days}d ago`
    }
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-red-500 mb-4">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Notifications</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['notifications'])}
              className="btn-primary"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="heading-2">Notifications</h1>
          <p className="text-muted">
            Stay updated with important alerts and messages
            {unreadCount?.data?.count > 0 && (
              <span className="ml-2 badge-danger">
                {unreadCount.data.count} unread
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {unreadCount?.data?.count > 0 && (
            <button
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isLoading}
              className="btn-secondary btn-sm flex items-center"
            >
              {markAllAsReadMutation.isLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <CheckIcon className="h-4 w-4 mr-2" />
                  Mark All Read
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search notifications..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select 
                className="input"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Notifications</option>
                <option value="unread">Unread Only</option>
                <option value="read">Read Only</option>
              </select>
              <select 
                className="input"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
                <option value="order">Orders</option>
                <option value="message">Messages</option>
                <option value="vendor_suggestion">Suggestions</option>
                <option value="review">Reviews</option>
                <option value="system">System</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedNotifications.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {selectedNotifications.length} notification(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkAction('mark_read')}
                  className="btn-secondary btn-sm flex items-center"
                >
                  <CheckIcon className="h-4 w-4 mr-2" />
                  Mark Read
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="btn-danger btn-sm flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-2" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications List */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <h2 className="heading-4">
              Notifications ({notifications?.data?.data?.length || 0})
            </h2>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                checked={selectedNotifications.length === notifications?.data?.data?.length && notifications?.data?.data?.length > 0}
                onChange={toggleSelectAll}
              />
              <span className="text-sm text-gray-600">Select All</span>
            </div>
          </div>
        </div>
        <div className="divide-y divide-gray-200">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" text="Loading notifications..." />
            </div>
          ) : notifications?.data?.data?.length > 0 ? (
            notifications.data.data.map((notification) => (
              <div
                key={notification._id}
                className={`p-4 hover:bg-gray-50 transition-colors ${
                  !notification.read ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    className="mt-1 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    checked={selectedNotifications.includes(notification._id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedNotifications([...selectedNotifications, notification._id])
                      } else {
                        setSelectedNotifications(selectedNotifications.filter(id => id !== notification._id))
                      }
                    }}
                  />
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type, notification.priority)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <h3 className={`text-sm font-medium ${
                          !notification.read ? 'text-gray-900' : 'text-gray-700'
                        }`}>
                          {notification.title}
                        </h3>
                        <span className="badge-secondary text-xs">
                          {getNotificationTypeLabel(notification.type)}
                        </span>
                        {notification.priority === 'high' && (
                          <span className="badge-danger text-xs">High Priority</span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-500">
                          {formatTimeAgo(notification.createdAt)}
                        </span>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </div>
                    </div>
                    <p className={`mt-1 text-sm ${
                      !notification.read ? 'text-gray-700' : 'text-gray-600'
                    }`}>
                      {notification.content}
                    </p>
                    {notification.actionUrl && (
                      <div className="mt-2">
                        <a
                          href={notification.actionUrl}
                          className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                        >
                          View Details →
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-1">
                    {!notification.read && (
                      <button
                        onClick={() => handleMarkAsRead(notification._id)}
                        disabled={markAsReadMutation.isLoading}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded"
                        title="Mark as read"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notification._id)}
                      disabled={deleteNotificationMutation.isLoading}
                      className="p-1 text-gray-400 hover:text-red-600 rounded"
                      title="Delete notification"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filter === 'unread' ? 'No unread notifications.' :
                 filter === 'read' ? 'No read notifications.' :
                 searchTerm || typeFilter ? 'No notifications match your filters.' :
                 'You\'re all caught up!'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default NotificationsPage
