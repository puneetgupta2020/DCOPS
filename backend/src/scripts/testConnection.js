const sql = require('mssql');
const envPath = require('fs').existsSync(require('path').join(__dirname, '../../.env'))
  ? require('path').join(__dirname, '../../.env')
  : require('path').join(__dirname, '../.env');
require('dotenv').config({ path: envPath });

const baseConfig = {
  server: process.env.DB_SERVER || '172.19.2.232',
  port: parseInt(process.env.DB_PORT || '1433', 10),
  user: process.env.DB_USER || 'puneet.gupta',
  password: process.env.DB_PASSWORD || 'lpu@123!',
  database: 'DataCenterOps',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    connectTimeout: 10000,
    requestTimeout: 15000
  }
};

async function testConnection() {
  console.log(`Connecting to SQL Server at ${baseConfig.server}:${baseConfig.port} as ${baseConfig.user}...`);
  try {
    const pool = await sql.connect(baseConfig);
    console.log('Successfully connected to SQL Server (master)!');

    const result = await pool.request().query('SELECT @@VERSION as version, DB_NAME() as current_db');
    console.log('Current DB:', result.recordset[0].current_db);
    console.log('SQL Server Version:', result.recordset[0].version.split('\n')[0]);

    const dbs = await pool.request().query('SELECT name FROM sys.databases');
    console.log('Available databases:');
    dbs.recordset.forEach(db => console.log(' - ' + db.name));

    await pool.close();
    console.log('Connection test completed successfully.');
  } catch (err) {
    console.error('Connection failed:', err.message);
    if (err.originalError) {
      console.error('Original error:', err.originalError.message);
    }
  }
}

testConnection();
