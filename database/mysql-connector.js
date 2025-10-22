/**
 * MySQL Database Connector
 *
 * Installation: npm install mysql2
 *
 * Usage:
 *   const { fetchFromMySQL } = require('./database/mysql-connector');
 *   const data = await fetchFromMySQL(config);
 */

/**
 * Fetch data from MySQL database
 * @param {Object} config - Database configuration
 * @param {string} config.host - Database host
 * @param {number} config.port - Database port
 * @param {string} config.user - Database user
 * @param {string} config.password - Database password
 * @param {string} config.database - Database name
 * @param {string} config.table - Table name (default: 'properties')
 * @returns {Promise<Array>} - Array of records
 */
async function fetchFromMySQL(config) {
  const mysql = require('mysql2/promise');

  const connection = await mysql.createConnection({
    host: config.host || 'localhost',
    port: config.port || 3306,
    user: config.user,
    password: config.password,
    database: config.database,
  });

  console.log('✓ Connected to MySQL database');

  try {
    const tableName = config.table || 'properties';
    const query = config.query || `SELECT * FROM ${tableName}`;

    const [rows] = await connection.execute(query);
    console.log(`✓ Fetched ${rows.length} records from MySQL`);

    return rows;
  } finally {
    await connection.end();
  }
}

/**
 * Fetch with custom query
 * @param {Object} config - Database configuration
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} - Array of records
 */
async function queryMySQL(config, query, params = []) {
  const mysql = require('mysql2/promise');

  const connection = await mysql.createConnection({
    host: config.host || 'localhost',
    port: config.port || 3306,
    user: config.user,
    password: config.password,
    database: config.database,
  });

  try {
    const [rows] = await connection.execute(query, params);
    return rows;
  } finally {
    await connection.end();
  }
}

module.exports = {
  fetchFromMySQL,
  queryMySQL,
};
