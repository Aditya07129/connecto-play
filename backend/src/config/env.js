require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_secret_key',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key',
    expiresIn: '24h',
    refreshExpiresIn: '7d',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
    keySecret: process.env.RAZORPAY_KEY_SECRET || 'razorpay_test_secret_placeholder',
  },
  google: {
    mapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
  booking: {
    lockTTLSeconds: 300, // 5 minutes lock for payment
    maxBookingsPerDay: 5,
  },
  geo: {
    defaultRadiusKm: 50,
    maxRadiusKm: 200,
  },
};
