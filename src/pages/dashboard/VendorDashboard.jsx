import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { 
  ShoppingBagIcon,
  CubeIcon,
  StarIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline'
import { vendorAPI } from '../../services/api'

const VendorDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalOrders: 0,
    averageRating: 0,
    products: []
  })
  const [loading, setLoading] = useState(true)

  // Fetch vendor dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const response = await vendorAPI.getMyStore()
      const products = response.data.data.products || []
      
      // Calculate statistics from products
      const activeProducts = products.filter(p => p.isActive).length
      const totalOrders = products.reduce((sum, p) => sum + (p.totalOrders || 0), 0)
      const totalRatings = products.reduce((sum, p) => sum + (p.averageRating || 0), 0)
      const averageRating = products.length > 0 ? (totalRatings / products.length).toFixed(1) : 0
      
      setDashboardData({
        totalProducts: products.length,
        activeProducts,
        totalOrders,
        averageRating,
        products: products.slice(0, 5) // Get first 5 for recent activity
      })
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const stats = [
    { 
      name: 'Total Products', 
      value: loading ? '...' : dashboardData.totalProducts.toString(), 
      icon: CubeIcon, 
      color: 'bg-blue-500' 
    },
    { 
      name: 'Active Products', 
      value: loading ? '...' : dashboardData.activeProducts.toString(), 
      icon: ShoppingBagIcon, 
      color: 'bg-green-500' 
    },
    { 
      name: 'Average Rating', 
      value: loading ? '...' : dashboardData.averageRating.toString(), 
      icon: StarIcon, 
      color: 'bg-yellow-500' 
    },
    { 
      name: 'Total Orders', 
      value: loading ? '...' : dashboardData.totalOrders.toString(), 
      icon: ChartBarIcon, 
      color: 'bg-purple-500' 
    },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-green-800 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Vendor Dashboard 🏪</h1>
        <p className="text-green-100">
          Manage your products, orders, and grow your business with VendorsConnect.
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="heading-4">Quick Actions</h2>
          </div>
          <div className="card-body space-y-3">
            <Link to="/dashboard/products" className="btn-primary w-full">
              Manage Products
            </Link>
            <Link to="/dashboard/vendor-orders" className="btn-secondary w-full">
              View Orders
            </Link>
            <Link to="/dashboard/vendor-reviews" className="btn-outline w-full">
              Check Reviews
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="heading-4">Recent Products</h2>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            ) : dashboardData.products.length > 0 ? (
              <div className="space-y-3">
                {dashboardData.products.map((product) => (
                  <div key={product._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center space-x-3">
                      {product.images && product.images.length > 0 ? (
                        <img 
                          src={product.images.find(img => img.isPrimary)?.url || product.images[0]?.url}
                          alt={product.title}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                          <CubeIcon className="h-5 w-5 text-gray-400" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm truncate max-w-[200px]">{product.title}</p>
                        <p className="text-xs text-gray-500">
                          {product.category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {product.price.currency} {product.price.amount}
                      </p>
                      <p className="text-xs text-gray-500">
                        Stock: {product.stock.available}
                      </p>
                    </div>
                  </div>
                ))}
                <Link 
                  to="/dashboard/products" 
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium inline-block mt-2"
                >
                  View all products →
                </Link>
              </div>
            ) : (
              <div className="text-center py-6">
                <CubeIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 mb-3">No products yet</p>
                <Link to="/dashboard/products" className="btn-primary btn-sm">
                  Add Your First Product
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default VendorDashboard
