const express = require('express');
// const axios = require('axios');
// const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

// TikTok Business API Configuration (pending approval)
// const TIKTOK_BASE_URL = 'https://business-api.tiktok.com/open_api/v1.3';
//
// async function getTikTokReport(startDate, endDate, level, advertiserId, accessToken) {
//   const dimensions = {
//     campaign: ['campaign_id'],
//     adgroup: ['campaign_id', 'adgroup_id'],
//     ad: ['campaign_id', 'adgroup_id', 'ad_id'],
//   };
//
//   const response = await axios.get(`${TIKTOK_BASE_URL}/report/integrated/get/`, {
//     headers: {
//       'Access-Token': accessToken,
//       'Content-Type': 'application/json',
//     },
//     params: {
//       advertiser_id: advertiserId,
//       report_type: 'BASIC',
//       data_level: `AUCTION_${level.toUpperCase()}`,
//       dimensions: JSON.stringify(dimensions[level] || dimensions.campaign),
//       metrics: JSON.stringify([
//         'spend', 'conversion', 'cost_per_conversion',
//         'complete_payment_roas', 'campaign_name',
//         'adgroup_name', 'ad_name',
//       ]),
//       start_date: startDate,
//       end_date: endDate,
//       page: 1,
//       page_size: 500,
//     },
//   });
//
//   return response.data.data?.list || [];
// }

router.get('/', async (req, res) => {
  // Placeholder response until TikTok integration is approved
  res.json({
    platform: 'tiktok',
    status: 'pending',
    message: 'TikTok integration pending approval',
    data: [],
  });

  // Full implementation (uncomment when tokens are available):
  // try {
  //   const { start_date, end_date, level = 'campaign' } = req.query;
  //
  //   if (!start_date || !end_date) {
  //     return res.status(400).json({ error: 'start_date and end_date are required' });
  //   }
  //
  //   const advertiserId = process.env.TIKTOK_ADVERTISER_ID;
  //   const accessToken = process.env.TIKTOK_ACCESS_TOKEN;
  //
  //   const rawData = await getTikTokReport(start_date, end_date, level, advertiserId, accessToken);
  //
  //   const formatted = rawData.map((row) => ({
  //     date: row.dimensions?.stat_time_day?.substring(0, 10) || '',
  //     campaign_name: row.metrics?.campaign_name || '',
  //     adgroup_name: row.metrics?.adgroup_name || '',
  //     ad_name: row.metrics?.ad_name || '',
  //     spend: parseFloat(row.metrics?.spend || 0),
  //     conversions: parseInt(row.metrics?.conversion || 0),
  //     cost_per_conversion: parseFloat(row.metrics?.cost_per_conversion || 0),
  //     roas_platform: parseFloat(row.metrics?.complete_payment_roas || 0),
  //   }));
  //
  //   res.json({
  //     platform: 'tiktok',
  //     status: 'success',
  //     data: formatted,
  //   });
  // } catch (error) {
  //   const errResponse = platformErrorHandler('TikTok', error);
  //   res.status(500).json(errResponse);
  // }
});

module.exports = router;
