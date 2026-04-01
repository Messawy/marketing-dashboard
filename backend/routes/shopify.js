const express = require('express');
// const axios = require('axios');
// const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

// Shopify Admin API Configuration (pending token)
// const SHOPIFY_API_VERSION = '2024-01';
//
// function shopifyClient() {
//   const storeUrl = process.env.SHOPIFY_STORE_URL;
//   const token = process.env.SHOPIFY_ADMIN_API_TOKEN;
//   const baseUrl = `https://${storeUrl}/admin/api/${SHOPIFY_API_VERSION}`;
//
//   return {
//     get: (endpoint, params = {}) =>
//       axios.get(`${baseUrl}${endpoint}`, {
//         headers: { 'X-Shopify-Access-Token': token, 'Content-Type': 'application/json' },
//         params,
//       }),
//   };
// }
//
// async function getOrders(startDate, endDate) {
//   const client = shopifyClient();
//   const response = await client.get('/orders.json', {
//     created_at_min: `${startDate}T00:00:00Z`,
//     created_at_max: `${endDate}T23:59:59Z`,
//     status: 'any',
//     limit: 250,
//   });
//   return response.data.orders || [];
// }
//
// function calculateMetrics(orders) {
//   const totalOrders = orders.length;
//   const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.total_price || 0), 0);
//   const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;
//
//   const customerIds = orders.map((o) => o.customer?.id).filter(Boolean);
//   const uniqueCustomers = new Set(customerIds);
//   const returningCustomers = customerIds.length - uniqueCustomers.size;
//   const returningRate = customerIds.length > 0
//     ? ((returningCustomers / customerIds.length) * 100).toFixed(1) : '0.0';
//
//   const productCounts = {};
//   orders.forEach((o) => {
//     (o.line_items || []).forEach((item) => {
//       productCounts[item.title] = (productCounts[item.title] || 0) + item.quantity;
//     });
//   });
//   const topProducts = Object.entries(productCounts)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 10)
//     .map(([name, quantity]) => ({ name, quantity }));
//
//   const abandonedCheckouts = orders.filter((o) => o.cart_token && !o.confirmed).length;
//   const cartAbandonmentRate = totalOrders > 0
//     ? ((abandonedCheckouts / (totalOrders + abandonedCheckouts)) * 100).toFixed(1) : '0.0';
//
//   const discountOrders = orders.filter((o) => o.discount_codes?.length > 0);
//   const discountUsage = {};
//   discountOrders.forEach((o) => {
//     (o.discount_codes || []).forEach((dc) => {
//       discountUsage[dc.code] = (discountUsage[dc.code] || 0) + 1;
//     });
//   });
//
//   return {
//     orders: totalOrders,
//     revenue: parseFloat(totalRevenue.toFixed(2)),
//     aov: parseFloat(aov.toFixed(2)),
//     returning_customer_rate: `${returningRate}%`,
//     top_products: topProducts,
//     cart_abandonment_rate: `${cartAbandonmentRate}%`,
//     discount_code_usage: discountUsage,
//   };
// }

router.get('/', async (req, res) => {
  // Placeholder response until Shopify token is configured
  res.json({
    platform: 'shopify',
    status: 'pending',
    message: 'Shopify integration pending token',
    data: {},
  });

  // Full implementation (uncomment when token is available):
  // try {
  //   const { start_date, end_date } = req.query;
  //
  //   if (!start_date || !end_date) {
  //     return res.status(400).json({ error: 'start_date and end_date are required' });
  //   }
  //
  //   const orders = await getOrders(start_date, end_date);
  //   const metrics = calculateMetrics(orders);
  //
  //   res.json({
  //     platform: 'shopify',
  //     status: 'success',
  //     data: metrics,
  //   });
  // } catch (error) {
  //   const errResponse = platformErrorHandler('Shopify', error);
  //   res.status(500).json(errResponse);
  // }
});

module.exports = router;
