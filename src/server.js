const app = require('./app');
const config = require('./config');
const { sequelize } = require('./models');

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('MySQL connected');

    const server = app.listen(config.port, () => {
      console.log(`Server running on http://localhost:${config.port}`);
      console.log(`Swagger docs:   http://localhost:${config.port}/api-docs`);
    });

    // Close connections cleanly on Ctrl+C / container stop.
    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down...`);
      server.close(async () => {
        await sequelize.close();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    console.error('Did you create the database? Run: npm run db:init');
    process.exit(1);
  }
};

start();
