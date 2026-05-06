const sql = require('mssql');

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,      // 127.0.0.1
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 1433,

  options: {
    encrypt: false,                   // local SQL Server
    trustServerCertificate: true,
  },
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('✅ Connected to SQL Server');
    return pool;
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err);
    throw err;
  });

module.exports = {
  sql,
  poolPromise,
};
