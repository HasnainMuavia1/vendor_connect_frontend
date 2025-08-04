import axios from "axios";
import toast from "react-hot-toast";

// Create axios instance
const api = axios.create({
  baseURL: "http://localhost:7000/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle network errors
    if (!error.response) {
      toast.error("Network error. Please check your connection.");
      return Promise.reject(error);
    }

    const { status, data } = error.response;

    // Handle different error status codes
    switch (status) {
      case 401:
        // Unauthorized - token expired or invalid
        if (!originalRequest._retry) {
          originalRequest._retry = true;

          try {
            // Try to refresh token
            const refreshResponse = await api.post("/auth/refresh");
            const { token } = refreshResponse.data.data;

            // Update authorization header
            api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
            originalRequest.headers["Authorization"] = `Bearer ${token}`;

            // Retry original request
            return api(originalRequest);
          } catch (refreshError) {
            // Refresh failed, redirect to login
            delete api.defaults.headers.common["Authorization"];
            window.location.href = "/login";
            return Promise.reject(refreshError);
          }
        }
        break;

      case 403:
        // Forbidden - insufficient permissions
        toast.error("You do not have permission to perform this action.");
        break;

      case 404:
        // Not found
        if (!originalRequest.url.includes("/auth/me")) {
          toast.error("The requested resource was not found.");
        }
        break;

      case 422:
        // Validation errors
        if (data.errors && Array.isArray(data.errors)) {
          data.errors.forEach((err) => toast.error(err.message));
        } else {
          toast.error(data.message || "Validation failed");
        }
        break;

      case 429:
        // Rate limit exceeded
        toast.error("Too many requests. Please try again later.");
        break;

      case 500:
        // Server error
        toast.error("Server error. Please try again later.");
        break;

      default:
        // Generic error message
        toast.error(data.message || "An unexpected error occurred.");
    }

    return Promise.reject(error);
  }
);

// API methods
export const authAPI = {
  login: (credentials) => api.post("/auth/login", credentials),
  register: (userData) => api.post("/auth/register", userData),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  refresh: () => api.post("/auth/refresh"),
  changePassword: (passwordData) =>
    api.post("/auth/change-password", passwordData),
};

