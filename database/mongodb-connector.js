/**
 * MongoDB Database Connector
 *
 * Installation: npm install mongodb
 *
 * Usage:
 *   const { fetchFromMongoDB } = require('./database/mongodb-connector');
 *   const data = await fetchFromMongoDB(config);
 */

/**
 * Fetch data from MongoDB database
 * @param {Object} config - Database configuration
 * @param {string} config.connectionString - MongoDB connection string
 * @param {string} config.database - Database name
 * @param {string} config.collection - Collection name
 * @param {Object} config.filter - Query filter (default: {})
 * @returns {Promise<Array>} - Array of documents
 */
async function fetchFromMongoDB(config) {
  const { MongoClient } = require('mongodb');

  const client = new MongoClient(config.connectionString);

  try {
    await client.connect();
    console.log('✓ Connected to MongoDB database');

    const db = client.db(config.database);
    const collection = db.collection(config.collection);

    const filter = config.filter || {};
    const documents = await collection.find(filter).toArray();

    console.log(`✓ Fetched ${documents.length} documents from MongoDB`);

    return documents;
  } finally {
    await client.close();
  }
}

/**
 * Fetch with aggregation pipeline
 * @param {Object} config - Database configuration
 * @param {Array} pipeline - Aggregation pipeline
 * @returns {Promise<Array>} - Array of documents
 */
async function aggregateMongoDB(config, pipeline) {
  const { MongoClient } = require('mongodb');

  const client = new MongoClient(config.connectionString);

  try {
    await client.connect();

    const db = client.db(config.database);
    const collection = db.collection(config.collection);

    const documents = await collection.aggregate(pipeline).toArray();

    return documents;
  } finally {
    await client.close();
  }
}

module.exports = {
  fetchFromMongoDB,
  aggregateMongoDB,
};
