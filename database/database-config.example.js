/**
 * Database Configuration Examples
 *
 * Copy this file and rename to database-config.js
 * Uncomment and configure the database type you're using
 */

// ==================== MySQL Configuration ====================
// const DB_CONFIG = {
//   type: 'mysql',
//   host: 'localhost',
//   port: 3306,
//   user: 'your_username',
//   password: 'your_password',
//   database: 'your_database',
//   table: 'properties', // Optional, default: 'properties'
//   query: 'SELECT * FROM properties WHERE status = "active"', // Optional custom query
// };

// ==================== PostgreSQL Configuration ====================
// const DB_CONFIG = {
//   type: 'postgresql',
//   host: 'localhost',
//   port: 5432,
//   user: 'your_username',
//   password: 'your_password',
//   database: 'your_database',
//   table: 'properties', // Optional, default: 'properties'
//   query: 'SELECT * FROM properties WHERE status = $1', // Optional custom query
// };

// ==================== MongoDB Configuration ====================
// const DB_CONFIG = {
//   type: 'mongodb',
//   connectionString: 'mongodb://localhost:27017',
//   database: 'your_database',
//   collection: 'properties',
//   filter: {}, // Optional query filter, e.g., { status: 'active' }
// };

// ==================== Mock Data (for testing) ====================
const DB_CONFIG = {
  type: 'mock',
  mockDataFile: 'database-mock.json',
};

module.exports = DB_CONFIG;
