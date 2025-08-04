import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  StarIcon,
  MapPinIcon,
  AcademicCapIcon,
  UserPlusIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { mentorAPI } from '../../services/api'
import toast from 'react-hot-toast'

const MentorsPage = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState({
    expertise: '',
    location: '',
    experience: '',
    rating: '',
    available: false
  })
  const [showFilters, setShowFilters] = useState(false)
  
  const queryClient = useQueryClient()

  const { data: mentors, isLoading, error } = useQuery({
    queryKey: ['mentors', { search: searchTerm, ...filters }],
    queryFn: () => mentorAPI.getMentors({ search: searchTerm, ...filters }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const connectMutation = useMutation({
    mutationFn: (mentorId) => mentorAPI.requestConnection(mentorId),
    onSuccess: () => {
      toast.success('Connection request sent successfully!')
      queryClient.invalidateQueries(['mentors'])
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to send connection request')
    }
  })

  const handleConnect = (mentorId) => {
    connectMutation.mutate(mentorId)
  }

  const clearFilters = () => {
    setFilters({
      expertise: '',
      location: '',
      experience: '',
      rating: '',
      available: false
    })
    setSearchTerm('')
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-red-500 mb-4">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Mentors</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['mentors'])}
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
          <h1 className="heading-2">Find Mentors</h1>
          <p className="text-muted">Connect with experienced mentors to guide your business journey</p>
        </div>
        <div className="text-sm text-gray-500">
          {mentors?.data?.data?.length || 0} mentors found
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search mentors by name, expertise, or industry..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-secondary flex items-center ${showFilters ? 'bg-primary-50 text-primary-700 border-primary-300' : ''}`}
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Filters
              </button>
              {(searchTerm || Object.values(filters).some(v => v)) && (
                <button onClick={clearFilters} className="btn-ghost text-sm">
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="form-label">Expertise Area</label>
                  <select 
                    className="input"
                    value={filters.expertise}
                    onChange={(e) => setFilters(prev => ({ ...prev, expertise: e.target.value }))}
                  >
                    <option value="">All Areas</option>
                    <option value="technology">Technology</option>
                    <option value="marketing">Marketing</option>
                    <option value="finance">Finance</option>
                    <option value="operations">Operations</option>
                    <option value="strategy">Strategy</option>
                    <option value="sales">Sales</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Location</label>
                  <input 
                    type="text"
                    placeholder="City, Country"
                    className="input"
                    value={filters.location}
                    onChange={(e) => setFilters(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Experience</label>
                  <select 
                    className="input"
                    value={filters.experience}
                    onChange={(e) => setFilters(prev => ({ ...prev, experience: e.target.value }))}
                  >
                    <option value="">Any Experience</option>
                    <option value="1-5">1-5 years</option>
                    <option value="5-10">5-10 years</option>
                    <option value="10+">10+ years</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Minimum Rating</label>
                  <select 
                    className="input"
                    value={filters.rating}
                    onChange={(e) => setFilters(prev => ({ ...prev, rating: e.target.value }))}
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4+ Stars</option>
                    <option value="4.5">4.5+ Stars</option>
                    <option value="4.8">4.8+ Stars</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    checked={filters.available}
                    onChange={(e) => setFilters(prev => ({ ...prev, available: e.target.checked }))}
                  />
                  <span className="ml-2 text-sm text-gray-700">Available for new mentees only</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" text="Loading mentors..." />
        </div>
      )}

      {/* Mentors Grid */}
      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentors?.data?.data?.map((mentor) => (
            <div
              key={mentor._id}
              className="card hover:shadow-lg transition-shadow duration-200"
            >
              <div className="card-body">
                {/* Mentor Header */}
                <div className="flex items-center space-x-3 mb-4">
                  {mentor.user?.profileImage ? (
                    <img
                      src={mentor.user.profileImage}
                      alt={mentor.user.name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-12 w-12 bg-primary-100 rounded-full flex items-center justify-center">
                      <AcademicCapIcon className="h-6 w-6 text-primary-600" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{mentor.user?.name}</h3>
                    <div className="flex items-center text-sm text-gray-600">
                      <StarIcon className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                      <span>{mentor.rating?.toFixed(1) || 'New'}</span>
                      <span className="mx-2">•</span>
                      <span>{mentor.totalMentees || 0} mentees</span>
                    </div>
                  </div>
                </div>
                
                {/* Experience & Location */}
                <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
                  <div className="flex items-center">
                    <AcademicCapIcon className="h-4 w-4 mr-1" />
                    <span>{mentor.experienceYears}+ years exp.</span>
                  </div>
                  <div className="flex items-center">
                    <MapPinIcon className="h-4 w-4 mr-1" />
                    <span>
                      {mentor.user?.location 
                        ? (typeof mentor.user.location === 'string' 
                            ? mentor.user.location 
                            : mentor.user.location.city || mentor.user.location.country || 'Location available'
                          )
                        : 'Location not provided'
                      }
                    </span>
                  </div>
                </div>
                
                {/* Expertise Areas */}
                <div className="mb-4">
                  <div className="flex flex-wrap gap-1">
                    {mentor.expertiseAreas?.slice(0, 3).map((area, index) => (
                      <span key={index} className="badge-primary text-xs">
                        {area}
                      </span>
                    ))}
                    {mentor.expertiseAreas?.length > 3 && (
                      <span className="badge-secondary text-xs">
                        +{mentor.expertiseAreas.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Bio */}
                <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                  {mentor.bio || 'Experienced mentor ready to help entrepreneurs succeed.'}
                </p>
                
                {/* Action Buttons */}
                <div className="flex gap-2">
                  {mentor.isConnected ? (
                    <button className="btn-success btn-sm flex-1 flex items-center justify-center" disabled>
                      <CheckCircleIcon className="h-4 w-4 mr-1" />
                      Connected
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleConnect(mentor._id)}
                      disabled={connectMutation.isLoading}
                      className="btn-primary btn-sm flex-1 flex items-center justify-center"
                    >
                      {connectMutation.isLoading ? (
                        <LoadingSpinner size="sm" color="white" />
                      ) : (
                        <>
                          <UserPlusIcon className="h-4 w-4 mr-1" />
                          Connect
                        </>
                      )}
                    </button>
                  )}
                  <Link
                    to={`/dashboard/mentors/${mentor._id}`}
                    className="btn-secondary btn-sm"
                  >
                    View Profile
                  </Link>
                </div>
                
                {/* Status Indicators */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center space-x-3 text-xs text-gray-500">
                    {mentor.verified && (
                      <span className="flex items-center">
                        <CheckCircleIcon className="h-3 w-3 text-green-500 mr-1" />
                        Verified
                      </span>
                    )}
                    {mentor.available && (
                      <span className="flex items-center">
                        <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                        Available
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    Response: {mentor.avgResponseTime || '< 24h'}
                  </div>
                </div>
              </div>
            </div>
          )) || (
            // Placeholder cards when no data
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card">
                <div className="card-body">
                  <div className="animate-pulse">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                    <div className="h-3 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4 mb-4"></div>
                    <div className="h-8 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && mentors?.data?.data?.length === 0 && (
        <div className="text-center py-12">
          <AcademicCapIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No mentors found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search criteria or filters to find mentors.
          </p>
          <div className="mt-6">
            <button onClick={clearFilters} className="btn-primary">
              Clear Filters
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default MentorsPage
