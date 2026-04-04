const express = require('express');
const { toSAR } = require('../utils/currency');
const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

let snapAccessToken = process.env.SNAP_ACCESS_TOKEN;
let snapRefreshToken = process.env.SNAP_REFRESH_TOKEN;

async function refreshSnapToken() {
  const response = await fetch('https://accounts.snapchat.com/login/oauth2/access_token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: snapRefreshToken,
      client_id: process.env.SNAP_CLIENT_ID,
      client_secret: process.env.SNAP_CLIENT_SECRET,
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(`Snap token refresh failed: ${JSON.stringify(data)}`);

  snapAccessToken = data.access_token;
  if (data.refresh_token) {
    snapRefreshToken = data.refresh_token;
  }

  return snapAccessToken;
}

function snapHeaders(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

// Wrapper that retries once on 401 after refreshing the token
async function snapFetch(url, token) {
  let response = await fetch(url, { headers: snapHeaders(token) });

  if (response.status === 401) {
    const newToken = await refreshSnapToken();
    response = await fetch(url, { headers: snapHeaders(newToken) });
  }

  const data = await response.json();
  if (!response.ok) throw new Error(`Snap API error (${response.status}): ${JSON.stringify(data)}`);
  return data;
}

async function getCampaigns(token, adAccountId) {
  const url = `https://adsapi.snapchat.com/v1/adaccounts/${adAccountId}/campaigns`;
  const data = await snapFetch(url, token);
  return data.campaigns?.map((c) => c.campaign) || [];
}

async function getAdSquads(token, campaignId) {
  const url = `https://adsapi.snapchat.com/v1/campaigns/${campaignId}/adsquads`;
  const data = await snapFetch(url, token);
  return data.adsquads?.map((a) => a.adsquad) || [];
}

async function getAds(token, adSquadId) {
  const url = `https://adsapi.snapchat.com/v1/adsquads/${adSquadId}/ads`;
  const data = await snapFetch(url, token);
  return data.ads?.map((a) => a.ad) || [];
}

async function getStats(token, entityType, entityId, startDate, endDate) {
  const params = new URLSearchParams({
    granularity: 'DAY',
    start_time: `${startDate}T00:00:00.000-00:00`,
    end_time: `${endDate}T23:59:59.000-00:00`,
    fields: 'spend,conversion_purchases,conversion_purchases_value',
  });
  const url = `https://adsapi.snapchat.com/v1/${entityType}/${entityId}/stats?${params}`;
  const data = await snapFetch(url, token);
  return data.timeseries_stats?.[0]?.timeseries_stat?.timeseries || [];
}

function buildRow(day, extras) {
  const spendUsd = (day.stats?.spend || 0) / 1000000;
  const conversions = day.stats?.conversion_purchases || 0;
  const convValue = day.stats?.conversion_purchases_value || 0;

  return {
    date: day.start_time?.substring(0, 10) || '',
    ...extras,
    spend: toSAR(spendUsd),
    conversions,
    cost_per_conversion: conversions > 0 ? toSAR(spendUsd / conversions) : 0,
    roas_platform: spendUsd > 0 ? parseFloat((convValue / spendUsd).toFixed(2)) : 0,
  };
}

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, level = 'campaign' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    // Refresh token upfront to ensure we have a valid one
    const token = await refreshSnapToken();
    const adAccountId = process.env.SNAP_AD_ACCOUNT_ID;
    const campaigns = await getCampaigns(token, adAccountId);
    const allData = [];

    for (const campaign of campaigns) {
      if (level === 'campaign') {
        const stats = await getStats(snapAccessToken, 'campaigns', campaign.id, start_date, end_date);
        for (const day of stats) {
          allData.push(buildRow(day, { campaign_name: campaign.name }));
        }
      } else {
        const adSquads = await getAdSquads(snapAccessToken, campaign.id);
        for (const squad of adSquads) {
          if (level === 'adsquad') {
            const stats = await getStats(snapAccessToken, 'adsquads', squad.id, start_date, end_date);
            for (const day of stats) {
              allData.push(buildRow(day, { campaign_name: campaign.name, adsquad_name: squad.name }));
            }
          } else if (level === 'ad') {
            const ads = await getAds(snapAccessToken, squad.id);
            for (const ad of ads) {
              const stats = await getStats(snapAccessToken, 'ads', ad.id, start_date, end_date);
              for (const day of stats) {
                allData.push(buildRow(day, {
                  campaign_name: campaign.name,
                  adsquad_name: squad.name,
                  ad_name: ad.name,
                }));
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
