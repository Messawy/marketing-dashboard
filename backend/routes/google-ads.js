const express = require('express');
const { GoogleAdsApi } = require('google-ads-api');
const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

function getClient() {
  const client = new GoogleAdsApi({
    client_id: process.env.GOOGLE_ADS_CLIENT_ID,
    client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET,
    developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
  });

  const customerId = process.env.GOOGLE_ADS_CUSTOMER_ID.replace(/-/g, '');

  const customer = client.Customer({
    customer_id: customerId,
    refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN,
  });

  return customer;
}

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, level = 'campaign' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    const customer = getClient();

    let query;
    if (level === 'ad') {
      query = `
        SELECT
          campaign.name,
          ad_group.name,
          ad_group_ad.ad.name,
          segments.date,
          metrics.cost_micros,
          metrics.conversions,
          metrics.cost_per_conversion,
          metrics.conversions_value
        FROM ad_group_ad
        WHERE segments.date BETWEEN '${start_date}' AND '${end_date}'
        ORDER BY segments.date DESC
      `;
    } else if (level === 'adgroup') {
      query = `
        SELECT
          campaign.name,
          ad_group.name,
          segments.date,
          metrics.cost_micros,
          metrics.conversions,
          metrics.cost_per_conversion,
          metrics.conversions_value
        FROM ad_group
        WHERE segments.date BETWEEN '${start_date}' AND '${end_date}'
        ORDER BY segments.date DESC
      `;
    } else {
      query = `
        SELECT
          campaign.name,
          segments.date,
          metrics.cost_micros,
          metrics.conversions,
          metrics.cost_per_conversion,
          metrics.conversions_value
        FROM campaign
        WHERE segments.date BETWEEN '${start_date}' AND '${end_date}'
        ORDER BY segments.date DESC
      `;
    }

    const rows = await customer.query(query);

    const formatted = rows.map((row) => {
      const spend = (row.metrics.cost_micros || 0) / 1000000;
      const conversionsValue = row.metrics.conversions_value || 0;

      const result = {
        date: row.segments.date,
        campaign_name: row.campaign?.name || '',
        spend: parseFloat(spend.toFixed(2)),
        conversions: Math.round(row.metrics.conversions || 0),
        cost_per_conversion: parseFloat((row.metrics.cost_per_conversion / 1000000 || 0).toFixed(2)),
        roas_platform: spend > 0 ? parseFloat((conversionsValue / spend).toFixed(2)) : 0,
      };

      if (level === 'adgroup' || level === 'ad') {
        result.adgroup_name = row.ad_group?.name || '';
      }
      if (level === 'ad') {
        result.ad_name = row.ad_group_ad?.ad?.name || '';
      }

      return result;
    });

    res.json({
      platform: 'google_ads',
      status: 'success',
      data: formatted,
    });
  } catch (error) {
    const errResponse = platformErrorHandler('Google Ads', error);
    res.status(500).json(errResponse);
  }
});

module.exports = router;
