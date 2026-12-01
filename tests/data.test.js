import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDashboardData } from '../src/utils/dashboardData.js';
import { loadOrders, saveOrderStatus } from '../src/utils/orderData.js';

const stats = { todaySales: 0, todayOrders: 0, pendingOrders: 0, completedOrders: 0, revenue: 0 };
test('an empty report stays empty with genuine zero totals', async () => {
  const api = { get: async url => url === '/reports/stats' ? { success: true, stats, popularProducts: [] } : { success: true, chartData: [] } };
  assert.deepEqual(await loadDashboardData(api, 'daily'), { stats, popularProducts: [], chartData: [] });
});
test('API failure or malformed reports never become mock statistics', async () => {
  await assert.rejects(loadDashboardData({ get: async () => ({ success: false }) }, 'daily'), /could not be loaded/);
  await assert.rejects(loadDashboardData({ get: async () => ({ success: true }) }, 'daily'), /incomplete/);
  await assert.rejects(loadDashboardData({ get: async () => { throw new Error('offline'); } }, 'daily'), /offline/);
});
test('failed order reads never return sample orders', async () => {
  await assert.rejects(loadOrders({ get: async () => ({ success: false }) }));
  assert.deepEqual(await loadOrders({ get: async () => ({ success: true, orders: [] }) }), []);
});
test('rejected payment confirmation is surfaced as an error', async () => {
  await assert.rejects(saveOrderStatus({ put: async () => ({ success: false, message: 'Payment not confirmed' }) }, 42, { paymentStatus: 'PAID' }), /Payment not confirmed/);
  await assert.rejects(saveOrderStatus({ put: async () => { throw new Error('offline'); } }, 42, { paymentStatus: 'PAID' }), /offline/);
});
test('successful update returns the server-confirmed state', async () => {
  const order = { id: 42, paymentStatus: 'PAID' };
  assert.deepEqual(await saveOrderStatus({ put: async () => ({ success: true, order }) }, 42, { paymentStatus: 'PAID' }), order);
});
