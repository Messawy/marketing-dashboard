require('dotenv').config();

const express = require('express');
const axios = require('axios');
const corsMiddleware = require('./middleware/cors');
const { globalErrorHandler } = require('./utils/errorHandler');

const metaRoutes = require('./routes/meta');
const snapchatRoutes = require('./routes/snapchat');
const googleAdsRoutes = require('./routes/google-ads');
const ga4Routes = require('./routes/ga4');
const tiktokRoutes = require('./routes/tiktok');
const shopifyRoutes = require('./routes/shopify');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(corsMiddleware);
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Platform routes
app.use('/api/meta', metaRoutes);
app.use('/api/snapchat', snapchatRoutes);
app.use('/api/google-ads', googleAdsRoutes);
app.use('/api/ga4', ga4Routes);
app.use('/api/tiktok', tiktokRoutes);
app.use('/api/shopify', shopifyRoutes);

// Blended KPI endpoint
app.get('/api/blended', async (req, res) => {
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({ error: 'start_date and end_date are required' });
  }

  const baseUrl = `http://localhost:${PORT}/api`;

  // Calculate previous period for % change
  const startMs = new Date(start_date).getTime();
  const endMs = new Date(end_date).getTime();
  const periodLength = endMs - startMs;
  const prevStart = new Date(startMs - periodLength - 86400000).toISOString().substring(0, 10);
  const prevEnd = new Date(startMs - 86400000).toISOString().substring(0, 10);

  async function fetchPlatform(platform, params = '') {
    try {
      const response = await axios.get(
        `${baseUrl}/${platform}?start_date=${start_date}&end_date=${end_date}${params}`,
        { timeout: 30000 }
      );
      return response.data;
    } catch (error) {
      return {
        platform,
        status: 'error',
        error: error.message,
        data: null,
      };
    }
  }

  async function fetchPlatformPrev(platform, params = '') {
    try {
      const response = await axios.get(
        `${baseUrl}/${platform}?start_date=${prevStart}&end_date=${prevEnd}${params}`,
        { timeout: 30000 }
      );
      return response.data;
    } catch {
      return { data: null };
    }
  }

  // Fetch all platforms in parallel (current + previous period)
  const [meta, snapchat, googleAds, tiktok, shopify, metaPrev, snapchatPrev, googleAdsPrev] =
    await Promise.all([
      fetchPlatform('meta', '&level=campaign'),
      fetchPlatform('snapchat', '&level=campaign'),
      fetchPlatform('google-ads', '&level=campaign'),
      fetchPlatform('tiktok', '&level=campaign'),
      fetchPlatform('shopify'),
      fetchPlatformPrev('meta', '&level=campaign'),
      fetchPlatformPrev('snapchat', '&level=campaign'),
      fetchPlatformPrev('google-ads', '&level=campaign'),
    ]);

  function sumMetrics(platformData) {
    if (!platformData?.data || !Array.isArray(platformData.data)) return { spend: 0, conversions: 0 };
    return platformData.data.reduce(
      (acc, row) => ({
        spend: acc.spend + (row.spend || 0),
        conversions: acc.conversions + (row.conversions || 0),
      }),
      { spend: 0, conversions: 0 }
    );
  }

  function avgRoas(platformData) {
    if (!platformData?.data || !Array.isArray(platformData.data) || platformData.data.length === 0) return 0;
    const total = platformData.data.reduce((sum, row) => sum + (row.roas_platform || 0), 0);
    return parseFloat((total / platformData.data.length).toFixed(2));
  }

  function pctChange(current, previous) {
    if (!previous || previous === 0) return null;
    return parseFloat((((current - previous) / previous) * 100).toFixed(1));
  }

  const metaMetrics = sumMetrics(meta);
  const snapMetrics = sumMetrics(snapchat);
  const googleMetrics = sumMetrics(googleAds);
  const tiktokMetrics = sumMetrics(tiktok);

  const metaPrevMetrics = sumMetrics(metaPrev);
  const snapPrevMetrics = sumMetrics(snapchatPrev);
  const googlePrevMetrics = sumMetrics(googleAdsPrev);

  const totalSpend = parseFloat(
    (metaMetrics.spend + snapMetrics.spend + googleMetrics.spend + tiktokMetrics.spend).toFixed(2)
  );
  const totalConversions = metaMetrics.conversions + snapMetrics.conversions + googleMetrics.conversions + tiktokMetrics.conversions;

  const prevTotalSpend = metaPrevMetrics.spend + snapPrevMetrics.spend + googlePrevMetrics.spend;
  const prevTotalConversions = metaPrevMetrics.conversions + snapPrevMetrics.conversions + googlePrevMetrics.conversions;

  const shopifyRevenue = shopify?.status === 'success' ? shopify.data?.revenue : null;
  const blendedRoas = shopifyRevenue ? parseFloat(((totalSpend / shopifyRevenue) * 100).toFixed(1)) : null;

  const platforms = [
    {
      platform: 'meta',
      status: meta.status,
      error: meta.error || null,
      spend: metaMetrics.spend,
      conversions: metaMetrics.conversions,
      cost_per_conversion: metaMetrics.conversions > 0
        ? parseFloat((metaMetrics.spend / metaMetrics.conversions).toFixed(2)) : 0,
      roas_platform: avgRoas(meta),
      roas_shopify: shopifyRevenue ? parseFloat((shopifyRevenue / metaMetrics.spend).toFixed(2)) : null,
      spend_change: pctChange(metaMetrics.spend, metaPrevMetrics.spend),
      conversions_change: pctChange(metaMetrics.conversions, metaPrevMetrics.conversions),
    },
    {
      platform: 'snapchat',
      status: snapchat.status,
      error: snapchat.error || null,
      spend: snapMetrics.spend,
      conversions: snapMetrics.conversions,
      cost_per_conversion: snapMetrics.conversions > 0
        ? parseFloat((snapMetrics.spend / snapMetrics.conversions).toFixed(2)) : 0,
      roas_platform: avgRoas(snapchat),
      roas_shopify: shopifyRevenue ? parseFloat((shopifyRevenue / snapMetrics.spend).toFixed(2)) : null,
      spend_change: pctChange(snapMetrics.spend, snapPrevMetrics.spend),
      conversions_change: pctChange(snapMetrics.conversions, snapPrevMetrics.conversions),
    },
    {
      platform: 'google_ads',
      status: googleAds.status,
      error: googleAds.error || null,
      spend: googleMetrics.spend,
      conversions: googleMetrics.conversions,
      cost_per_conversion: googleMetrics.conversions > 0
        ? parseFloat((googleMetrics.spend / googleMetrics.conversions).toFixed(2)) : 0,
      roas_platform: avgRoas(googleAds),
      roas_shopify: shopifyRevenue ? parseFloat((shopifyRevenue / googleMetrics.spend).toFixed(2)) : null,
      spend_change: pctChange(googleMetrics.spend, googlePrevMetrics.spend),
      conversions_change: pctChange(googleMetrics.conversions, googlePrevMetrics.conversions),
    },
    {
      platform: 'tiktok',
      status: tiktok.status,
      error: tiktok.message || null,
      spend: 0,
      conversions: 0,
      cost_per_conversion: 0,
      roas_platform: 0,
      roas_shopify: null,
      spend_change: null,
      conversions_change: null,
    },
  ];

  res.json({
    period: { start_date, end_date },
    previous_period: { start_date: prevStart, end_date: prevEnd },
    kpis: {
      total_spend: totalSpend,
      total_spend_change: pctChange(totalSpend, prevTotalSpend),
      shopify_revenue: shopifyRevenue ?? 'Pending',
      blended_roas: blendedRoas ?? 'Pending',
      total_conversions: totalConversions,
      total_conversions_change: pctChange(totalConversions, prevTotalConversions),
    },
    platforms,
  });
});

// Global error handler
app.use(globalErrorHandler);

app.listen(PORT, () => {
  console.log(`Aleena Dashboard API running on port ${PORT}`);
});
