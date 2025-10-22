# Database Validation Setup Guide

This guide explains how to set up and run the **API to Database Validation** tests.

## 📋 Overview

The `api-to-database.spec.js` test validates that:
- ✅ All entities in the Typesense API **exist** in your database
- ✅ Data is consistent between API and database
- ✅ No records are missing from the database

This is the **opposite** of the error validation test:
- **Error validation**: Checks that errored entities are NOT in API ❌
- **Database validation**: Checks that valid API entities ARE in database ✅

---

## 🚀 Quick Start (Mock Data)

### 1. Run with Mock Data (No Database Required)

```bash
# Run only the API-to-database test
npx playwright test api-to-database

# Run all tests
npm test
```

The test will use `database-mock.json` by default.

### 2. Customize Mock Data

Edit `database-mock.json` to match your data structure:

```json
[
  {
    "id": 1,
    "project_id": "PRJ001",
    "project_name": "Your Project Name",
    "property_name": null,
    "community": "Your Community",
    "city": "Your City"
  }
]
```

---

## 🔧 Production Setup (Real Database)

### Step 1: Install Database Driver

Choose your database type and install the appropriate driver:

#### MySQL
```bash
npm install mysql2
```

#### PostgreSQL
```bash
npm install pg
```

#### MongoDB
```bash
npm install mongodb
```

### Step 2: Configure Database Connection

Edit `tests/api-to-database.spec.js` and update the `DB_CONFIG` object:

#### For MySQL

```javascript
const DB_CONFIG = {
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  user: 'your_username',
  password: 'your_password',
  database: 'your_database',
  table: 'properties',
};
```

#### For PostgreSQL

```javascript
const DB_CONFIG = {
  type: 'postgresql',
  host: 'localhost',
  port: 5432,
  user: 'your_username',
  password: 'your_password',
  database: 'your_database',
  table: 'properties',
};
```

#### For MongoDB

```javascript
const DB_CONFIG = {
  type: 'mongodb',
  connectionString: 'mongodb://localhost:27017',
  database: 'your_database',
  collection: 'properties',
};
```

### Step 3: Update Database Connection Function

In `tests/api-to-database.spec.js`, find the `fetchFromDatabase()` function and uncomment the relevant implementation:

#### For MySQL

```javascript
async function fetchFromDatabase() {
  const { fetchFromMySQL } = require('../database/mysql-connector');
  return await fetchFromMySQL(DB_CONFIG);
}
```

#### For PostgreSQL

```javascript
async function fetchFromDatabase() {
  const { fetchFromPostgreSQL } = require('../database/postgresql-connector');
  return await fetchFromPostgreSQL(DB_CONFIG);
}
```

#### For MongoDB

```javascript
async function fetchFromDatabase() {
  const { fetchFromMongoDB } = require('../database/mongodb-connector');
  return await fetchFromMongoDB(DB_CONFIG);
}
```

### Step 4: Run Tests

```bash
npm test
```

---

## 📊 Test Output

### Success Example

```
======================================================================
  VALIDATING: API Data → Database
======================================================================

  ✅ FOUND in DB: "Al Raha garden"
  ✅ FOUND in DB: "Pixel"
  ✅ FOUND in DB: "Marina Square"

======================================================================
📊 VALIDATION SUMMARY:
======================================================================
  ✅ Found in Database: 142 (100.00%)
  ❌ Missing from Database: 0 (0.00%)
  📊 Total API Records Validated: 142
======================================================================

🎉 SUCCESS! All API entities exist in the Database.
```

### Failure Example

```
======================================================================
📊 VALIDATION SUMMARY:
======================================================================
  ✅ Found in Database: 140 (98.59%)
  ❌ Missing from Database: 2 (1.41%)
  📊 Total API Records Validated: 142
======================================================================

⚠️  WARNING! 2 API entities are missing from the Database!

Missing Records:
  - "New Project A" (ID: PRJ123)
  - "New Project B" (ID: PRJ124)
```

---

## 📁 Generated Reports

After running tests, these reports are created:

### 1. `api-to-database-validation-report.json`

Main validation report with:
- Summary statistics
- List of validated records
- Missing records details

```json
{
  "summary": {
    "totalApiRecords": 142,
    "totalDatabaseRecords": 140,
    "foundInDatabase": 140,
    "missingFromDatabase": 2,
    "matchRate": "98.59%",
    "validationPassed": false
  },
  "missingRecords": [
    {
      "name": "New Project A",
      "id": "PRJ123"
    }
  ]
}
```

