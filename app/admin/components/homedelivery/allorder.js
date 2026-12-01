'use client';
import { useRouter } from 'next/navigation'; // ← use this in App Router

import { useEffect, useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import DateRangePicker from '@/components/DateRangePicker';
import OrderBenefits from "@/app/admin/components/order/OrderBenefits";
import 'react-toastify/dist/ReactToastify.css';

const OrdersTable = () => {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [deliveryType, setDeliveryType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [showDeliveryDateModal, setShowDeliveryDateModal] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [orderToUpdate, setOrderToUpdate] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const itemsPerPage = 20;
  const router = useRouter();
  const [filtered, setFiltered] = useState([]);

useEffect(() => {
  const fetchOrders = async () => {
    const res = await fetch('/api/allorders');
    const data = await res.json();

    const homeOrders = data.filter(order =>
      order.delivery_type === 'home' &&
      order.payment_status?.toLowerCase() !== 'payment_initialized'
    );

    setOrders(homeOrders);
    setFiltered(homeOrders);
    setIsLoading(false);
  };
  fetchOrders();
}, []);


  const [dateFilter, setDateFilter] = useState({
    startDate: null,
    endDate: null
  });

  const sendStatusEmail = async (orderId, newStatus, selectedDeliveryDate) => {
    const token = localStorage.getItem('token');
    const res = await fetch('/api/send-order-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        action: 'status_update',
        status: newStatus,
        orderId,
        deliveryDate: selectedDeliveryDate,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Failed to send order status email');
    }
  };

  const updateOrderStatus = async (order, newStatus) => {
    if (newStatus === 'shipped' && order.order_status?.toLowerCase() === 'pending') {
      setOrderToUpdate(order);
      setShowDeliveryDateModal(true);
      return;
    }

    const previousStatus = order.order_status;
    setUpdatingOrderId(order._id);

    try {
      const res = await fetch(`/api/orders/${order._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        throw new Error('Failed to update order status');
      }

      setOrders(prev =>
        prev.map(current =>
          current._id === order._id
            ? { ...current, order_status: newStatus }
            : current
        )
      );
      toast.success('Order Status updated successfully');

      if (newStatus === 'cancelled') {
        try {
            await sendStatusEmail(order._id, newStatus);
            toast.success('Cancellation email sent successfully!');
        } catch (error) {
            console.error('Failed to send cancellation email:', error);
            toast.error('Order cancelled, but the cancellation email failed to send');
        }
      }
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast.error('Failed to update status');
      setOrders(prev =>
        prev.map(current =>
          current._id === order._id
            ? { ...current, order_status: previousStatus }
            : current
        )
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const confirmShippedStatus = async () => {
    if (!deliveryDate || !orderToUpdate) {
      toast.error('Please select a delivery date');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch(`/api/orders/${orderToUpdate._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'shipped', delivery_date: deliveryDate }),
      });

      if (!res.ok) {
        throw new Error('Failed to update order status');
      }

      setOrders(prev =>
        prev.map(current =>
          current._id === orderToUpdate._id
            ? { ...current, order_status: 'shipped', delivery_date: deliveryDate }
            : current
        )
      );

      try {
        await sendStatusEmail(orderToUpdate._id, 'shipped', deliveryDate);
        toast.success('Order shipped and delivery email sent successfully!');
      } catch (error) {
        console.error('Failed to send delivery email:', error);
        toast.error('Order shipped, but the delivery email failed to send');
      }
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast.error('Failed to update order status');
    } finally {
      setIsProcessing(false);
      setShowDeliveryDateModal(false);
      setDeliveryDate('');
      setOrderToUpdate(null);
    }
  };

 useEffect(() => {
  const applyFilters = () => {
    let updated = [...orders];

    if (status) {
      updated = updated.filter(o =>
        o.order_status?.toLowerCase() === status.toLowerCase()
      );
    }

    if (deliveryType) {
      updated = updated.filter(o =>
        o.delivery_type?.toLowerCase() === deliveryType.toLowerCase()
      );
    }

    if (paymentMethod) {
      updated = updated.filter(o =>
        o.payment_method?.toLowerCase() === paymentMethod.toLowerCase()
      );
    }

    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase();
      updated = updated.filter(
        o =>
          o.order_number?.toLowerCase().includes(lower) ||
          o.order_username?.toLowerCase().includes(lower)
      );
    }

    // ✅ Date filter
    if (dateFilter?.startDate && dateFilter?.endDate) {
      const startDate = new Date(dateFilter.startDate);
      const endDate = new Date(dateFilter.endDate);
      endDate.setHours(23, 59, 59, 999); // Include full end date

      updated = updated.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate >= startDate && orderDate <= endDate;
      });
    }

    setFiltered(updated);
  };

  applyFilters();
}, [
  status,
  deliveryType,
  paymentMethod,
  searchTerm,
  orders,
  dateFilter?.startDate,
  dateFilter?.endDate
]);




