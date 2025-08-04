import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  PhotoIcon,
  EyeIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import { vendorAPI } from '../../services/api'

const ProductsPage = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')

  const categories = [
    'raw_materials', 'finished_goods', 'machinery', 'tools', 'packaging',
    'electronics', 'textiles', 'food_items', 'chemicals', 'automotive_parts',
    'construction_materials', 'furniture', 'handicrafts', 'jewelry', 'other'
  ]

  const priceUnits = ['piece', 'kg', 'gram', 'liter', 'meter', 'yard', 'dozen', 'set', 'box', 'carton']
  const currencies = ['PKR', 'USD', 'EUR', 'GBP']

  // Fetch products from backend
  const fetchProducts = async () => {
    try {
      setLoading(true)
      const response = await vendorAPI.getMyStore()
      setProducts(response.data.data.products || [])
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  // Filter products based on search and category
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Delete product
  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    
    try {
      await vendorAPI.deleteProduct(productId)
      setProducts(products.filter(p => p._id !== productId))
    } catch (error) {
      console.error('Error deleting product:', error)
      // Error handling is done by the API service
    }
  }

  const formatPrice = (price) => {
    return `${price.currency} ${price.amount}/${price.unit}`
  }

  const formatCategory = (category) => {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="card-body">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="card-body">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="heading-2">My Products</h1>
              <p className="text-gray-600">Manage your product catalog and inventory.</p>
            </div>
            <button 
              onClick={() => setShowAddModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <PlusIcon className="h-5 w-5" />
              Add Product
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10 w-full"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input w-full"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {formatCategory(category)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-12">
            <PhotoIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="heading-4 text-gray-500 mb-2">No Products Found</h3>
            <p className="text-gray-400 mb-6">
              {products.length === 0 
                ? "Start building your catalog by adding your first product."
                : "No products match your current filters."
              }
            </p>
            {products.length === 0 && (
              <button 
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
              >
                Add Your First Product
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <div key={product._id} className="card hover:shadow-lg transition-shadow">
              <div className="relative">
                {product.images && product.images.length > 0 ? (
                  <img 
                    src={product.images.find(img => img.isPrimary)?.url || product.images[0]?.url}
                    alt={product.title}
                    className="w-full h-48 object-cover rounded-t-lg"
                  />
                ) : (
                  <div className="w-full h-48 bg-gray-100 rounded-t-lg flex items-center justify-center">
                    <PhotoIcon className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    product.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              
              <div className="card-body">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg truncate flex-1 mr-2">{product.title}</h3>
                  <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    {formatCategory(product.category)}
                  </span>
                </div>
                
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                  {product.description}
                </p>
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Price:</span>
                    <span className="font-medium">{formatPrice(product.price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Stock:</span>
                    <span className={`font-medium ${
                      product.stock.available > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {product.stock.available} {product.stock.unit}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">MOQ:</span>
                    <span className="font-medium">{product.minimumOrderQuantity}</span>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => setEditingProduct(product)}
                    className="btn-secondary flex-1 flex items-center justify-center gap-1"
                  >
                    <PencilIcon className="h-4 w-4" />
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteProduct(product._id)}
                    className="btn-outline text-red-600 border-red-200 hover:bg-red-50 flex items-center justify-center gap-1"
                  >
                    <TrashIcon className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {(showAddModal || editingProduct) && (
        <ProductModal 
          product={editingProduct}
          categories={categories}
          priceUnits={priceUnits}
          currencies={currencies}
          onClose={() => {
            setShowAddModal(false)
            setEditingProduct(null)
          }}
          onSave={() => {
            fetchProducts()
            setShowAddModal(false)
            setEditingProduct(null)
          }}
        />
      )}
    </div>
  )
}

// Product Modal Component
const ProductModal = ({ product, categories, priceUnits, currencies, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    title: product?.title || '',
    description: product?.description || '',
    category: product?.category || '',
    price: {
      amount: product?.price?.amount || '',
      currency: product?.price?.currency || 'PKR',
      unit: product?.price?.unit || 'piece'
    },
    stock: {
      available: product?.stock?.available || '',
      unit: product?.stock?.unit || 'piece'
    },
    minimumOrderQuantity: product?.minimumOrderQuantity || '',
    leadTime: {
      min: product?.leadTime?.min || '',
      max: product?.leadTime?.max || '',
      unit: product?.leadTime?.unit || 'days'
    },
    tags: product?.tags?.join(', ') || ''
  })
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const formDataToSend = new FormData()
      
      // Add product data
      Object.keys(formData).forEach(key => {
        if (typeof formData[key] === 'object' && formData[key] !== null) {
          Object.keys(formData[key]).forEach(subKey => {
            formDataToSend.append(`${key}.${subKey}`, formData[key][subKey])
          })
        } else {
          formDataToSend.append(key, formData[key])
        }
      })

      // Add images
      images.forEach(image => {
        formDataToSend.append('images', image)
      })

      if (product) {
        await vendorAPI.updateProduct(product._id, formDataToSend)
      } else {
        await vendorAPI.addProduct(formDataToSend)
      }
      
      onSave()
    } catch (error) {
      console.error('Error saving product:', error)
      // Error handling is done by the API service
    } finally {
      setLoading(false)
    }
  }

  const formatCategory = (category) => {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="heading-3 mb-6">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="input w-full"
                  placeholder="Enter product title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="input w-full"
                >
                  <option value="">Select Category</option>
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {formatCategory(category)}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Order Quantity *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.minimumOrderQuantity}
                  onChange={(e) => setFormData({...formData, minimumOrderQuantity: e.target.value})}
                  className="input w-full"
                  placeholder="1"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                required
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="input w-full"
                placeholder="Describe your product..."
              />
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.price.amount}
                  onChange={(e) => setFormData({
                    ...formData, 
                    price: {...formData.price, amount: e.target.value}
                  })}
                  className="input"
                  placeholder="Amount"
                />
                <select
                  value={formData.price.currency}
                  onChange={(e) => setFormData({
                    ...formData, 
                    price: {...formData.price, currency: e.target.value}
                  })}
                  className="input"
                >
                  {currencies.map(currency => (
                    <option key={currency} value={currency}>{currency}</option>
                  ))}
                </select>
                <select
                  value={formData.price.unit}
                  onChange={(e) => setFormData({
                    ...formData, 
                    price: {...formData.price, unit: e.target.value}
                  })}
                  className="input"
                >
                  {priceUnits.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Stock */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Stock *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.stock.available}
                  onChange={(e) => setFormData({
                    ...formData, 
                    stock: {...formData.stock, available: e.target.value}
                  })}
                  className="input"
                  placeholder="Available quantity"
                />
                <select
                  value={formData.stock.unit}
                  onChange={(e) => setFormData({
                    ...formData, 
                    stock: {...formData.stock, unit: e.target.value}
                  })}
                  className="input"
                >
                  {priceUnits.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Lead Time */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Lead Time *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.leadTime.min}
                  onChange={(e) => setFormData({
                    ...formData, 
                    leadTime: {...formData.leadTime, min: e.target.value}
                  })}
                  className="input"
                  placeholder="Min days"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.leadTime.max}
                  onChange={(e) => setFormData({
                    ...formData, 
                    leadTime: {...formData.leadTime, max: e.target.value}
                  })}
                  className="input"
                  placeholder="Max days"
                />
                <select
                  value={formData.leadTime.unit}
                  onChange={(e) => setFormData({
                    ...formData, 
                    leadTime: {...formData.leadTime, unit: e.target.value}
                  })}
                  className="input"
                >
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                  <option value="months">Months</option>
                </select>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                className="input w-full"
                placeholder="e.g. organic, premium, handmade"
              />
            </div>

            {/* Images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Product Images
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setImages(Array.from(e.target.files))}
                className="input w-full"
              />
              <p className="text-sm text-gray-500 mt-1">
                Upload up to 5 images. First image will be the primary image.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="btn-outline flex-1"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary flex-1"
                disabled={loading}
              >
                {loading ? 'Saving...' : (product ? 'Update Product' : 'Add Product')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ProductsPage
