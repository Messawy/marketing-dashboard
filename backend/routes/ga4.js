const express = require('express');
const { BetaAnalyticsDataClient } = require('@google-analytics/data');
const { platformErrorHandler } = require('../utils/errorHandler');

const router = express.Router();

function getClient() {
  return new BetaAnalyticsDataClient({
    keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  });
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${secs}s`;
}

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    const propertyId = process.env.GA4_PROPERTY_ID;
    const client = getClient();

    const [summaryResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [{ startDate: start_date, endDate: end_date }],
      metrics: [
        { name: 'sessions' },
        { name: 'newUsers' },
        { name: 'screenPageViewsPerSession' },
        { name: 'averageSessionDuration' },
        { name: 'bounceRate' },
      ],
    });

    const summaryRow = summaryResponse.rows?.[0]?.metricValues || [];
    const summary = {
      sessions: parseInt(summaryRow[0]?.value || 0),
      new_users: parseInt(summaryRow[1]?.value || 0),
      pages_per_session: parseFloat(parseFloat(summaryRow[2]?.value || 0).toFixed(1)),
      avg_session_duration: formatDuration(parseFloat(summaryRow[3]?.value || 0)),
      bounce_rate: `${parseFloat(parseFloat(summaryRow[4]?.value || 0).toFixed(1))}%`,
    };

    const [landingPagesResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [{ startDate: start_date, endDate: end_date }],
      dimensions: [{ name: 'landingPage' }],
      metrics: [
        { name: 'sessions' },
        { name: 'newUsers' },
        { name: 'bounceRate' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 10,
    });

    const topLandingPages = (landingPagesResponse.rows || []).map((row) => ({
      landing_page: row.dimensionValues[0]?.value || '',
      sessions: parseInt(row.metricValues[0]?.value || 0),
      new_users: parseInt(row.metricValues[1]?.value || 0),
      bounce_rate: `${parseFloat(parseFloat(row.metricValues[2]?.value || 0).toFixed(1))}%`,
    }));

    const [trafficResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [{ startDate: start_date, endDate: end_date }],
      dimensions: [{ name: 'sessionSource' }, { name: 'sessionMedium' }],
      metrics: [
        { name: 'sessions' },
        { name: 'newUsers' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 20,
    });

    const trafficSources = (trafficResponse.rows || []).map((row) => ({
      source: row.dimensionValues[0]?.value || '',
      medium: row.dimensionValues[1]?.value || '',
      sessions: parseInt(row.metricValues[0]?.value || 0),
      new_users: parseInt(row.metricValues[1]?.value || 0),
    }));

    res.json({
      platform: 'ga4',
      status: 'success',
      delay_notice: 'GA4 data has up to 48hr delay',
      summary,
      top_landing_pages: topLandingPages,
      traffic_sources: trafficSources,
    });
  } catch (error) {
    const errResponse = platformErrorHandler('GA4', error);
    res.status(500).json(errResponse);
  }
});

module.exports = router;