### 2. `data-inconsistencies-report.json`

Details any data mismatches between API and database:

```json
{
  "inconsistencies": [
    {
      "name": "Project X",
      "differences": [
        {
          "field": "community",
          "apiValue": "Al Raha",
          "dbValue": "Al Raha Gardens"
        }
      ]
    }
  ]
}
```

### 3. `api-db-statistics-report.json`

Statistical comparison:

```json
{
  "api": {
    "total": 142,
    "withProjectName": 142,
    "withPropertyName": 80
  },
  "database": {
    "total": 140,
    "withProjectName": 140,
    "withPropertyName": 78
  }
}
```

---

## 🎯 Validation Tests

### Test 1: API Accessibility
- Verifies API returns data
- Checks data structure

### Test 2: Database Accessibility
- Verifies database connection
- Confirms data exists

### Test 3: Entity Existence ⭐
- **Main Test**: Validates all API entities exist in database
- Matches by name AND ID
- Reports missing records
- **Fails if any API record is missing from database**

### Test 4: Data Consistency
- Compares field values between API and database
- Reports inconsistencies
- Samples first 10 records

### Test 5: Statistics
- Analyzes record counts
- Compares data completeness
- Identifies gaps

---

## 🔒 Security Best Practices

### 1. Environment Variables

Don't hardcode credentials! Use environment variables:

```javascript
const DB_CONFIG = {
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
};
```

Create `.env` file:
```
DB_HOST=localhost
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=your_database
```

Install dotenv:
```bash
npm install dotenv
```

Load in test:
```javascript
require('dotenv').config();
```

### 2. Git Ignore

Add to `.gitignore`:
```
.env
database-config.js
database-mock.json
*-report.json
```

---

## 🛠️ Custom Queries

### MySQL/PostgreSQL

```javascript
const DB_CONFIG = {
  type: 'mysql',
  // ... other config
  query: `
    SELECT 
      p.*,
      c.name as community_name
    FROM properties p
    LEFT JOIN communities c ON p.community_id = c.id
    WHERE p.status = 'active'
  `,
};
```

### MongoDB

```javascript
const DB_CONFIG = {
  type: 'mongodb',
  // ... other config
  filter: {
    status: 'active',
    created_at: { $gte: new Date('2025-01-01') }
  },
};
```

---

## 🚨 Troubleshooting

### Database Connection Fails

```
Error: connect ECONNREFUSED
```

**Solution**: Check database is running and connection details are correct.

### No Records Found

```
⚠️ No database mock file found
```

**Solution**: Create `database-mock.json` or configure real database.

### Field Mismatches

```
❌ NOT FOUND in DB
```

**Solution**: Check that database field names match API response fields. Customize matching logic in test.

---

## 📚 Advanced Usage

### Custom Field Mapping

If your database fields differ from API fields:

```javascript
const dbRecord = databaseData.find((record) => {
  // Custom mapping
  const dbName = record.name || record.project_title;
  const apiName = apiRecord.project_name;
  return dbName?.toLowerCase() === apiName?.toLowerCase();
});
```

### Multiple Database Tables

```javascript
async function fetchFromDatabase() {
  const projects = await queryMySQL(DB_CONFIG, 'SELECT * FROM projects');
  const properties = await queryMySQL(DB_CONFIG, 'SELECT * FROM properties');
  return [...projects, ...properties];
}
```

---

## 📊 Comparison: Both Validation Tests

| Feature | Error Validation | Database Validation |
|---------|-----------------|---------------------|
| **Purpose** | Ensure errors are blocked | Ensure valid data exists |
| **Source** | errors.csv | Typesense API |
| **Target** | Typesense API | Database |
| **Logic** | Should NOT be in API | SHOULD be in Database |
| **Success** | 0% found in API | 100% found in Database |
| **File** | `api-validation.spec.js` | `api-to-database.spec.js` |

---

## ✅ Quick Commands

```bash
# Run only database validation test
npx playwright test api-to-database

# Run only error validation test  
npx playwright test api-validation

# Run all tests
npm test

# Run with UI
npx playwright test api-to-database --ui

# View report
npx playwright show-report
```

---

**Need help?** Check the example connectors in the `database/` directory.

