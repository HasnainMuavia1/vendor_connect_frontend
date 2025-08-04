import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  XMarkIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  ChevronUpDownIcon,
  ChevronUpIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { orderAPI } from '../../services/api'
import toast from 'react-hot-toast'

const OrdersPage = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortField, setSortField] = useState('createdAt')
  const [sortDirection, setSortDirection] = useState('desc')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedOrders, setSelectedOrders] = useState([])
  
  const queryClient = useQueryClient()

  const { data: orders, isLoading, error } = useQuery({
    queryKey: ['orders', { search: searchTerm, status: statusFilter, sort: `${sortDirection === 'desc' ? '-' : ''}${sortField}` }],
    queryFn: () => orderAPI.getOrders({ 
      search: searchTerm, 
      status: statusFilter,
      sort: `${sortDirection === 'desc' ? '-' : ''}${sortField}`
    }),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })

  const { data: orderStats } = useQuery({
    queryKey: ['order-stats'],
    queryFn: () => orderAPI.getOrderStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const cancelOrderMutation = useMutation({
    mutationFn: ({ orderId, reason }) => orderAPI.cancelOrder(orderId, reason),
    onSuccess: () => {
      toast.success('Order cancelled successfully')
      queryClient.invalidateQueries(['orders'])
      queryClient.invalidateQueries(['order-stats'])
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to cancel order')
    }
  })

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const handleCancelOrder = (orderId) => {
    const reason = prompt('Please provide a reason for cancellation:')
    if (reason) {
      cancelOrderMutation.mutate({ orderId, reason })
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="h-4 w-4 text-yellow-500" />
      case 'accepted':
        return <CheckCircleIcon className="h-4 w-4 text-green-500" />
      case 'rejected':
        return <XMarkIcon className="h-4 w-4 text-red-500" />
      case 'cancelled':
        return <ExclamationTriangleIcon className="h-4 w-4 text-gray-500" />
      case 'completed':
        return <CheckCircleIcon className="h-4 w-4 text-blue-500" />
      default:
        return <ClockIcon className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status) => {
    const baseClasses = 'badge'
    switch (status) {
      case 'pending':
        return `${baseClasses} badge-warning`
      case 'accepted':
        return `${baseClasses} badge-success`
      case 'rejected':
        return `${baseClasses} badge-danger`
      case 'cancelled':
        return `${baseClasses} badge-secondary`
      case 'completed':
        return `${baseClasses} badge-primary`
      default:
        return `${baseClasses} badge-secondary`
    }
  }

  const filteredOrders = useMemo(() => {
    let filtered = orders?.data?.data || []
    
    if (searchTerm) {
      filtered = filtered.filter(order => 
        order._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.vendor?.businessName?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }
    
    return filtered
  }, [orders?.data?.data, searchTerm])

  const clearFilters = () => {
    setSearchTerm('')
    setStatusFilter('')
    setSortField('createdAt')
    setSortDirection('desc')
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-red-500 mb-4">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Orders</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['orders'])}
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
          <h1 className="heading-2">My Orders</h1>
          <p className="text-muted">Track and manage your bulk purchase orders</p>
        </div>
        <Link to="/dashboard/vendors" className="btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          New Order
        </Link>
      </div>

      {/* Stats Cards */}
      {orderStats?.data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="p-3 rounded-lg bg-blue-500">
                  <ClockIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{orderStats.data.pending || 0}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="p-3 rounded-lg bg-green-500">
                  <CheckCircleIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-bold text-gray-900">{orderStats.data.accepted || 0}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="p-3 rounded-lg bg-purple-500">
                  <CheckCircleIcon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">{orderStats.data.completed || 0}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="p-3 rounded-lg bg-yellow-500">
                  <span className="text-white font-bold text-lg">$</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Value</p>
                  <p className="text-2xl font-bold text-gray-900">${orderStats.data.totalValue?.toLocaleString() || '0'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search orders by ID or vendor..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select 
                className="input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-secondary flex items-center ${showFilters ? 'bg-primary-50 text-primary-700 border-primary-300' : ''}`}
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Filters
              </button>
              {(searchTerm || statusFilter) && (
                <button onClick={clearFilters} className="btn-ghost text-sm">
                  Clear All
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <h2 className="heading-4">Orders ({filteredOrders.length})</h2>
            <button className="btn-secondary btn-sm flex items-center">
              <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
              Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" text="Loading orders..." />
            </div>
          ) : filteredOrders.length > 0 ? (
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-header-cell">
                    <button 
                      onClick={() => handleSort('_id')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Order ID</span>
                      {sortField === '_id' ? (
                        sortDirection === 'asc' ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronUpDownIcon className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="table-header-cell">
                    <button 
                      onClick={() => handleSort('vendor.businessName')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Vendor</span>
                      {sortField === 'vendor.businessName' ? (
                        sortDirection === 'asc' ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronUpDownIcon className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="table-header-cell">
                    <button 
                      onClick={() => handleSort('totalPrice')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Total</span>
                      {sortField === 'totalPrice' ? (
                        sortDirection === 'asc' ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronUpDownIcon className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="table-header-cell">
                    <button 
                      onClick={() => handleSort('status')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Status</span>
                      {sortField === 'status' ? (
                        sortDirection === 'asc' ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronUpDownIcon className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="table-header-cell">
                    <button 
                      onClick={() => handleSort('createdAt')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Date</span>
                      {sortField === 'createdAt' ? (
                        sortDirection === 'asc' ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronUpDownIcon className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="table-header-cell">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {filteredOrders.map((order) => (
                  <tr key={order._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 mr-3"
                          checked={selectedOrders.includes(order._id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedOrders([...selectedOrders, order._id])
                            } else {
                              setSelectedOrders(selectedOrders.filter(id => id !== order._id))
                            }
                          }}
                        />
                        <div>
                          <div className="font-medium text-gray-900">#{order._id.slice(-6)}</div>
                          <div className="text-sm text-gray-500">{order.items?.length || 0} items</div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center">
                        {order.vendor?.logo ? (
                          <img 
                            src={order.vendor.logo} 
                            alt={order.vendor.businessName}
                            className="h-8 w-8 rounded-lg object-cover mr-3"
                          />
                        ) : (
                          <div className="h-8 w-8 bg-gray-200 rounded-lg mr-3"></div>
                        )}
                        <div>
                          <div className="font-medium text-gray-900">{order.vendor?.businessName}</div>
                          <div className="text-sm text-gray-500">
                            {order.vendor?.location 
                              ? (typeof order.vendor.location === 'string' 
                                  ? order.vendor.location 
                                  : order.vendor.location.city || order.vendor.location.country || 'Location available'
                                )
                              : 'Location not provided'
                            }
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="font-semibold text-gray-900">${order.totalPrice?.toLocaleString()}</div>
                      <div className="text-sm text-gray-500">{order.paymentMethod}</div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center">
                        {getStatusIcon(order.status)}
                        <span className={`ml-2 ${getStatusBadge(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm text-gray-900">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/dashboard/orders/${order._id}`}
                          className="btn-ghost btn-sm flex items-center"
                        >
                          <EyeIcon className="h-4 w-4 mr-1" />
                          View
                        </Link>
                        {order.status === 'pending' && (
                          <button
                            onClick={() => handleCancelOrder(order._id)}
                            disabled={cancelOrderMutation.isLoading}
                            className="btn-danger btn-sm flex items-center"
                          >
                            {cancelOrderMutation.isLoading ? (
                              <LoadingSpinner size="sm" color="white" />
                            ) : (
                              <>
                                <XMarkIcon className="h-4 w-4 mr-1" />
                                Cancel
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <ClockIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No orders found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || statusFilter ? 'Try adjusting your search criteria.' : 'Start by placing your first order with a vendor.'}
              </p>
              <div className="mt-6">
                <Link to="/dashboard/vendors" className="btn-primary">
                  Find Vendors
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OrdersPage
