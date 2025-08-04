import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  QuestionMarkCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ExclamationTriangleIcon,
  ChatBubbleLeftEllipsisIcon,
  TicketIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { supportAPI } from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const SupportPage = () => {
  const [activeTab, setActiveTab] = useState('faq') // faq, tickets, new-ticket
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedFAQ, setExpandedFAQ] = useState({})
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: '',
    priority: 'medium',
    message: ''
  })
  
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: faqs, isLoading: faqsLoading, error: faqsError } = useQuery({
    queryKey: ['support-faqs', { search: searchTerm || undefined }],
    queryFn: () => supportAPI.getFAQs({ search: searchTerm || undefined }),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  const { data: tickets, isLoading: ticketsLoading, error: ticketsError } = useQuery({
    queryKey: ['support-tickets'],
    queryFn: () => supportAPI.getMyTickets(),
    staleTime: 30 * 1000, // 30 seconds
    enabled: activeTab === 'tickets'
  })

  const submitTicketMutation = useMutation({
    mutationFn: (ticketData) => supportAPI.submitTicket(ticketData),
    onSuccess: () => {
      toast.success('Support ticket submitted successfully!')
      queryClient.invalidateQueries(['support-tickets'])
      setTicketForm({
        subject: '',
        category: '',
        priority: 'medium',
        message: ''
      })
      setActiveTab('tickets')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to submit ticket')
    }
  })

  const toggleFAQ = (faqId) => {
    setExpandedFAQ(prev => ({
      ...prev,
      [faqId]: !prev[faqId]
    }))
  }

  const handleSubmitTicket = (e) => {
    e.preventDefault()
    if (!ticketForm.subject.trim() || !ticketForm.message.trim() || !ticketForm.category) {
      toast.error('Please fill in all required fields')
      return
    }
    submitTicketMutation.mutate(ticketForm)
  }

  const getStatusBadge = (status) => {
    const badges = {
      open: 'badge-primary',
      in_progress: 'badge-warning',
      resolved: 'badge-success',
      closed: 'badge-secondary'
    }
    return badges[status] || 'badge-secondary'
  }

  const getPriorityBadge = (priority) => {
    const badges = {
      low: 'badge-secondary',
      medium: 'badge-warning',
      high: 'badge-danger',
      urgent: 'badge-danger'
    }
    return badges[priority] || 'badge-secondary'
  }

  const categories = [
    'Account Issues',
    'Technical Support',
    'Billing & Payments',
    'Product Questions',
    'Feature Request',
    'Bug Report',
    'General Inquiry'
  ]

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="heading-2">Support Center</h1>
          <p className="text-muted">Get help and submit support tickets</p>
        </div>
        <button
          onClick={() => setActiveTab('new-ticket')}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          New Ticket
        </button>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="card-header">
          <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('faq')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'faq'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              FAQ
            </button>
            <button
              onClick={() => setActiveTab('tickets')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'tickets'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              My Tickets
            </button>
            <button
              onClick={() => setActiveTab('new-ticket')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'new-ticket'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Submit Ticket
            </button>
          </div>
        </div>
        
        <div className="card-body">
          {/* FAQ Tab */}
          {activeTab === 'faq' && (
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search FAQs..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* FAQ List */}
              {faqsLoading ? (
                <div className="flex items-center justify-center h-64">
                  <LoadingSpinner size="lg" text="Loading FAQs..." />
                </div>
              ) : faqsError ? (
                <div className="text-center py-12">
                  <div className="text-red-500 mb-4">
                    <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading FAQs</h3>
                  <p className="text-gray-600 mb-4">{faqsError.message}</p>
                  <button 
                    onClick={() => queryClient.invalidateQueries(['support-faqs'])}
                    className="btn-primary"
                  >
                    Try Again
                  </button>
                </div>
              ) : faqs?.data?.data?.length > 0 ? (
                <div className="space-y-4">
                  {faqs.data.data.map((faq) => (
                    <div key={faq._id} className="border border-gray-200 rounded-lg">
                      <button
                        onClick={() => toggleFAQ(faq._id)}
                        className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <QuestionMarkCircleIcon className="h-5 w-5 text-primary-600 flex-shrink-0" />
                          <span className="font-medium text-gray-900">{faq.question}</span>
                        </div>
                        {expandedFAQ[faq._id] ? (
                          <ChevronUpIcon className="h-5 w-5 text-gray-400" />
                        ) : (
                          <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                      {expandedFAQ[faq._id] && (
                        <div className="px-6 pb-4 border-t border-gray-100">
                          <div className="pt-4 text-gray-700 leading-relaxed">
                            {faq.answer}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <QuestionMarkCircleIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No FAQs found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {searchTerm ? 'No FAQs match your search.' : 'No FAQs available at the moment.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Tickets Tab */}
          {activeTab === 'tickets' && (
            <div className="space-y-6">
              {ticketsLoading ? (
                <div className="flex items-center justify-center h-64">
                  <LoadingSpinner size="lg" text="Loading tickets..." />
                </div>
              ) : ticketsError ? (
                <div className="text-center py-12">
                  <div className="text-red-500 mb-4">
                    <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Tickets</h3>
                  <p className="text-gray-600 mb-4">{ticketsError.message}</p>
                  <button 
                    onClick={() => queryClient.invalidateQueries(['support-tickets'])}
                    className="btn-primary"
                  >
                    Try Again
                  </button>
                </div>
              ) : tickets?.data?.data?.length > 0 ? (
                <div className="space-y-4">
                  {tickets.data.data.map((ticket) => (
                    <div key={ticket._id} className="border border-gray-200 rounded-lg p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-gray-900">{ticket.subject}</h3>
                            <span className={`badge ${getStatusBadge(ticket.status)}`}>
                              {ticket.status.replace('_', ' ')}
                            </span>
                            <span className={`badge ${getPriorityBadge(ticket.priority)}`}>
                              {ticket.priority}
                            </span>
                          </div>
                          <p className="text-gray-600 mb-3">{ticket.message}</p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center space-x-1">
                              <TicketIcon className="h-4 w-4" />
                              <span>#{ticket._id.slice(-8)}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <ClockIcon className="h-4 w-4" />
                              <span>{formatDate(ticket.createdAt)}</span>
                            </div>
                            <span className="badge-secondary text-xs">{ticket.category}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {ticket.status === 'open' && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                          )}
                          {ticket.status === 'resolved' && (
                            <CheckCircleIcon className="h-5 w-5 text-green-500" />
                          )}
                          {ticket.status === 'closed' && (
                            <XCircleIcon className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                      </div>
                      
                      {ticket.response && (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                          <div className="bg-blue-50 rounded-lg p-4">
                            <div className="flex items-center space-x-2 mb-2">
                              <ChatBubbleLeftEllipsisIcon className="h-4 w-4 text-blue-600" />
                              <span className="text-sm font-medium text-blue-900">Support Response</span>
                            </div>
                            <p className="text-blue-800 text-sm">{ticket.response}</p>
                            {ticket.responseAt && (
                              <p className="text-blue-600 text-xs mt-2">
                                Responded on {formatDate(ticket.responseAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <TicketIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No support tickets</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    You haven't submitted any support tickets yet.
                  </p>
                  <button
                    onClick={() => setActiveTab('new-ticket')}
                    className="mt-4 btn-primary"
                  >
                    Submit Your First Ticket
                  </button>
                </div>
              )}
            </div>
          )}

          {/* New Ticket Tab */}
          {activeTab === 'new-ticket' && (
            <div className="max-w-2xl">
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Submit a Support Ticket</h3>
                <p className="text-gray-600">Describe your issue and we'll get back to you as soon as possible.</p>
              </div>
              
              <form onSubmit={handleSubmitTicket} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <select
                      className="input"
                      value={ticketForm.category}
                      onChange={(e) => setTicketForm({...ticketForm, category: e.target.value})}
                      required
                    >
                      <option value="">Select a category...</option>
                      {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority *
                    </label>
                    <select
                      className="input"
                      value={ticketForm.priority}
                      onChange={(e) => setTicketForm({...ticketForm, priority: e.target.value})}
                      required
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Brief description of your issue"
                    value={ticketForm.subject}
                    onChange={(e) => setTicketForm({...ticketForm, subject: e.target.value})}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message *
                  </label>
                  <textarea
                    className="input"
                    rows={6}
                    placeholder="Please provide detailed information about your issue, including any error messages and steps to reproduce the problem."
                    value={ticketForm.message}
                    onChange={(e) => setTicketForm({...ticketForm, message: e.target.value})}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {ticketForm.message.length}/1000 characters
                  </p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <div className="flex">
                    <QuestionMarkCircleIcon className="h-5 w-5 text-blue-400" />
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">
                        Before submitting a ticket
                      </h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <ul className="list-disc list-inside space-y-1">
                          <li>Check our FAQ section for quick answers</li>
                          <li>Provide as much detail as possible</li>
                          <li>Include screenshots if relevant</li>
                          <li>Mention your browser and device if it's a technical issue</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setTicketForm({
                        subject: '',
                        category: '',
                        priority: 'medium',
                        message: ''
                      })
                      setActiveTab('faq')
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitTicketMutation.isLoading}
                    className="btn-primary flex items-center"
                  >
                    {submitTicketMutation.isLoading ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      'Submit Ticket'
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SupportPage
