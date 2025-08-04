import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  StarIcon,
  MapPinIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { vendorAPI } from '../../services/api'

const VendorsPage = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState({
    industry: '',
    location: '',
    rating: '',
    verified: false
  })

  const { data: vendors, isLoading } = useQuery({
    queryKey: ['vendors', { search: searchTerm, ...filters }],
    queryFn: () => vendorAPI.getVendors({ search: searchTerm, ...filters })
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading vendors..." />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="heading-2">Find Vendors</h1>
          <p className="text-muted">Discover verified vendors for your business needs</p>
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
                  placeholder="Search vendors..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <button className="btn-secondary flex items-center">
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>
          </div>
        </div>
      </div>

      {/* Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vendors?.data?.data?.map((vendor) => (
          <Link
            key={vendor._id}
            to={`/dashboard/vendors/${vendor._id}`}
            className="card hover:shadow-lg transition-shadow duration-200"
          >
            <div className="card-body">
              <div className="flex items-center space-x-3 mb-4">
                {vendor.logo ? (
                  <img
                    src={vendor.logo}
                    alt={vendor.businessName}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-12 w-12 bg-gray-200 rounded-lg flex items-center justify-center">
                    <BuildingStorefrontIcon className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{vendor.businessName}</h3>
                  <p className="text-sm text-gray-600">{vendor.industry}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
                <div className="flex items-center">
                  <StarIcon className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                  <span>{vendor.rating?.toFixed(1) || 'New'}</span>
                </div>
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 mr-1" />
                  <span>
                    {typeof vendor.location === 'string' 
                      ? vendor.location 
                      : vendor.location?.city || vendor.location?.country || 'Location available'
                    }
                  </span>
                </div>
              </div>
              
              <p className="text-sm text-gray-600 line-clamp-2">
                {vendor.description || 'Quality vendor providing excellent services.'}
              </p>
              
              {vendor.verified && (
                <div className="mt-3">
                  <span className="badge-success">✓ Verified</span>
                </div>
              )}
            </div>
          </Link>
        )) || (
          // Placeholder data when no vendors
          Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card">
              <div className="card-body">
                <div className="animate-pulse">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                  <div className="h-3 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {vendors?.data?.data?.length === 0 && (
        <div className="text-center py-12">
          <BuildingStorefrontIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No vendors found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search criteria or filters.
          </p>
        </div>
      )}
    </div>
  )
}

export default VendorsPage
