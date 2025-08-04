import { useParams } from 'react-router-dom'

const OrderDetailsPage = () => {
  const { orderId } = useParams()

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="card-body">
          <h1 className="heading-2">Order Details</h1>
          <p className="text-muted">Order ID: {orderId}</p>
          <p className="text-gray-600">Detailed order information will be displayed here.</p>
        </div>
      </div>
    </div>
  )
}

export default OrderDetailsPage
