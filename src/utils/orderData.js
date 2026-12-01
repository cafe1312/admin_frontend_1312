export async function loadOrders(api) {
  const response = await api.get('/orders');
  if (!response.success || !Array.isArray(response.orders)) {
    throw new Error(response.message || 'Orders could not be loaded. Please try again.');
  }
  return response.orders;
}

export async function saveOrderStatus(api, orderId, changes) {
  const response = await api.put(`/orders/${orderId}/status`, changes);
  if (!response.success || !response.order) {
    throw new Error(response.message || 'The order was not updated. Please try again.');
  }
  return response.order;
}
