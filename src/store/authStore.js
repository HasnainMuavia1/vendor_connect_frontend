import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'
import websocketService from '../services/websocket'
import toast from 'react-hot-toast'

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,

      // Login action
      login: async (credentials) => {
        set({ isLoading: true })
        try {
          const response = await api.post('/auth/login', credentials)
          const { token, user } = response.data.data
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          })
          
          // Set token in API headers
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          // Connect to WebSocket
          websocketService.connect(token).catch(console.error)
          
          toast.success(`Welcome back, ${user.name}!`)
          return { success: true }
        } catch (error) {
          set({ isLoading: false })
          const message = error.response?.data?.message || 'Login failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Register action
      register: async (userData) => {
        set({ isLoading: true })
        try {
          const response = await api.post('/auth/register', userData)
          const { token, user } = response.data.data
          
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          })
          
          // Set token in API headers
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          // Connect to WebSocket
          websocketService.connect(token).catch(console.error)
          
          toast.success(`Welcome to VendorsConnect, ${user.name}!`)
          return { success: true }
        } catch (error) {
          set({ isLoading: false })
          const message = error.response?.data?.message || 'Registration failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Logout action
      logout: async () => {
        try {
          await api.post('/auth/logout')
        } catch (error) {
          // Continue with logout even if API call fails
          console.error('Logout API error:', error)
        }
        
        // Disconnect WebSocket
        websocketService.disconnect()
        
        // Clear auth state
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        })
        
        // Remove token from API headers
        delete api.defaults.headers.common['Authorization']
        
        toast.success('Logged out successfully')
      },

      // Check authentication status
      checkAuth: async () => {
        const { token } = get()
        
        if (!token) {
          set({ isLoading: false })
          return
        }

        set({ isLoading: true })
        
        try {
          // Set token in API headers
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          const response = await api.get('/auth/me')
          const user = response.data.data.user
          
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          })
          
          // Connect to WebSocket if not already connected
          if (!websocketService.isSocketConnected()) {
            websocketService.connect(token).catch(console.error)
          }
        } catch (error) {
          // Token is invalid, clear auth state
          // Disconnect WebSocket
          websocketService.disconnect()
          
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          })
          
          delete api.defaults.headers.common['Authorization']
        }
      },

      // Update user profile
      updateProfile: async (profileData) => {
        try {
          const response = await api.put('/users/profile', profileData)
          const updatedUser = response.data.data.user
          
          set((state) => ({
            user: { ...state.user, ...updatedUser }
          }))
          
          toast.success('Profile updated successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Profile update failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Change password
      changePassword: async (passwordData) => {
        try {
          await api.post('/auth/change-password', passwordData)
          toast.success('Password changed successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Password change failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Refresh token
      refreshToken: async () => {
        try {
          const response = await api.post('/auth/refresh')
          const { token } = response.data.data
          
          set({ token })
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          return { success: true }
        } catch (error) {
          // Refresh failed, logout user
          get().logout()
          return { success: false }
        }
      },

      // Upload profile image
      uploadProfileImage: async (imageFile) => {
        try {
          const formData = new FormData()
          formData.append('profileImage', imageFile)
          
          const response = await api.post('/users/profile/image', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          })
          
          const profileImage = response.data.data.profileImage
          
          set((state) => ({
            user: { ...state.user, profileImage }
          }))
          
          toast.success('Profile image updated successfully')
          return { success: true, profileImage }
        } catch (error) {
          const message = error.response?.data?.message || 'Image upload failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Delete profile image
      deleteProfileImage: async () => {
        try {
          await api.delete('/users/profile/image')
          
          set((state) => ({
            user: { ...state.user, profileImage: null }
          }))
          
          toast.success('Profile image deleted successfully')
          return { success: true }
        } catch (error) {
          const message = error.response?.data?.message || 'Image deletion failed'
          toast.error(message)
          return { success: false, message }
        }
      },

      // Helper to check if user has specific role
      hasRole: (role) => {
        const { user } = get()
        return user?.role === role
      },

      // Helper to check if user has any of the specified roles
      hasAnyRole: (roles) => {
        const { user } = get()
        return roles.includes(user?.role)
      },
    }),
    {
      name: 'auth-storage',
      getStorage: () => localStorage,
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        // Set token in axios headers when store is rehydrated from localStorage
        if (state?.token) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.token}`
        }
      },
    }
  )
)

export { useAuthStore }
