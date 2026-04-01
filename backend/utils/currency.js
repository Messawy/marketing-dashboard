const USD_TO_SAR_RATE = 3.75;

const toSAR = (usd) => parseFloat((usd * USD_TO_SAR_RATE).toFixed(2));

module.exports = { toSAR, USD_TO_SAR_RATE };
