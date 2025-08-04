import { Link } from 'react-router-dom'
import { 
  UsersIcon,
  BuildingStorefrontIcon,
  AcademicCapIcon,
  ShoppingBagIcon,
  ChartBarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

const AdminDashboard = () => {
  const stats = [
    { name: 'Total Users', value: '1,234', icon: UsersIcon, color: 'bg-blue-500' },
    { name: 'Active Vendors', value: '456', icon: BuildingStorefrontIcon, color: 'bg-green-500' },
    { name: 'Verified Mentors', value: '89', icon: AcademicCapIcon, color: 'bg-purple-500' },
    { name: 'Total Orders', value: '2,567', icon: ShoppingBagIcon, color: 'bg-yellow-500' },
  ]

  const pendingActions = [
    { name: 'Vendor Verifications', count: 12, href: '/dashboard/admin/vendors', urgent: true },
    { name: 'Mentor Applications', count: 5, href: '/dashboard/admin/mentors', urgent: false },
    { name: 'User Reports', count: 3, href: '/dashboard/admin/users', urgent: true },
    { name: 'Order Disputes', count: 2, href: '/dashboard/admin/orders', urgent: false },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-red-600 to-red-800 rounded-xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Admin Dashboard ⚡</h1>
        <p className="text-red-100">
          Monitor platform activity, manage users, and ensure quality standards.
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
            <h2 className="heading-4">Pending Actions</h2>
          </div>
          <div className="card-body space-y-3">
            {pendingActions.map((action) => (
              <Link
                key={action.name}
                to={action.href}
                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  action.urgent 
                    ? 'border-red-200 bg-red-50 hover:bg-red-100' 
                    : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center">
                  {action.urgent && (
                    <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
                  )}
                  <span className="font-medium text-gray-900">{action.name}</span>
                </div>
                <span className={`badge ${action.urgent ? 'badge-danger' : 'badge-secondary'}`}>
                  {action.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="heading-4">Quick Actions</h2>
          </div>
          <div className="card-body space-y-3">
            <Link to="/dashboard/admin/analytics" className="btn-primary w-full">
              <ChartBarIcon className="h-5 w-5 mr-2" />
              View Analytics
            </Link>
            <Link to="/dashboard/admin/users" className="btn-secondary w-full">
              <UsersIcon className="h-5 w-5 mr-2" />
              Manage Users
            </Link>
            <Link to="/dashboard/admin/vendors" className="btn-outline w-full">
              <BuildingStorefrontIcon className="h-5 w-5 mr-2" />
              Review Vendors
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
