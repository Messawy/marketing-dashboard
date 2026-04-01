# Aleena Unified Paid Media Dashboard

A unified marketing analytics dashboard for [Aleena](https://shopaleena.com), pulling live data from Meta Ads, Snapchat Ads, Google Ads, and GA4. TikTok Ads and Shopify integrations are scaffolded for future use.

## Stack

- **Backend:** Node.js (Express) on Railway
- **Frontend:** Single HTML file (Chart.js + flatpickr) on Cloudflare Pages

## Quick Start

### Backend

```bash
cd backend
cp .env.example .env
# Fill in your API credentials in .env
# Place your GA4 service-account.json in backend/
npm install
npm run dev
```

The API server starts on `http://localhost:3001`.

### Frontend

Open `frontend/index.html` in a browser, or serve it via any static file server. By default it connects to `http://localhost:3001/api`.

To point at a production backend, edit the `API_BASE` constant at the top of the `<script>` block in `index.html`.

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/health` | Health check |
| `GET /api/meta?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&level=campaign` | Meta Ads data |
| `GET /api/snapchat?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&level=campaign` | Snapchat Ads data (auto-refreshes token, converts USD to SAR) |
| `GET /api/google-ads?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&level=campaign` | Google Ads data |
| `GET /api/ga4?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` | GA4 website behavior data |
| `GET /api/tiktok?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&level=campaign` | TikTok (placeholder) |
| `GET /api/shopify?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` | Shopify (placeholder) |
| `GET /api/blended?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` | Aggregated KPIs across all platforms |

### Level Parameter

- `campaign` (default) — campaign-level breakdown
- `adset` / `adsquad` / `adgroup` — ad set level (name varies by platform)
- `ad` — individual ad level

## Key Notes

- **Snapchat tokens** are auto-refreshed before every API call (they expire every 30 minutes)
- **Snapchat values** are converted from USD to SAR at a fixed rate of 3.75
- **Google Ads** `cost_micros` is divided by 1,000,000 to get SAR
- **GA4 data** has up to a 48-hour delay
- **Per-platform error isolation** — if one platform fails, the rest still load
- **Blended ROAS** is calculated as `(total_spend / shopify_net_revenue) × 100` (spend as % of revenue)

## Deployment

- **Backend:** Deploy to Railway. Set all environment variables from `.env`.
- **Frontend:** Deploy `frontend/` to Cloudflare Pages. Update `API_BASE` to the Railway URL.
