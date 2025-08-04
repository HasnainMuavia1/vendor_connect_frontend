import { useParams } from 'react-router-dom'

const VendorDetailsPage = () => {
  const { vendorId } = useParams()

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="card-body">
          <h1 className="heading-2">Vendor Details</h1>
          <p className="text-muted">Vendor ID: {vendorId}</p>
          <p className="text-gray-600">Detailed vendor information will be displayed here.</p>
        </div>
      </div>
    </div>
  )
}

export default VendorDetailsPage
