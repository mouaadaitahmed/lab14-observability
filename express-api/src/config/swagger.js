const path = require('path');
const YAML = require('yamljs');
const swaggerJsdoc = require('swagger-jsdoc');

const definition = YAML.load(path.join(__dirname, '..', '..', 'openapi.yaml'));

const spec = swaggerJsdoc({
  definition,
  apis: [path.join(__dirname, '..', 'routes', '*.js')]
});

module.exports = spec;
