export async function loadDashboardData(api, range) {
  const [statsResponse, salesResponse] = await Promise.all([
    api.get('/reports/stats'),
    api.get(`/reports/sales?range=${range}`),
  ]);
  if (!statsResponse.success || !salesResponse.success) {
    throw new Error('Reports could not be loaded. Check the connection and try again.');
  }
  const keys = ['todaySales', 'todayOrders', 'pendingOrders', 'completedOrders', 'revenue'];
  if (!keys.every(key => Number.isFinite(statsResponse.stats?.[key])) ||
      !Array.isArray(statsResponse.popularProducts) || !Array.isArray(salesResponse.chartData)) {
    throw new Error('The report response was incomplete. Please try again.');
  }
  return {
    stats: statsResponse.stats,
    popularProducts: statsResponse.popularProducts,
    chartData: salesResponse.chartData,
  };
}
