const express = require('express');
const axios = require('axios');
const { toSAR } = require('../utils/currency');
const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

let snapAccessToken = process.env.SNAP_ACCESS_TOKEN;
let snapRefreshToken = process.env.SNAP_REFRESH_TOKEN;

async function refreshSnapToken() {
  const response = await axios.post(
    'https://accounts.snapchat.com/login/oauth2/access_token',
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: snapRefreshToken,
      client_id: process.env.SNAP_CLIENT_ID,
      client_secret: process.env.SNAP_CLIENT_SECRET,
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  snapAccessToken = response.data.access_token;
  if (response.data.refresh_token) {
    snapRefreshToken = response.data.refresh_token;
  }

  return snapAccessToken;
}

function snapHeaders(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

async function getCampaigns(token, adAccountId) {
  const url = `https://adsapi.snapchat.com/v1/adaccounts/${adAccountId}/campaigns`;
  const response = await axios.get(url, { headers: snapHeaders(token) });
  return response.data.campaigns?.map((c) => c.campaign) || [];
}

async function getAdSquads(token, campaignId) {
  const url = `https://adsapi.snapchat.com/v1/campaigns/${campaignId}/adsquads`;
  const response = await axios.get(url, { headers: snapHeaders(token) });
  return response.data.adsquads?.map((a) => a.adsquad) || [];
}

async function getAds(token, adSquadId) {
  const url = `https://adsapi.snapchat.com/v1/adsquads/${adSquadId}/ads`;
  const response = await axios.get(url, { headers: snapHeaders(token) });
  return response.data.ads?.map((a) => a.ad) || [];
}

async function getStats(token, entityType, entityId, startDate, endDate) {
  const url = `https://adsapi.snapchat.com/v1/${entityType}/${entityId}/stats`;
  const params = {
    granularity: 'DAY',
    start_time: `${startDate}T00:00:00.000-00:00`,
    end_time: `${endDate}T23:59:59.000-00:00`,
    fields: 'spend,conversion_purchases,conversion_purchases_value',
  };
  const response = await axios.get(url, { headers: snapHeaders(token), params });
  return response.data.timeseries_stats?.[0]?.timeseries_stat?.timeseries || [];
}

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, level = 'campaign' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    const token = await refreshSnapToken();
    const adAccountId = process.env.SNAP_AD_ACCOUNT_ID;
    const campaigns = await getCampaigns(token, adAccountId);
    const allData = [];

    for (const campaign of campaigns) {
      if (level === 'campaign') {
        const stats = await getStats(token, 'campaigns', campaign.id, start_date, end_date);
        for (const day of stats) {
          allData.push({
            date: day.start_time?.substring(0, 10) || '',
            campaign_name: campaign.name,
            spend: toSAR((day.stats?.spend || 0) / 1000000),
            conversions: day.stats?.conversion_purchases || 0,
            cost_per_conversion: day.stats?.conversion_purchases
              ? toSAR((day.stats.spend || 0) / 1000000 / day.stats.conversion_purchases)
              : 0,
            roas_platform: day.stats?.spend
              ? parseFloat(((day.stats.conversion_purchases_value || 0) / ((day.stats.spend || 1) / 1000000)).toFixed(2))
              : 0,
          });
        }
      } else {
        const adSquads = await getAdSquads(token, campaign.id);
        for (const squad of adSquads) {
          if (level === 'adsquad') {
            const stats = await getStats(token, 'adsquads', squad.id, start_date, end_date);
            for (const day of stats) {
              allData.push({
                date: day.start_time?.substring(0, 10) || '',
                campaign_name: campaign.name,
                adsquad_name: squad.name,
                spend: toSAR((day.stats?.spend || 0) / 1000000),
                conversions: day.stats?.conversion_purchases || 0,
                cost_per_conversion: day.stats?.conversion_purchases
                  ? toSAR((day.stats.spend || 0) / 1000000 / day.stats.conversion_purchases)
                  : 0,
                roas_platform: day.stats?.spend
                  ? parseFloat(((day.stats.conversion_purchases_value || 0) / ((day.stats.spend || 1) / 1000000)).toFixed(2))
                  : 0,
              });
            }
          } else if (level === 'ad') {
            const ads = await getAds(token, squad.id);
            for (const ad of ads) {
              const stats = await getStats(token, 'ads', ad.id, start_date, end_date);
              for (const day of stats) {
                allData.push({
                  date: day.start_time?.substring(0, 10) || '',
                  campaign_name: campaign.name,
                  adsquad_name: squad.name,
                  ad_name: ad.name,
                  spend: toSAR((day.stats?.spend || 0) / 1000000),
                  conversions: day.stats?.conversion_purchases || 0,
                  cost_per_conversion: day.stats?.conversion_purchases
                    ? toSAR((day.stats.spend || 0) / 1000000 / day.stats.conversion_purchases)
                    : 0,
                  roas_platform: day.stats?.spend
                    ? parseFloat(((day.stats.conversion_purchases_value || 0) / ((day.stats.spend || 1) / 1000000)).toFixed(2))
                    : 0,
                });
              }
            }
          }
        }
      }
    }

    res.json({
      platform: 'snapchat',
      status: 'success',
      data: allData,
    });
  } catch (error) {
    const errResponse = platformErrorHandler('Snapchat', error);
    res.status(500).json(errResponse);
  }
});

module.exports = router;
