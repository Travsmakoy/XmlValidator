/**
 * PostgreSQL Database Connector
 *
 * Installation: npm install pg
 *
 * Usage:
 *   const { fetchFromPostgreSQL } = require('./database/postgresql-connector');
 *   const data = await fetchFromPostgreSQL(config);
 */

/**
 * Fetch data from PostgreSQL database
 * @param {Object} config - Database configuration
 * @param {string} config.host - Database host
 * @param {number} config.port - Database port (default: 5432)
 * @param {string} config.user - Database user
 * @param {string} config.password - Database password
 * @param {string} config.database - Database name
 * @param {string} config.table - Table name (default: 'properties')
 * @returns {Promise<Array>} - Array of records
 */
async function fetchFromPostgreSQL(config) {
  const { Client } = require('pg');

  const client = new Client({
    host: config.host || 'localhost',
    port: config.port || 5432,
    user: config.user,
    password: config.password,
    database: config.database,
  });

  await client.connect();
  console.log('✓ Connected to PostgreSQL database');

  try {
    const tableName = config.table || 'properties';
    const query = config.query || `SELECT * FROM ${tableName}`;

    const result = await client.query(query);
    console.log(`✓ Fetched ${result.rows.length} records from PostgreSQL`);

    return result.rows;
  } finally {
    await client.end();
  }
}

/**
 * Fetch with custom query
 * @param {Object} config - Database configuration
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} - Array of records
 */
async function queryPostgreSQL(config, query, params = []) {
  const { Client } = require('pg');

  const client = new Client({
    host: config.host || 'localhost',
    port: config.port || 5432,
    user: config.user,
    password: config.password,
    database: config.database,
  });

  await client.connect();

  try {
    const result = await client.query(query, params);
    return result.rows;
  } finally {
    await client.end();
  }
}

module.exports = {
  fetchFromPostgreSQL,
  queryPostgreSQL,
};
