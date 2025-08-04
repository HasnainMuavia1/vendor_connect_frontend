import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useEffect } from 'react'

// Layout Components
import PublicLayout from './components/layouts/PublicLayout'
import DashboardLayout from './components/layouts/DashboardLayout'

// Public Pages
import LandingPage from './pages/public/LandingPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'

// Dashboard Pages
import EntrepreneurDashboard from './pages/dashboard/EntrepreneurDashboard'
import VendorDashboard from './pages/dashboard/VendorDashboard'
import MentorDashboard from './pages/dashboard/MentorDashboard'
import AdminDashboard from './pages/dashboard/AdminDashboard'

// Feature Pages
import VendorsPage from './pages/vendors/VendorsPage'
import VendorDetailsPage from './pages/vendors/VendorDetailsPage'
import MentorsPage from './pages/mentors/MentorsPage'
import OrdersPage from './pages/orders/OrdersPage'
import OrderDetailsPage from './pages/orders/OrderDetailsPage'
import MessagesPage from './pages/messages/MessagesPage'
import ProfilePage from './pages/profile/ProfilePage'
import NotificationsPage from './pages/notifications/NotificationsPage'
import ReviewsPage from './pages/reviews/ReviewsPage'
import SupportPage from './pages/support/SupportPage'

// Vendor Specific Pages
import ProductsPage from './pages/vendor/ProductsPage'
import VendorOrdersPage from './pages/vendor/VendorOrdersPage'
import VendorReviewsPage from './pages/vendor/VendorReviewsPage'

// Mentor Specific Pages
import SuggestionsPage from './pages/mentor/SuggestionsPage'
import MentorshipPage from './pages/mentor/MentorshipPage'

// Admin Specific Pages
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminVendorsPage from './pages/admin/AdminVendorsPage'
import AdminMentorsPage from './pages/admin/AdminMentorsPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage'

// Components
import ProtectedRoute from './components/auth/ProtectedRoute'
import LoadingSpinner from './components/ui/LoadingSpinner'

function App() {
  const { user, isLoading, checkAuth } = useAuthStore()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<PublicLayout />}>
        <Route index element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
        <Route path="login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="register" element={user ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
      </Route>

      {/* Protected Dashboard Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }>
        {/* Role-based Dashboard Home */}
        <Route index element={<DashboardHome />} />
        
        {/* Common Routes for all authenticated users */}
        <Route path="profile" element={<ProfilePage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="support" element={<SupportPage />} />
        
        {/* Entrepreneur Routes */}
        <Route path="vendors" element={
          <ProtectedRoute allowedRoles={['entrepreneur', 'mentor']}>
            <VendorsPage />
          </ProtectedRoute>
        } />
        <Route path="vendors/:vendorId" element={
          <ProtectedRoute allowedRoles={['entrepreneur', 'mentor']}>
            <VendorDetailsPage />
          </ProtectedRoute>
        } />
        <Route path="mentors" element={
          <ProtectedRoute allowedRoles={['entrepreneur']}>
            <MentorsPage />
          </ProtectedRoute>
        } />
        <Route path="orders" element={
          <ProtectedRoute allowedRoles={['entrepreneur']}>
            <OrdersPage />
          </ProtectedRoute>
        } />
        <Route path="orders/:orderId" element={
          <ProtectedRoute allowedRoles={['entrepreneur']}>
            <OrderDetailsPage />
          </ProtectedRoute>
        } />
        <Route path="reviews" element={
          <ProtectedRoute allowedRoles={['entrepreneur']}>
            <ReviewsPage />
          </ProtectedRoute>
        } />
        
        {/* Vendor Routes */}
        <Route path="products" element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <ProductsPage />
          </ProtectedRoute>
        } />
        <Route path="vendor-orders" element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorOrdersPage />
          </ProtectedRoute>
        } />
        <Route path="vendor-reviews" element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorReviewsPage />
          </ProtectedRoute>
        } />
        
        {/* Mentor Routes */}
        <Route path="suggestions" element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <SuggestionsPage />
          </ProtectedRoute>
        } />
        <Route path="mentorship" element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <MentorshipPage />
          </ProtectedRoute>
        } />
        
        {/* Admin Routes */}
        <Route path="admin/users" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        } />
        <Route path="admin/vendors" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminVendorsPage />
          </ProtectedRoute>
        } />
        <Route path="admin/mentors" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminMentorsPage />
          </ProtectedRoute>
        } />
        <Route path="admin/orders" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminOrdersPage />
          </ProtectedRoute>
        } />
        <Route path="admin/analytics" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminAnalyticsPage />
          </ProtectedRoute>
        } />
      </Route>

      {/* 404 Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

// Component to render role-based dashboard home
function DashboardHome() {
  const { user } = useAuthStore()
  
  switch (user?.role) {
    case 'entrepreneur':
      return <EntrepreneurDashboard />
    case 'vendor':
      return <VendorDashboard />
    case 'mentor':
      return <MentorDashboard />
    case 'admin':
      return <AdminDashboard />
    default:
      return <Navigate to="/login" replace />
  }
}

export default App
