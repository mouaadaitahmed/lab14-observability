require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { testConnection } = require('./src/config/db');
const productRoutes = require('./src/routes/product.routes');
const categoryRoutes = require('./src/routes/category.routes');
const authRoutes = require('./src/routes/auth.routes');
const { notFound, errorHandler } = require('./src/middlewares/errorHandler');
const { requestLogger } = require('./src/middlewares/requestLogger');
const { metricsMiddleware, register } = require('./src/middlewares/metrics');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./src/config/swagger');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(requestLogger);
app.use(metricsMiddleware);
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API de gestion de produits avec authentification JWT'
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API en ligne',
    service: 'express-api',
    uptime: process.uptime()
  });
});

app.get('/metrics', async (req, res, next) => {
  try {
    res.setHeader('Content-Type', register.contentType);
    res.status(200).send(await register.metrics());
  } catch (err) {
    next(err);
  }
});

app.get('/api-docs.json', (req, res) => {
  res.status(200).json(openApiSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
  });
}

if (require.main === module) {
  start();
}

module.exports = app;
