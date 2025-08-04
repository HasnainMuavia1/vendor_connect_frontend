import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  StarIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ExclamationTriangleIcon,
  UserCircleIcon,
  BuildingStorefrontIcon,
  CalendarIcon,
  ChatBubbleLeftEllipsisIcon
} from '@heroicons/react/24/outline'
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { reviewAPI, vendorAPI } from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const ReviewsPage = () => {
  const [activeTab, setActiveTab] = useState('all') // all, my-reviews
  const [searchTerm, setSearchTerm] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [reviewForm, setReviewForm] = useState({
    vendorId: '',
    rating: 5,
    reviewText: '',
    orderId: ''
  })
  
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: reviews, isLoading, error } = useQuery({
    queryKey: ['reviews', { 
      search: searchTerm || undefined,
      rating: ratingFilter || undefined,
      userId: activeTab === 'my-reviews' ? user?._id : undefined
    }],
    queryFn: () => reviewAPI.getReviews({ 
      search: searchTerm || undefined,
      rating: ratingFilter || undefined,
      userId: activeTab === 'my-reviews' ? user?._id : undefined,
      limit: 20
    }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const { data: vendors } = useQuery({
    queryKey: ['vendors-for-review'],
    queryFn: () => vendorAPI.getVendors({ limit: 100 }),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  const submitReviewMutation = useMutation({
    mutationFn: (reviewData) => reviewAPI.submitReview(reviewData),
    onSuccess: () => {
      toast.success('Review submitted successfully!')
      queryClient.invalidateQueries(['reviews'])
      setShowReviewModal(false)
      setReviewForm({
        vendorId: '',
        rating: 5,
        reviewText: '',
        orderId: ''
      })
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to submit review')
    }
  })

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId) => reviewAPI.deleteReview(reviewId),
    onSuccess: () => {
      toast.success('Review deleted successfully')
      queryClient.invalidateQueries(['reviews'])
    },
    onError: (error) => {
      toast.error('Failed to delete review')
    }
  })

  const handleSubmitReview = (e) => {
    e.preventDefault()
    if (!reviewForm.vendorId || !reviewForm.reviewText.trim()) {
      toast.error('Please select a vendor and write a review')
      return
    }
    submitReviewMutation.mutate(reviewForm)
  }

  const handleDeleteReview = (reviewId) => {
    if (confirm('Are you sure you want to delete this review?')) {
      deleteReviewMutation.mutate(reviewId)
    }
  }

  const renderStars = (rating, size = 'h-5 w-5') => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIconSolid
            key={star}
            className={`${size} ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    )
  }

  const renderInteractiveStars = (rating, onChange) => {
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="focus:outline-none"
          >
            <StarIconSolid
              className={`h-6 w-6 transition-colors ${
                star <= rating 
                  ? 'text-yellow-400 hover:text-yellow-500' 
                  : 'text-gray-300 hover:text-gray-400'
              }`}
            />
          </button>
        ))}
      </div>
    )
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-red-500 mb-4">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Reviews</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['reviews'])}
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
          <h1 className="heading-2">Reviews</h1>
          <p className="text-muted">Read and write reviews for vendors and products</p>
        </div>
        <button
          onClick={() => setShowReviewModal(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Write Review
        </button>
      </div>

      {/* Tabs and Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Tabs */}
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'all'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All Reviews
              </button>
              <button
                onClick={() => setActiveTab('my-reviews')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'my-reviews'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                My Reviews
              </button>
            </div>

            {/* Search and Filters */}
            <div className="flex-1 flex gap-2">
              <div className="flex-1 relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search reviews..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select 
                className="input"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
              >
                <option value="">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="card">
        <div className="card-header">
          <h2 className="heading-4">
            {activeTab === 'my-reviews' ? 'My Reviews' : 'All Reviews'} 
            ({reviews?.data?.data?.length || 0})
          </h2>
        </div>
        <div className="divide-y divide-gray-200">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" text="Loading reviews..." />
            </div>
          ) : reviews?.data?.data?.length > 0 ? (
            reviews.data.data.map((review) => (
              <div key={review._id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      {review.user?.profileImage ? (
                        <img
                          src={review.user.profileImage}
                          alt={review.user.name}
                          className="h-12 w-12 rounded-full object-cover"
                        />
                      ) : (
                        <UserCircleIcon className="h-12 w-12 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-medium text-gray-900">
                          {review.user?.name || 'Anonymous'}
                        </h3>
                        <span className="text-gray-500">•</span>
                        <div className="flex items-center space-x-1">
                          <BuildingStorefrontIcon className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            {review.vendor?.businessName || 'Unknown Vendor'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 mb-3">
                        {renderStars(review.rating)}
                        <span className="text-sm text-gray-500">
                          {review.rating}/5 stars
                        </span>
                        <span className="text-gray-500">•</span>
                        <div className="flex items-center space-x-1 text-sm text-gray-500">
                          <CalendarIcon className="h-4 w-4" />
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                      </div>
                      <p className="text-gray-700 leading-relaxed">
                        {review.reviewText}
                      </p>
                      {review.orderId && (
                        <div className="mt-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Verified Purchase
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  {review.user?._id === user?._id && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleDeleteReview(review._id)}
                        disabled={deleteReviewMutation.isLoading}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <ChatBubbleLeftEllipsisIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No reviews found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {activeTab === 'my-reviews' 
                  ? "You haven't written any reviews yet."
                  : searchTerm || ratingFilter 
                    ? 'No reviews match your filters.'
                    : 'Be the first to write a review!'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Write a Review</h3>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  ×
                </button>
              </div>
              
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Vendor *
                  </label>
                  <select
                    className="input"
                    value={reviewForm.vendorId}
                    onChange={(e) => setReviewForm({...reviewForm, vendorId: e.target.value})}
                    required
                  >
                    <option value="">Choose a vendor...</option>
                    {vendors?.data?.data?.map((vendor) => (
                      <option key={vendor._id} value={vendor._id}>
                        {vendor.businessName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rating *
                  </label>
                  <div className="flex items-center space-x-2">
                    {renderInteractiveStars(reviewForm.rating, (rating) => 
                      setReviewForm({...reviewForm, rating})
                    )}
                    <span className="text-sm text-gray-600">({reviewForm.rating}/5)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Order ID (optional)
                  </label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Enter order ID for verified purchase"
                    value={reviewForm.orderId}
                    onChange={(e) => setReviewForm({...reviewForm, orderId: e.target.value})}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Review *
                  </label>
                  <textarea
                    className="input"
                    rows={4}
                    placeholder="Share your experience with this vendor..."
                    value={reviewForm.reviewText}
                    onChange={(e) => setReviewForm({...reviewForm, reviewText: e.target.value})}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {reviewForm.reviewText.length}/500 characters
                  </p>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitReviewMutation.isLoading}
                    className="btn-primary flex items-center"
                  >
                    {submitReviewMutation.isLoading ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      'Submit Review'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ReviewsPage
