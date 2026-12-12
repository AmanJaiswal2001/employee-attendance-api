const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const routes = require('./routes');
const swaggerSpec = require('./docs/swagger');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(helmet()); // secure HTTP headers
app.use(cors());
app.use(express.json({ limit: '10kb' })); // reject huge bodies
if (config.env !== 'test') app.use(morgan('dev')); // request logging

app.get('/', (req, res) =>
  res.json({ success: true, message: 'Employee Management & Attendance API', docs: '/api-docs' })
);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