// Handle date change
  const handleDateChange = ({ startDate, endDate }) => {
    setDateFilter({ startDate, endDate });
    setCurrentPage(0);
  };
  
  const paginatedOrders = filtered.slice(
  currentPage * itemsPerPage,
  (currentPage + 1) * itemsPerPage
);


   // Pagination logic
    const pageCount = Math.ceil(filtered.length / itemsPerPage);
    const paginatedCategories = filtered.slice(
      currentPage * itemsPerPage,
      (currentPage + 1) * itemsPerPage
    );
  
    // Handle page change
    const paginate = (pageIndex) => {
      if (pageIndex >= 0 && pageIndex < pageCount) {
        setCurrentPage(pageIndex);
      }
    };
  
    // Reset current page when filters change
    useEffect(() => {
      setCurrentPage(0);
    }, [status, deliveryType, paymentMethod, searchTerm, orders, dateFilter]);

   


  return (
     <div className="container mx-auto">
      <ToastContainer position="top-right" autoClose={5000} />
      {/* Alert Message */}
      {/* {showAlert && (
        <div className="bg-green-500 text-white px-4 py-2 rounded-md mb-4 mt-5">
          {alertMessage}
        </div>
      )} */}

      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-bold">Home delivery</h2>
       
      </div>

      {isLoading ? (
        <p>Loading order...</p>
      ) : (
        <div className="bg-white shadow-md rounded-lg p-5 h-auto overflow-x-auto">
          {/* Search and Filter Section */}
        {/* Search and Filter Section */}
{/* Search and Filter Section */}
<div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-end mb-4">

  {/* Search Input */}
  <div className="w-full"> 
    <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
    <div className="relative">
      <span className="absolute inset-y-0 left-0 flex items-center pl-3">
        <svg
          className="w-4 h-4 text-gray-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-4.35-4.35M16.65 16.65A7.5 7.5 0 1116.65 2.5a7.5 7.5 0 010 15z"
          />
        </svg>
      </span>
      <input
        type="text"
        placeholder="Search all order..."
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
        className="pl-10 pr-3 py-2 border border-gray-300 rounded-md w-full text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
      />
    </div>
  </div>

  {/* Status Filter */}
  <div className="w-full">
    <label className="block text-sm font-medium text-gray-700 mb-1">Order Status</label>
    <select
      value={status}
      onChange={e => setStatus(e.target.value)}
      className="w-full p-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500 text-sm"
    >
      <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="order placed">Order Placed</option>
          <option value="invoiced">Order Invoiced</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
          <option value="delivered">Delivered</option>
    </select>
  </div>
  {/* Status Filter */}
  {/* <div className="w-full">
    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Type</label>
    <select
      value={deliveryType}
      onChange={e => setDeliveryType(e.target.value)}
      className="w-full p-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500 text-sm"
    >
          <option value="">All Delivery Types</option>
          <option value="home">Home Delivery</option>
          <option value="store_pickup">Store Pickup</option>
       
    </select>
  </div> */}

  <div className="w-full">
    <label className="block text-sm font-medium text-gray-700 mb-1">Payment method</label>
    <select
      value={paymentMethod}
      onChange={e => setPaymentMethod(e.target.value)}
      className="w-full p-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500 text-sm"
    >
          <option value="">All Payment Methods</option>
          <option value="online">Online</option>
          <option value="emi">EMI</option>
          <option value="Cash on Delivery">COD</option>
    </select>
  </div>

  {/* Date Range Picker */}
  <div className="w-full col-span-1 md:col-span-1">
    <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
    <div className="relative w-full max-w-sm">
      <DateRangePicker onDateChange={handleDateChange} />
      {/* {dateFilter.startDate && dateFilter.endDate && (
        <button 
          onClick={clearDateFilter}
          className="mt-2 text-sm text-red-600 hover:text-red-800"
        >
          Clear date filter
        </button>
      )} */}
    </div>
  </div>
</div>



          {/* Categories Table */}
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-300">
              <thead>
                <tr className="bg-gray-200">
                  <th className="p-2">Action</th>
                  <th className="p-2">Order Id</th>
                  <th className="p-2">Order status</th>
                  <th className="p-2">Name</th>
                  <th className="p-2">Amount</th>
                  <th className="p-2">Date</th>
                </tr>
              </thead>
              <tbody>
{paginatedOrders.length ? (
  paginatedOrders.map((o, i) => (
    <tr key={i} className="border-t">
      <td className="p-2 border flex justify-center items-center">
        <button
          onClick={() => router.push(`/admin/homedelivery/${o._id}`)}
          className="flex items-center gap-1 text-sm text-white bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-md transition-all shadow-sm"
        >
          👁 View
        </button>
      </td>
      <td className="p-2 border">{o.order_number}</td>
      <td className="p-2 border">
        <select
          value={o.order_status}
          onChange={e => updateOrderStatus(o, e.target.value)}
          disabled={updatingOrderId === o._id}
          className="border px-2 py-1 rounded-md text-sm disabled:opacity-50"
          aria-label={`Update status for order ${o.order_number}`}
        >
          <option value="pending">Pending</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </td>
      <td className="p-2 border">{o.order_username}</td>
      <td className="p-2 border">
        <div>₹{o.order_amount}</div>
        <OrderBenefits order={o} compact />
      </td>
      <td className="p-2 border">{new Date(o.createdAt).toLocaleDateString()}</td>
    </tr>
  ))
) : (
  <tr>
    <td colSpan="6" className="text-center text-gray-500 p-4">
      No orders found.
    </td>
  </tr>
)}

              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-6 flex-wrap gap-3">
            <div className="text-sm text-gray-600">
              Showing {filtered.length === 0 ? 0 : currentPage * itemsPerPage + 1} to{" "}
              {Math.min((currentPage + 1) * itemsPerPage, filtered.length)} of{" "}
              {filtered.length} entries
            </div>

            <div className="pagination flex items-center space-x-1">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 0}
                className={`px-3 py-1.5 border border-gray-300 rounded-md ${
                  currentPage === 0
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-black bg-white hover:bg-gray-100"
                }`}
                aria-label="Previous page"
              >
                «
              </button>

              {Array.from({ length: pageCount }, (_, i) => (
                <button
                  key={i}
                  onClick={() => paginate(i)}
                  className={`px-3 py-1.5 border border-gray-300 rounded-md ${
                    currentPage === i
                      ? "bg-red-500 text-white"
                      : "text-black bg-white hover:bg-gray-100"
                  }`}
                  aria-label={`Page ${i + 1}`}
                  aria-current={currentPage === i ? "page" : undefined}
                >
                  {i + 1}
                </button>
              ))}

              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === pageCount - 1 || pageCount === 0}
                className={`px-3 py-1.5 border border-gray-300 rounded-md ${
                  currentPage === pageCount - 1 || pageCount === 0
                    ? "text-gray-400 cursor-not-allowed"
                    : "text-black bg-white hover:bg-gray-100"
                }`}
                aria-label="Next page"
              >
                »
              </button>
            </div>
          </div>
        </div>
      )}
      {showDeliveryDateModal && orderToUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-96 rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-4 text-lg font-semibold">Set Delivery Date</h3>
            <p className="mb-4 text-sm text-gray-600">
              Order <b>{orderToUpdate.order_number}</b> for{" "}
              <b>{orderToUpdate.order_username}</b>
            </p>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Expected Delivery Date:
            </label>
            <input
              type="date"
              value={deliveryDate}
              onChange={event => setDeliveryDate(event.target.value)}
              className="mb-4 w-full rounded-md border border-gray-300 p-2"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeliveryDateModal(false);
                  setDeliveryDate('');
                  setOrderToUpdate(null);
                }}
                disabled={isProcessing}
                className="rounded-md bg-gray-300 px-4 py-2 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmShippedStatus}
                disabled={!deliveryDate || isProcessing}
                className="rounded-md bg-red-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {isProcessing ? 'Processing...' : 'Confirm & Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersTable;
