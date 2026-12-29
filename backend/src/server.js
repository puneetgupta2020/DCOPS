const app = require('./app');
const { initDbConnection } = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  await initDbConnection();

  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  Data Center Operations Backend API is Running!`);
    console.log(`  Local URL:   http://localhost:${PORT}`);
    console.log(`  Healthcheck: http://localhost:${PORT}/api/health`);
    console.log(`  Projects:    http://localhost:${PORT}/api/projects`);
    console.log(`  Assets:      http://localhost:${PORT}/api/assets`);
    console.log(`====================================================`);
  });
}

startServer();