export const userAPI = {
  getProfile: () => api.get("/users/profile"),
  updateProfile: (profileData) => api.put("/users/profile", profileData),
  uploadProfileImage: (formData) =>
    api.post("/users/profile/image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteProfileImage: () => api.delete("/users/profile/image"),
  getPublicProfile: (userId) => api.get(`/users/${userId}`),
};

export const vendorAPI = {
  getVendors: (params) => api.get("/vendors", { params }),
  getVendorStore: (vendorId) => api.get(`/vendors/${vendorId}/store`),
  getMyStore: () => api.get("/vendors/store"),
  getVendorProducts: (vendorId, params) =>
    api.get(`/vendors/${vendorId}/products`, { params }),
  acceptVendor: (vendorId) => api.post(`/vendors/${vendorId}/accept`),
  addProduct: (productData) => api.post("/vendors/store/products", productData),
  updateProduct: (productId, productData) =>
    api.put(`/vendors/store/products/${productId}`, productData),
  deleteProduct: (productId) =>
    api.delete(`/vendors/store/products/${productId}`),
  uploadProductImages: (productId, formData) =>
    api.post(`/vendors/store/products/${productId}/images`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadVerificationDocs: (formData) =>
    api.post("/vendors/verification", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const mentorAPI = {
  getMentors: (params) => api.get("/mentors", { params }),
  suggestVendor: (suggestionData) =>
    api.post("/mentors/suggest-vendor", suggestionData),
  getSuggestions: (params) => api.get("/mentors/suggestions", { params }),
  requestConnection: (mentorId, message) => 
    api.post("/mentors/connect", { mentorId, message }),
  getMentorDashboard: () => api.get("/mentors/dashboard"),
  getEntrepreneurSuggestions: (entrepreneurId, params) =>
    api.get(`/mentors/entrepreneurs/${entrepreneurId}/suggestions`, { params }),
  respondToSuggestion: (suggestionId, response) =>
    api.post(`/mentors/suggestions/${suggestionId}/respond`, response),
};

export const messageAPI = {
  getChats: (params) => api.get("/messages/chats", { params }),
  createChat: (chatData) => api.post("/messages/chats", chatData),
  getChatMessages: (chatId, params) =>
    api.get(`/messages/chats/${chatId}/messages`, { params }),
  sendMessage: (messageData) => api.post("/messages", messageData),
  uploadAttachment: (formData) =>
    api.post("/messages/attachments", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  editMessage: (messageId, content) =>
    api.put(`/messages/${messageId}`, { content }),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  addReaction: (messageId, emoji) =>
    api.post(`/messages/${messageId}/reactions`, { emoji }),
  removeReaction: (messageId, emoji) =>
    api.delete(`/messages/${messageId}/reactions/${emoji}`),
};

export const orderAPI = {
  placeOrder: (orderData) => api.post("/orders", orderData),
  getOrders: (params) => api.get("/orders", { params }),
  getOrderDetails: (orderId) => api.get(`/orders/${orderId}`),
  updateOrderStatus: (orderId, status, notes) =>
    api.put(`/orders/${orderId}/status`, { status, notes }),
  uploadOrderDocument: (orderId, formData) =>
    api.post(`/orders/${orderId}/documents`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  cancelOrder: (orderId, reason) =>
    api.post(`/orders/${orderId}/cancel`, { reason }),
  getOrderStats: () => api.get("/orders/stats"),
};

export const reviewAPI = {
  submitReview: (reviewData) => api.post("/reviews", reviewData),
  getVendorReviews: (vendorId, params) =>
    api.get(`/reviews/vendor/${vendorId}`, { params }),
  uploadReviewImages: (reviewId, formData) =>
    api.post(`/reviews/${reviewId}/images`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  respondToReview: (reviewId, response) =>
    api.post(`/reviews/${reviewId}/respond`, { response }),
  markHelpful: (reviewId) => api.post(`/reviews/${reviewId}/helpful`),
  reportReview: (reviewId, reason) =>
    api.post(`/reviews/${reviewId}/report`, { reason }),
  getUserReviews: (params) => api.get("/reviews/my-reviews", { params }),
};

export const notificationAPI = {
  getNotifications: (params) => api.get("/notifications", { params }),
  markAsRead: (notificationId) =>
    api.put(`/notifications/${notificationId}/read`),
  markAllAsRead: () => api.put("/notifications/mark-all-read"),
  deleteNotification: (notificationId) =>
    api.delete(`/notifications/${notificationId}`),
  getUnreadCount: () => api.get("/notifications/unread-count"),
};

export const supportAPI = {
  getFAQs: (params) => api.get("/support/faqs", { params }),
  submitTicket: (ticketData) => api.post("/support/tickets", ticketData),
  getTickets: (params) => api.get("/support/tickets", { params }),
  getTicketDetails: (ticketId) => api.get(`/support/tickets/${ticketId}`),
  getCategories: () => api.get("/support/categories"),
  submitFeedback: (feedbackData) => api.post("/support/feedback", feedbackData),
};

export const adminAPI = {
  getDashboardStats: () => api.get("/admin/dashboard"),
  getUsers: (params) => api.get("/admin/users", { params }),
  updateUserStatus: (userId, status) =>
    api.put(`/admin/users/${userId}/status`, { status }),
  getVendorVerificationQueue: (params) =>
    api.get("/admin/vendors/verification-queue", { params }),
  verifyVendor: (vendorId, verified) =>
    api.put(`/admin/vendors/${vendorId}/verify`, { verified }),
  getMentorVerificationQueue: (params) =>
    api.get("/admin/mentors/verification-queue", { params }),
  verifyMentor: (mentorId, verified) =>
    api.put(`/admin/mentors/${mentorId}/verify`, { verified }),
  getOrders: (params) => api.get("/admin/orders", { params }),
  getAnalytics: (params) => api.get("/admin/analytics", { params }),
};

export default api;
