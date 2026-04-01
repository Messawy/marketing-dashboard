const express = require('express');
const axios = require('axios');
const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

const META_API_VERSION = 'v21.0';
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, level = 'campaign' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    const adAccountId = process.env.META_AD_ACCOUNT_ID;
    const accessToken = process.env.META_ACCESS_TOKEN;

    const fields = ['spend', 'actions', 'cost_per_action_type', 'purchase_roas', 'frequency'];
    const breakdownFields = {
      campaign: ['campaign_name'],
      adset: ['campaign_name', 'adset_name'],
      ad: ['campaign_name', 'adset_name', 'ad_name'],
    };

    const allFields = [...fields, ...(breakdownFields[level] || breakdownFields.campaign)];

    const params = {
      access_token: accessToken,
      fields: allFields.join(','),
      time_range: JSON.stringify({ since: start_date, until: end_date }),
      time_increment: 1,
      level: level === 'adset' ? 'adset' : level === 'ad' ? 'ad' : 'campaign',
      limit: 500,
    };

    let allData = [];
    let nextUrl = `${META_BASE_URL}/act_${adAccountId}/insights`;
    let isFirstRequest = true;

    while (nextUrl) {
      const response = await axios.get(nextUrl, { params: isFirstRequest ? params : {} });
      const data = response.data;

      if (data.data) {
        allData = allData.concat(data.data);
      }

      nextUrl = data.paging?.next || null;
      isFirstRequest = false;
    }

    const formatted = allData.map((row) => {
      const purchaseAction = row.actions?.find(
        (a) => a.action_type === 'purchase' || a.action_type === 'omni_purchase'
      );
      const costPerPurchase = row.cost_per_action_type?.find(
        (a) => a.action_type === 'purchase' || a.action_type === 'omni_purchase'
      );
      const roas = row.purchase_roas?.find(
        (a) => a.action_type === 'omni_purchase' || a.action_type === 'purchase'
      );

      const result = {
        date: row.date_start,
        campaign_name: row.campaign_name || '',
        spend: parseFloat(row.spend || 0),
        conversions: parseInt(purchaseAction?.value || 0),
        cost_per_conversion: parseFloat(costPerPurchase?.value || 0),
        roas_platform: parseFloat(roas?.value || 0),
        frequency: parseFloat(row.frequency || 0),
      };

      if (level === 'adset' || level === 'ad') {
        result.adset_name = row.adset_name || '';
      }
      if (level === 'ad') {
        result.ad_name = row.ad_name || '';
      }

      return result;
    });

    res.json({
      platform: 'meta',
      status: 'success',
      data: formatted,
    });
  } catch (error) {
    const errResponse = platformErrorHandler('Meta', error);
    res.status(500).json(errResponse);
  }
});

module.exports = router;
