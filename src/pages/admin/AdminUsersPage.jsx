import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  UserIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  CalendarIcon,
  EnvelopeIcon,
  PhoneIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { adminAPI } from '../../services/api'
import toast from 'react-hot-toast'

const AdminUsersPage = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [selectedUsers, setSelectedUsers] = useState([])
  const [showUserModal, setShowUserModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  
  const queryClient = useQueryClient()

  const { data: users, isLoading, error } = useQuery({
    queryKey: ['admin-users', { 
      search: searchTerm || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      sortBy,
      sortOrder
    }],
    queryFn: () => adminAPI.getUsers({ 
      search: searchTerm || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      sortBy,
      sortOrder,
      limit: 50
    }),
    staleTime: 30 * 1000, // 30 seconds
  })

  const { data: userStats } = useQuery({
    queryKey: ['admin-user-stats'],
    queryFn: () => adminAPI.getUserStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const blockUserMutation = useMutation({
    mutationFn: (userId) => adminAPI.blockUser(userId),
    onSuccess: () => {
      toast.success('User blocked successfully')
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['admin-user-stats'])
    },
    onError: (error) => {
      toast.error('Failed to block user')
    }
  })

  const unblockUserMutation = useMutation({
    mutationFn: (userId) => adminAPI.unblockUser(userId),
    onSuccess: () => {
      toast.success('User unblocked successfully')
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['admin-user-stats'])
    },
    onError: (error) => {
      toast.error('Failed to unblock user')
    }
  })

  const deleteUserMutation = useMutation({
    mutationFn: (userId) => adminAPI.deleteUser(userId),
    onSuccess: () => {
      toast.success('User deleted successfully')
      queryClient.invalidateQueries(['admin-users'])
      queryClient.invalidateQueries(['admin-user-stats'])
    },
    onError: (error) => {
      toast.error('Failed to delete user')
    }
  })

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortOrder('asc')
    }
  }

  const handleBlockUser = (userId, isBlocked) => {
    const action = isBlocked ? 'unblock' : 'block'
    if (confirm(`Are you sure you want to ${action} this user?`)) {
      if (isBlocked) {
        unblockUserMutation.mutate(userId)
      } else {
        blockUserMutation.mutate(userId)
      }
    }
  }

  const handleDeleteUser = (userId) => {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      deleteUserMutation.mutate(userId)
    }
  }

  const handleBulkAction = (action) => {
    if (selectedUsers.length === 0) {
      toast.error('Please select users first')
      return
    }

    if (action === 'block') {
      if (confirm(`Are you sure you want to block ${selectedUsers.length} users?`)) {
        selectedUsers.forEach(userId => {
          blockUserMutation.mutate(userId)
        })
        setSelectedUsers([])
      }
    } else if (action === 'delete') {
      if (confirm(`Are you sure you want to delete ${selectedUsers.length} users? This action cannot be undone.`)) {
        selectedUsers.forEach(userId => {
          deleteUserMutation.mutate(userId)
        })
        setSelectedUsers([])
      }
    }
  }

  const toggleSelectAll = () => {
    if (selectedUsers.length === users?.data?.data?.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(users?.data?.data?.map(u => u._id) || [])
    }
  }

  const getRoleBadge = (role) => {
    const badges = {
      entrepreneur: 'badge-primary',
      vendor: 'badge-success',
      mentor: 'badge-warning',
      admin: 'badge-danger'
    }
    return badges[role] || 'badge-secondary'
  }

  const getStatusBadge = (status) => {
    return status === 'active' ? 'badge-success' : 'badge-danger'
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
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Users</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['admin-users'])}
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
          <h1 className="heading-2">User Management</h1>
          <p className="text-muted">Manage all users in the system</p>
        </div>
      </div>

      {/* Stats Cards */}
      {userStats?.data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <UserIcon className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Total Users</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.data.total}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircleIcon className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Active Users</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.data.active}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <XCircleIcon className="h-8 w-8 text-red-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Blocked Users</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.data.blocked}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CalendarIcon className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">New This Month</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.data.newThisMonth}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select 
                className="input"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="entrepreneur">Entrepreneurs</option>
                <option value="vendor">Vendors</option>
                <option value="mentor">Mentors</option>
                <option value="admin">Admins</option>
              </select>
              <select 
                className="input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedUsers.length > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {selectedUsers.length} user(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleBulkAction('block')}
                  className="btn-warning btn-sm flex items-center"
                >
                  <ShieldExclamationIcon className="h-4 w-4 mr-2" />
                  Block Selected
                </button>
                <button
                  onClick={() => handleBulkAction('delete')}
                  className="btn-danger btn-sm flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-2" />
                  Delete Selected
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <h2 className="heading-4">
              Users ({users?.data?.data?.length || 0})
            </h2>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                checked={selectedUsers.length === users?.data?.data?.length && users?.data?.data?.length > 0}
                onChange={toggleSelectAll}
              />
              <span className="text-sm text-gray-600">Select All</span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" text="Loading users..." />
            </div>
          ) : users?.data?.data?.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      checked={selectedUsers.length === users?.data?.data?.length && users?.data?.data?.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('name')}
                  >
                    Name
                    {sortBy === 'name' && (
                      <span className="ml-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('createdAt')}
                  >
                    Joined
                    {sortBy === 'createdAt' && (
                      <span className="ml-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.data.data.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        checked={selectedUsers.includes(user._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers([...selectedUsers, user._id])
                          } else {
                            setSelectedUsers(selectedUsers.filter(id => id !== user._id))
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {user.profileImage ? (
                            <img
                              className="h-10 w-10 rounded-full object-cover"
                              src={user.profileImage}
                              alt={user.name}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                              <UserIcon className="h-6 w-6 text-gray-600" />
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.name}
                          </div>
                          {user.businessName && (
                            <div className="text-sm text-gray-500">
                              {user.businessName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        <EnvelopeIcon className="h-4 w-4 mr-2 text-gray-400" />
                        {user.email}
                      </div>
                      {user.contact && (
                        <div className="text-sm text-gray-500 flex items-center mt-1">
                          <PhoneIcon className="h-4 w-4 mr-2 text-gray-400" />
                          {user.contact}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getRoleBadge(user.role)}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getStatusBadge(user.status)}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedUser(user)
                            setShowUserModal(true)
                          }}
                          className="text-primary-600 hover:text-primary-700"
                          title="View details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleBlockUser(user._id, user.status === 'blocked')}
                          disabled={blockUserMutation.isLoading || unblockUserMutation.isLoading}
                          className={`${
                            user.status === 'blocked' 
                              ? 'text-green-600 hover:text-green-700' 
                              : 'text-yellow-600 hover:text-yellow-700'
                          }`}
                          title={user.status === 'blocked' ? 'Unblock user' : 'Block user'}
                        >
                          {user.status === 'blocked' ? (
                            <ShieldCheckIcon className="h-4 w-4" />
                          ) : (
                            <ShieldExclamationIcon className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          disabled={deleteUserMutation.isLoading}
                          className="text-red-600 hover:text-red-700"
                          title="Delete user"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || roleFilter || statusFilter 
                  ? 'No users match your filters.'
                  : 'No users in the system yet.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-medium text-gray-900">User Details</h3>
                <button
                  onClick={() => setShowUserModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  ×
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    {selectedUser.profileImage ? (
                      <img
                        className="h-16 w-16 rounded-full object-cover"
                        src={selectedUser.profileImage}
                        alt={selectedUser.name}
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-full bg-gray-300 flex items-center justify-center">
                        <UserIcon className="h-8 w-8 text-gray-600" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xl font-semibold text-gray-900">
                      {selectedUser.name}
                    </h4>
                    <p className="text-gray-600">{selectedUser.email}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <span className={`badge ${getRoleBadge(selectedUser.role)}`}>
                        {selectedUser.role}
                      </span>
                      <span className={`badge ${getStatusBadge(selectedUser.status)}`}>
                        {selectedUser.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Contact Information</h5>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center">
                        <EnvelopeIcon className="h-4 w-4 mr-2 text-gray-400" />
                        <span>{selectedUser.email}</span>
                      </div>
                      {selectedUser.contact && (
                        <div className="flex items-center">
                          <PhoneIcon className="h-4 w-4 mr-2 text-gray-400" />
                          <span>{selectedUser.contact}</span>
                        </div>
                      )}
                      {selectedUser.location && (
                        <div className="text-gray-600">
                          <strong>Location:</strong> {
                            typeof selectedUser.location === 'string' 
                              ? selectedUser.location 
                              : selectedUser.location.city || selectedUser.location.country || 'Location available'
                          }
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h5 className="font-medium text-gray-900 mb-2">Account Details</h5>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>
                        <strong>User ID:</strong> {selectedUser._id}
                      </div>
                      <div>
                        <strong>Joined:</strong> {formatDate(selectedUser.createdAt)}
                      </div>
                      {selectedUser.businessName && (
                        <div>
                          <strong>Business:</strong> {selectedUser.businessName}
                        </div>
                      )}
                      {selectedUser.cnic && (
                        <div>
                          <strong>CNIC:</strong> {selectedUser.cnic}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t">
                <button
                  onClick={() => setShowUserModal(false)}
                  className="btn-secondary"
                >
                  Close
                </button>
                <button
                  onClick={() => handleBlockUser(selectedUser._id, selectedUser.status === 'blocked')}
                  className={selectedUser.status === 'blocked' ? 'btn-success' : 'btn-warning'}
                >
                  {selectedUser.status === 'blocked' ? 'Unblock User' : 'Block User'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminUsersPage
