import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { 
  UserGroupIcon,
  LightBulbIcon,
  AcademicCapIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  BuildingStorefrontIcon,
  UserIcon,
  StarIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { mentorAPI, vendorAPI, messageAPI } from '../../services/api'

const MentorDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    stats: {
      activeMentees: 0,
      suggestionsMade: 0,
      successRate: 0,
      expertiseAreas: 0
    },
    recentSuggestions: [],
    entrepreneurs: [],
    vendors: []
  })
  const [loading, setLoading] = useState(true)

  // Fetch mentor dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // First get dashboard data and vendors
      const [dashboardRes, vendorsRes, suggestionsRes] = await Promise.all([
        mentorAPI.getMentorDashboard(),
        vendorAPI.getVendors({ limit: 10 }),
        mentorAPI.getSuggestions({ limit: 5 })
      ]);

      const dashboardData = dashboardRes.data.data;
      const vendorsData = vendorsRes.data.data.vendors || [];
      const suggestionsData = suggestionsRes.data.data.suggestions || [];

      // Extract entrepreneurs from recent suggestions
      const entrepreneursFromSuggestions = suggestionsData
        .map(suggestion => suggestion.entrepreneurId)
        .filter(Boolean)
        .filter((entrepreneur, index, self) => 
          index === self.findIndex(e => e._id === entrepreneur._id)
        ); // Remove duplicates

      setDashboardData({
        stats: dashboardData.stats || {
          totalMentees: entrepreneursFromSuggestions.length,
          totalVendors: vendorsData.length,
          totalSuggestions: suggestionsData.length,
          unreadMessages: 0
        },
        entrepreneurs: entrepreneursFromSuggestions,
        vendors: vendorsData,
        recentSuggestions: suggestionsData
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData()
  }, [])

  // Start chat with user
  const startChat = async (userId, userName) => {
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

  const stats = [
    { 
      name: 'Total Mentees', 
      value: loading ? '...' : dashboardData.stats.totalMentees?.toString() || '0', 
      icon: UserGroupIcon, 
      color: 'bg-purple-500' 
    },
    { 
      name: 'Suggestions Made', 
      value: loading ? '...' : dashboardData.stats.suggestionsMade?.toString() || '0', 
      icon: LightBulbIcon, 
      color: 'bg-blue-500' 
    },
    { 
      name: 'Success Rate', 
      value: loading ? '...' : `${dashboardData.stats.successRate || 0}%`, 
      icon: ChartBarIcon, 
      color: 'bg-green-500' 
    },
    { 
      name: 'Expertise Areas', 
      value: loading ? '...' : dashboardData.stats.expertiseAreas?.toString() || '0', 
      icon: AcademicCapIcon, 
      color: 'bg-yellow-500' 
    },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 to-purple-800 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Mentor Dashboard 🎓</h1>
        <p className="text-purple-100">
          Guide entrepreneurs to success by connecting them with the right vendors.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="card">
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
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="heading-4">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/dashboard/suggestions" className="btn-primary flex items-center justify-center gap-2">
              <LightBulbIcon className="h-5 w-5" />
              Make Suggestions
            </Link>
            <Link to="/dashboard/mentorship" className="btn-secondary flex items-center justify-center gap-2">
              <UserGroupIcon className="h-5 w-5" />
              View Mentees
            </Link>
            <Link to="/dashboard/messages" className="btn-outline flex items-center justify-center gap-2">
              <ChatBubbleLeftRightIcon className="h-5 w-5" />
              Messages
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Entrepreneurs (Mentees) */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h2 className="heading-4 flex items-center gap-2">
                <UserIcon className="h-5 w-5" />
                Entrepreneurs (Mentees)
              </h2>
              <span className="text-sm text-gray-500">
                {dashboardData.entrepreneurs.length} total
              </span>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : dashboardData.entrepreneurs.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {dashboardData.entrepreneurs.map((entrepreneur) => (
                  <div key={entrepreneur._id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-3">
                      {entrepreneur.profileImage ? (
                        <img 
                          src={entrepreneur.profileImage} 
                          alt={entrepreneur.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <UserIcon className="h-5 w-5 text-purple-600" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm">{entrepreneur.name}</p>
                        <p className="text-xs text-gray-500">
                          {entrepreneur.businessName || 'Entrepreneur'}
                        </p>
                        {entrepreneur.location && (
                          <p className="text-xs text-gray-400">
                            {typeof entrepreneur.location === 'string' 
                              ? entrepreneur.location 
                              : entrepreneur.location.city || entrepreneur.location.country || 'Location available'
                            }
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => startChat(entrepreneur._id, entrepreneur.name)}
                      className="btn-sm btn-outline flex items-center gap-1 text-xs"
                    >
                      <ChatBubbleLeftRightIcon className="h-4 w-4" />
                      Chat
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <UserIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 mb-2">No entrepreneurs yet</p>
                <p className="text-sm text-gray-400">Entrepreneurs seeking mentorship will appear here</p>
              </div>
            )}
          </div>
        </div>

        {/* Vendors */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h2 className="heading-4 flex items-center gap-2">
                <BuildingStorefrontIcon className="h-5 w-5" />
                Vendors
              </h2>
              <span className="text-sm text-gray-500">
                {dashboardData.vendors.length} total
              </span>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : dashboardData.vendors.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {dashboardData.vendors.map((vendor) => (
                  <div key={vendor._id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-3">
                      {vendor.userId?.profileImage ? (
                        <img 
                          src={vendor.userId.profileImage} 
                          alt={vendor.userId.businessName || vendor.userId.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <BuildingStorefrontIcon className="h-5 w-5 text-blue-600" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm">
                          {vendor.userId?.businessName || vendor.userId?.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {vendor.businessType || 'Vendor'}
                        </p>
                        {vendor.userId?.location && (
                          <p className="text-xs text-gray-400">
                            {typeof vendor.userId.location === 'string' 
                              ? vendor.userId.location 
                              : vendor.userId.location.city || vendor.userId.location.country || 'Location available'
                            }
                          </p>
                        )}
                        {vendor.averageRating > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <StarIcon className="h-3 w-3 text-yellow-400 fill-current" />
                            <span className="text-xs text-gray-600">{vendor.averageRating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/dashboard/vendors/${vendor._id}`}
                        className="btn-sm btn-secondary text-xs"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => startChat(vendor.userId._id, vendor.userId.businessName || vendor.userId.name)}
                        className="btn-sm btn-outline flex items-center gap-1 text-xs"
                      >
                        <ChatBubbleLeftRightIcon className="h-4 w-4" />
                        Chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <BuildingStorefrontIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 mb-2">No vendors yet</p>
                <p className="text-sm text-gray-400">Registered vendors will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Suggestions */}
      <div className="card">
        <div className="card-header">
          <h2 className="heading-4 flex items-center gap-2">
            <LightBulbIcon className="h-5 w-5" />
            Recent Suggestions
          </h2>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="animate-pulse space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-3 border border-gray-100 rounded-lg">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : dashboardData.recentSuggestions.length > 0 ? (
            <div className="space-y-3">
              {dashboardData.recentSuggestions.map((suggestion) => (
                <div key={suggestion._id} className="p-3 border border-gray-100 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm">
                      Suggested {suggestion.vendorName} to {suggestion.entrepreneurName}
                    </p>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      suggestion.status === 'accepted' 
                        ? 'bg-green-100 text-green-800'
                        : suggestion.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {suggestion.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{suggestion.reason}</p>
                  <p className="text-xs text-gray-400">
                    {new Date(suggestion.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
              <Link 
                to="/dashboard/suggestions" 
                className="text-sm text-blue-600 hover:text-blue-800 font-medium inline-block mt-2"
              >
                View all suggestions →
              </Link>
            </div>
          ) : (
            <div className="text-center py-6">
              <LightBulbIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-3">No suggestions yet</p>
              <Link to="/dashboard/suggestions" className="btn-primary btn-sm">
                Make Your First Suggestion
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MentorDashboard
