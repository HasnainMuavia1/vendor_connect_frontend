import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PhotoIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  CubeIcon,
  TagIcon,
  CurrencyDollarIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { vendorAPI } from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const VendorStorePage = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showProductModal, setShowProductModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [productForm, setProductForm] = useState({
    title: '',
    description: '',
    price: '',
    category: '',
    MOQ: '',
    stock: '',
    images: []
  })
  const [imageFiles, setImageFiles] = useState([])
  const [imagePreview, setImagePreview] = useState([])
  
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  const { data: products, isLoading, error } = useQuery({
    queryKey: ['vendor-products', { 
      search: searchTerm || undefined,
      category: categoryFilter || undefined,
      status: statusFilter || undefined
    }],
    queryFn: () => vendorAPI.getVendorProducts({ 
      search: searchTerm || undefined,
      category: categoryFilter || undefined,
      status: statusFilter || undefined
    }),
    staleTime: 30 * 1000, // 30 seconds
  })

  const { data: storeStats } = useQuery({
    queryKey: ['vendor-store-stats'],
    queryFn: () => vendorAPI.getStoreStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const addProductMutation = useMutation({
    mutationFn: (productData) => vendorAPI.addProduct(productData),
    onSuccess: () => {
      toast.success('Product added successfully!')
      queryClient.invalidateQueries(['vendor-products'])
      queryClient.invalidateQueries(['vendor-store-stats'])
      resetForm()
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to add product')
    }
  })

  const updateProductMutation = useMutation({
    mutationFn: ({ productId, productData }) => vendorAPI.updateProduct(productId, productData),
    onSuccess: () => {
      toast.success('Product updated successfully!')
      queryClient.invalidateQueries(['vendor-products'])
      queryClient.invalidateQueries(['vendor-store-stats'])
      resetForm()
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update product')
    }
  })

  const deleteProductMutation = useMutation({
    mutationFn: (productId) => vendorAPI.deleteProduct(productId),
    onSuccess: () => {
      toast.success('Product deleted successfully')
      queryClient.invalidateQueries(['vendor-products'])
      queryClient.invalidateQueries(['vendor-store-stats'])
    },
    onError: (error) => {
      toast.error('Failed to delete product')
    }
  })

  const uploadImageMutation = useMutation({
    mutationFn: (formData) => vendorAPI.uploadProductImage(formData),
    onError: (error) => {
      toast.error('Failed to upload image')
    }
  })

  const resetForm = () => {
    setProductForm({
      title: '',
      description: '',
      price: '',
      category: '',
      MOQ: '',
      stock: '',
      images: []
    })
    setImageFiles([])
    setImagePreview([])
    setEditingProduct(null)
    setShowProductModal(false)
  }

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length + imagePreview.length > 5) {
      toast.error('Maximum 5 images allowed')
      return
    }

    setImageFiles([...imageFiles, ...files])
    
    // Create preview URLs
    const newPreviews = files.map(file => URL.createObjectURL(file))
    setImagePreview([...imagePreview, ...newPreviews])
  }

  const removeImage = (index) => {
    const newFiles = imageFiles.filter((_, i) => i !== index)
    const newPreviews = imagePreview.filter((_, i) => i !== index)
    
    // Revoke URL to prevent memory leaks
    URL.revokeObjectURL(imagePreview[index])
    
    setImageFiles(newFiles)
    setImagePreview(newPreviews)
  }

  const handleSubmitProduct = async (e) => {
    e.preventDefault()
    
    try {
      let imageUrls = [...productForm.images]
      
      // Upload new images to Cloudinary
      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const formData = new FormData()
          formData.append('image', file)
          formData.append('folder', 'products')
          
          const response = await uploadImageMutation.mutateAsync(formData)
          imageUrls.push(response.data.url)
        }
      }

      const productData = {
        ...productForm,
        price: parseFloat(productForm.price),
        MOQ: parseInt(productForm.MOQ),
        stock: parseInt(productForm.stock),
        images: imageUrls
      }

      if (editingProduct) {
        updateProductMutation.mutate({ 
          productId: editingProduct._id, 
          productData 
        })
      } else {
        addProductMutation.mutate(productData)
      }
    } catch (error) {
      toast.error('Failed to process product')
    }
  }

  const handleEditProduct = (product) => {
    setEditingProduct(product)
    setProductForm({
      title: product.title,
      description: product.description,
      price: product.price.toString(),
      category: product.category,
      MOQ: product.MOQ.toString(),
      stock: product.stock.toString(),
      images: product.images || []
    })
    setImageFiles([])
    setImagePreview([])
    setShowProductModal(true)
  }

  const handleDeleteProduct = (productId) => {
    if (confirm('Are you sure you want to delete this product?')) {
      deleteProductMutation.mutate(productId)
    }
  }

  const categories = [
    'Electronics', 'Clothing', 'Food & Beverages', 'Home & Garden',
    'Health & Beauty', 'Sports & Outdoors', 'Automotive', 'Books',
    'Toys & Games', 'Jewelry', 'Art & Crafts', 'Industrial'
  ]

  if (error) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-red-500 mb-4">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Store</h3>
            <p className="text-gray-600 mb-4">{error.message}</p>
            <button 
              onClick={() => queryClient.invalidateQueries(['vendor-products'])}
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
          <h1 className="heading-2">My Store</h1>
          <p className="text-muted">Manage your products and inventory</p>
        </div>
        <button
          onClick={() => setShowProductModal(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Product
        </button>
      </div>

      {/* Stats Cards */}
      {storeStats?.data && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CubeIcon className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Total Products</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {storeStats.data.totalProducts}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ArchiveBoxIcon className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">In Stock</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {storeStats.data.inStock}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Low Stock</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {storeStats.data.lowStock}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CurrencyDollarIcon className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-500">Total Value</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    ${storeStats.data.totalValue?.toLocaleString()}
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
                  placeholder="Search products..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select 
                className="input"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <select 
                className="input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="card">
        <div className="card-header">
          <h2 className="heading-4">
            Products ({products?.data?.data?.length || 0})
          </h2>
        </div>
        <div className="card-body">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" text="Loading products..." />
            </div>
          ) : products?.data?.data?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.data.data.map((product) => (
                <div key={product._id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  <div className="relative h-48 bg-gray-200">
                    {product.images && product.images.length > 0 ? (
                      <img
                        src={product.images[0]}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <PhotoIcon className="h-12 w-12 text-gray-400" />
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <span className={`badge ${
                        product.stock > product.MOQ ? 'badge-success' :
                        product.stock > 0 ? 'badge-warning' : 'badge-danger'
                      }`}>
                        {product.stock > product.MOQ ? 'In Stock' :
                         product.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 mb-2">{product.title}</h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {product.description}
                    </p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Price:</span>
                        <span className="font-medium">${product.price}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">MOQ:</span>
                        <span>{product.MOQ} units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Stock:</span>
                        <span>{product.stock} units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Category:</span>
                        <span className="badge-secondary text-xs">{product.category}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-4 pt-4 border-t">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditProduct(product)}
                          className="text-primary-600 hover:text-primary-700"
                          title="Edit product"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product._id)}
                          disabled={deleteProductMutation.isLoading}
                          className="text-red-600 hover:text-red-700"
                          title="Delete product"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(product.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <CubeIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No products found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || categoryFilter || statusFilter 
                  ? 'No products match your filters.'
                  : 'Start by adding your first product to your store.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button
                  onClick={resetForm}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              
              <form onSubmit={handleSubmitProduct} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      className="input"
                      value={productForm.title}
                      onChange={(e) => setProductForm({...productForm, title: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <select
                      className="input"
                      value={productForm.category}
                      onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                      required
                    >
                      <option value="">Select category...</option>
                      {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    className="input"
                    rows={3}
                    value={productForm.description}
                    onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price ($) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="input"
                      value={productForm.price}
                      onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      MOQ (units) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="input"
                      value={productForm.MOQ}
                      onChange={(e) => setProductForm({...productForm, MOQ: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock (units) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="input"
                      value={productForm.stock}
                      onChange={(e) => setProductForm({...productForm, stock: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Images (Max 5)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageChange}
                    className="input"
                  />
                  
                  {/* Image Previews */}
                  {(imagePreview.length > 0 || productForm.images.length > 0) && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {/* Existing images */}
                      {productForm.images.map((image, index) => (
                        <div key={`existing-${index}`} className="relative">
                          <img
                            src={image}
                            alt={`Product ${index + 1}`}
                            className="w-full h-20 object-cover rounded border"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newImages = productForm.images.filter((_, i) => i !== index)
                              setProductForm({...productForm, images: newImages})
                            }}
                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      
                      {/* New image previews */}
                      {imagePreview.map((preview, index) => (
                        <div key={`preview-${index}`} className="relative">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-20 object-cover rounded border"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addProductMutation.isLoading || updateProductMutation.isLoading || uploadImageMutation.isLoading}
                    className="btn-primary flex items-center"
                  >
                    {(addProductMutation.isLoading || updateProductMutation.isLoading || uploadImageMutation.isLoading) ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      editingProduct ? 'Update Product' : 'Add Product'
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

export default VendorStorePage
