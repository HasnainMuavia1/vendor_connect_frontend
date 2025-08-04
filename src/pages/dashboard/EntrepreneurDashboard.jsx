import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  UserGroupIcon, 
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  StarIcon,
  ChatBubbleLeftRightIcon,
  BellIcon,
  ArrowRightIcon,
  PlusIcon,
  EyeIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { vendorAPI, mentorAPI, orderAPI, notificationAPI, messageAPI } from '../../services/api'

const EntrepreneurDashboard = () => {
  // Start chat with user (vendor or mentor)
  const startChat = async (userId, userName, userType) => {
    try {
      const chatData = {
        participantId: userId,
        type: 'direct'
      };
      
      const response = await messageAPI.createChat(chatData);
      
      if (response.data.success) {
        toast.success(`Started chat with ${userName}`);
        // Navigate to messages page with chat ID if available
        const chatId = response.data.data?.chat?._id;
        if (chatId) {
          window.location.href = `/dashboard/messages?chat=${chatId}`;
        } else {
          window.location.href = '/dashboard/messages';
        }
      }
    } catch (error) {
      console.error('Error starting chat:', error);
      toast.error('Failed to start chat');
    }
  };

  // Fetch dashboard data with real-time updates
  const { data: vendors, isLoading: vendorsLoading, refetch: refetchVendors } = useQuery({
    queryKey: ['vendors', { limit: 10 }],
    queryFn: () => vendorAPI.getVendors({ limit: 10, sort: '-averageRating' }),
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 10000, // Consider data stale after 10 seconds
  })

  const { data: mentors, isLoading: mentorsLoading, refetch: refetchMentors } = useQuery({
    queryKey: ['mentors', { limit: 10 }],
    queryFn: () => mentorAPI.getMentors({ limit: 10, sort: '-rating.average' }),
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 10000, // Consider data stale after 10 seconds
  })

  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['orders', { limit: 5 }],
    queryFn: () => orderAPI.getOrders({ limit: 5, sort: '-createdAt' })
  })

  const { data: notifications, isLoading: notificationsLoading } = useQuery({
    queryKey: ['notifications', { limit: 5 }],
    queryFn: () => notificationAPI.getNotifications({ limit: 5, unread: true })
  })

  const stats = [
    {
      name: 'Active Orders',
      value: orders?.data?.orders?.filter(order => ['pending', 'accepted'].includes(order.status))?.length || 0,
      icon: ShoppingBagIcon,
      color: 'bg-blue-500',
      href: '/dashboard/orders'
    },
    {
      name: 'Connected Vendors',
      value: vendors?.data?.vendors?.filter(vendor => vendor.isAccepted)?.length || 0,
      icon: BuildingStorefrontIcon,
      color: 'bg-green-500',
      href: '/dashboard/vendors'
    },
    {
      name: 'Mentor Connections',
      value: mentors?.data?.mentors?.filter(mentor => mentor.isConnected)?.length || 0,
      icon: UserGroupIcon,
      color: 'bg-purple-500',
      href: '/dashboard/mentors'
    },
    {
      name: 'Unread Notifications',
      value: notifications?.data?.notifications?.length || 0,
      icon: BellIcon,
      color: 'bg-yellow-500',
      href: '/dashboard/notifications'
    },
  ]

  const quickActions = [
    {
      name: 'Find Vendors',
      description: 'Discover verified vendors for your business',
      icon: BuildingStorefrontIcon,
      href: '/dashboard/vendors',
      color: 'bg-blue-500'
    },
    {
      name: 'Connect with Mentors',
      description: 'Get guidance from industry experts',
      icon: UserGroupIcon,
      href: '/dashboard/mentors',
      color: 'bg-purple-500'
    },
    {
      name: 'Place Order',
      description: 'Start a new bulk purchase order',
      icon: PlusIcon,
      href: '/dashboard/orders/new',
      color: 'bg-green-500'
    },
    {
      name: 'View Messages',
      description: 'Chat with vendors and mentors',
      icon: ChatBubbleLeftRightIcon,
      href: '/dashboard/messages',
      color: 'bg-indigo-500'
    },
  ]

  if (vendorsLoading || mentorsLoading || ordersLoading || notificationsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Welcome back, Entrepreneur! 👋</h1>
        <p className="text-primary-100">
          Ready to grow your business? Explore new vendors, connect with mentors, and manage your orders.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Link
            key={stat.name}
            to={stat.href}
            className="card hover:shadow-lg transition-shadow duration-200"
          >
            <div className="card-body">
              <div className="flex items-center">
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="heading-3">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.name}
                to={action.href}
                className="group p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:shadow-md transition-all duration-200"
              >
                <div className={`inline-flex p-2 rounded-lg ${action.color} mb-3`}>
                  <action.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                  {action.name}
                </h3>
                <p className="text-sm text-gray-600 mt-1">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="heading-4">Recent Orders</h2>
            <Link
              to="/dashboard/orders"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              View all
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
          <div className="card-body">
            {orders?.data?.data?.length > 0 ? (
              <div className="space-y-3">
                {orders.data.data.slice(0, 5).map((order) => (
                  <div key={order._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Order #{order._id.slice(-6)}</p>
                      <p className="text-sm text-gray-600">{order.vendor?.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">${order.totalPrice}</p>
                      <span className={`badge ${
                        order.status === 'pending' ? 'badge-warning' :
                        order.status === 'accepted' ? 'badge-success' :
                        order.status === 'rejected' ? 'badge-danger' :
                        'badge-secondary'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <ShoppingBagIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No orders yet</p>
                <Link
                  to="/dashboard/vendors"
                  className="mt-2 btn-primary btn-sm"
                >
                  Find Vendors
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Notifications */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="heading-4">Recent Notifications</h2>
            <Link
              to="/dashboard/notifications"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              View all
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
          <div className="card-body">
            {notifications?.data?.data?.length > 0 ? (
              <div className="space-y-3">
                {notifications.data.data.slice(0, 5).map((notification) => (
                  <div key={notification._id} className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-2 h-2 bg-primary-600 rounded-full mt-2"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                      <p className="text-sm text-gray-600">{notification.content}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(notification.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No new notifications</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Available Vendors */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="heading-4">Available Vendors ({vendors?.data?.data?.length || 0})</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetchVendors()}
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
              disabled={vendorsLoading}
            >
              🔄 {vendorsLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              to="/dashboard/vendors"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              View all
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="card-body">
          {vendors?.data?.data?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vendors.data.data.slice(0, 6).map((vendor) => (
                <div key={vendor._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mr-3">
                        <span className="text-primary-600 font-semibold text-lg">
                          {vendor.businessName?.charAt(0) || 'V'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{vendor.businessName}</h3>
                        <p className="text-sm text-gray-500">{vendor.businessType}</p>
                        {vendor.userId?.location && (
                          <p className="text-xs text-gray-400">
                            📍 {typeof vendor.userId.location === 'string' 
                              ? vendor.userId.location 
                              : vendor.userId.location.city || vendor.userId.location.country || 'Location available'
                            }
                          </p>
                        )}
                        {vendor.description && (
                          <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                            {vendor.description.substring(0, 80)}...
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-yellow-500 mb-1">
                        <span className="text-sm font-medium">
                          ⭐ {vendor.averageRating?.toFixed(1) || 'N/A'}
                        </span>
                      </div>
                      {vendor.totalProducts && (
                        <p className="text-xs text-gray-500">
                          📦 {vendor.totalProducts} products
                        </p>
                      )}
                      <div className="flex items-center mt-1">
                        <div className={`w-2 h-2 rounded-full mr-1 ${
                          vendor.isActive ? 'bg-green-400' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-xs text-gray-500">
                          {vendor.isActive ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => startChat(vendor.userId?._id, vendor.businessName, 'vendor')}
                      className="flex items-center px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors flex-1 justify-center"
                      disabled={!vendor.userId?._id}
                    >
                      💬 Start Chat
                    </button>
                    <button
                      onClick={() => window.location.href = `/dashboard/vendors/${vendor._id}`}
                      className="flex items-center px-3 py-1.5 text-sm bg-green-50 text-green-600 rounded-md hover:bg-green-100 transition-colors flex-1 justify-center"
                    >
                      <EyeIcon className="w-4 h-4 mr-1" />
                      View Store
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <BuildingStorefrontIcon className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">No vendors available</p>
            </div>
          )}
        </div>
      </div>

      {/* Available Mentors */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="heading-4">Available Mentors ({mentors?.data?.data?.length || 0})</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetchMentors()}
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
              disabled={mentorsLoading}
            >
              🔄 {mentorsLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              to="/dashboard/mentors"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              View all
              <ArrowRightIcon className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="card-body">
          {mentors?.data?.data?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mentors.data.data.slice(0, 6).map((mentor) => (
                <div key={mentor._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                        <span className="text-blue-600 font-semibold text-lg">
                          {mentor.userId?.name?.charAt(0) || 'M'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{mentor.userId?.name || 'Mentor'}</h3>
                        <p className="text-sm text-gray-500">{mentor.expertiseAreas?.slice(0, 2).join(', ') || 'Business Expert'}</p>
                        {mentor.userId?.location && (
                          <p className="text-xs text-gray-400">
                            📍 {typeof mentor.userId.location === 'string' 
                              ? mentor.userId.location 
                              : mentor.userId.location.city || mentor.userId.location.country || 'Location available'
                            }
                          </p>
                        )}
                        {mentor.bio && (
                          <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                            {mentor.bio.substring(0, 80)}...
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-yellow-500 mb-1">
                        <span className="text-sm font-medium">
                          ⭐ {mentor.rating?.average?.toFixed(1) || 'N/A'}
                        </span>
                      </div>
                      {mentor.experienceYears && (
                        <p className="text-xs text-gray-500">
                          💼 {mentor.experienceYears}+ years
                        </p>
                      )}
                      <div className="flex items-center mt-1">
                        <div className={`w-2 h-2 rounded-full mr-1 ${
                          mentor.isAvailable ? 'bg-green-400' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-xs text-gray-500">
                          {mentor.isAvailable ? 'Available' : 'Busy'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => startChat(mentor.userId?._id, mentor.userId?.name || 'Mentor', 'mentor')}
                      className="flex items-center px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors flex-1 justify-center"
                      disabled={!mentor.userId?._id}
                    >
                      💬 Start Chat
                    </button>
                    <button
                      onClick={() => window.location.href = `/dashboard/mentors/${mentor._id}`}
                      className="flex items-center px-3 py-1.5 text-sm bg-green-50 text-green-600 rounded-md hover:bg-green-100 transition-colors flex-1 justify-center"
                    >
                      <EyeIcon className="w-4 h-4 mr-1" />
                      View Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">No mentors available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EntrepreneurDashboard
