# API Validation Suite - Playwright + PostgreSQL

**Comprehensive API and Database validation** using Playwright for automated testing, PostgreSQL for database validation, and Allure for beautiful test reporting.

This project provides four complete validation suites:
1. **Error Exclusion Validation** - Ensures entities with errors are NOT in the Typesense API
2. **Database Validation** - Ensures API property names exist in the PostgreSQL database
3. **XML Combined Validation** - Validates XML feed against both errors and database
4. **Errors-Database Cross-Validation** - Bidirectional validation ensuring no overlap between errors and database

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn

## 🚀 Quick Start

### Installation

```bash
npm install
```

This will install:
- Playwright Test framework
- CSV parser
- Allure Report (beautiful test reports)
- ESLint (code quality)
- Prettier (code formatting)

### Run Tests

```bash
npm test
```

## 📚 Available Scripts

### Testing

```bash
# Run all tests (both error and database validation)
npm test

# Run only error validation (CSV → API)
npx playwright test api-validation

# Run only database validation (API → Database)
npx playwright test api-to-database

# Run only XML combined validation (XML → Errors + Database)
npx playwright test xml-combined-validation

# Run only errors-database cross-validation
npx playwright test errors-database-cross-validation

# Run tests with UI mode
npm run test:ui

# Run tests in headed mode (see browser)
npm run test:headed

# View Playwright HTML report
npm run test:report
```

### Allure Reports 📊

```bash
# Run tests and generate Allure report (all-in-one)
npm run test:allure

# Or step by step:

# 1. Run tests (generates allure-results/)
npm test

# 2. Generate Allure HTML report from results
npm run allure:generate

# 3. Open the Allure report in browser
npm run allure:open

# Quick serve (generate and open in one command)
npm run allure:serve
```

### Code Quality

```bash
# Check code for linting errors
npm run lint

# Fix linting errors automatically
npm run lint:fix

# Format code with Prettier
npm run format

# Check if code is formatted (useful for CI)
npm run format:check
```

## ⚙️ Configuration

### API Endpoint

The API endpoint is configured via environment variables in `.env`:

```javascript
baseURL: process.env.TYPESENSE_API_URL
```

See `.env.example` for configuration template.

### API Credentials

API credentials are loaded from environment variables:

```javascript
const API_CONFIG = {
  COLLECTION_PATH: process.env.TYPESENSE_COLLECTION_PATH,
  API_KEY: process.env.TYPESENSE_API_KEY,
  PER_PAGE: 250,
};
```

**Setup:** Copy `.env.example` to `.env` and add your credentials.

### Database Configuration

Database connection is configured via environment variables:

```javascript
const DB_CONFIG = {
  type: process.env.DB_TYPE || 'postgresql',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  tables: ['projects', 'property', 'phases'],
  ssl: false,
};
```

**Setup:** Configure your database credentials in `.env` file. See `ENVIRONMENT_SETUP.md` for details.

## 🧪 Test Coverage

### Test Suite 1: Typesense Error Exclusion (`api-validation.spec.js`)

Validates that entities with errors are **excluded** from the Typesense API:

1. **API Connection Test** - Validates successful connection to Typesense API
2. **Response Structure Validation** - Checks API response format
3. **Project Name Validation** - Verifies project_name exists in documents
4. **Error Exclusion Validation** - ⭐ **Main test**: Confirms entities with errors are NOT in API
5. **Field Validation** - Validates specific error fields against API data
6. **Error Pattern Analysis** - Analyzes error distribution and patterns

### Test Suite 2: Typesense to Database (`api-to-database.spec.js`) ⚡ REFACTORED

Validates that API property names **exist** in the database using **on-demand queries**:

1. **API Accessibility** - Verifies API returns data
2. **Database Connectivity** - Confirms PostgreSQL connection (projects, property, phases tables)
3. **Property Name Validation** - ⭐ **Main test**: Queries database for each API property name
4. **Data Consistency** - Validates name matching between API and database
5. **Statistical Analysis** - Compares record counts across tables

**Key Features:**
- ✅ **On-demand queries**: Each property name is queried individually (no bulk loading)
- ✅ **Multi-table validation**: Searches across projects, property, and phases tables
- ✅ **Real-time validation**: Always validates against current database state
- ✅ **Scalable**: Works efficiently with databases of any size
- ✅ **Detailed logging**: Shows which table each property was found in

### Test Suite 3: XML Combined Validation (`xml-combined-validation.spec.js`) ⭐ NEW

Comprehensive validation of the **aqaryproperty.com XML feed**:

1. **XML Fetch & Parse** - Downloads and parses complete project feed
2. **Error Exclusion** - ⭐ Validates errored entities are NOT in XML
3. **Database Validation** - ⭐ Validates XML projects exist in database
4. **Combined Reporting** - Generates comprehensive summary

**Key Features:**
- ✅ **Dual validation**: Both error exclusion AND database validation
- ✅ **Live XML feed**: Always validates against current production data
- ✅ **Multi-table search**: Searches across projects, property, and phases
- ✅ **Soft assertions**: Reports data quality issues without failing builds
- ✅ **Detailed reports**: Three JSON reports (error, database, combined)

### Test Suite 4: Errors-Database Cross-Validation (`errors-database-cross-validation.spec.js`) 🔄 NEW

**Bidirectional validation** ensuring data integrity between errors and database:

1. **Data Loading** - Loads errors from CSV and database records (projects, property, phases)
2. **Validation 1: Errors → Database** - ⭐ Ensures entities with errors are NOT in database
3. **Validation 2: Database → Errors** - ⭐ Ensures database entities are NOT in errors CSV
4. **Comprehensive Summary** - Generates combined validation report

**Key Features:**
- ✅ **Bidirectional validation**: Validates both directions (errors→DB and DB→errors)
- ✅ **Complete coverage**: Validates all 3 entity types (Projects, Property, Phases)
- ✅ **Data integrity checks**: Detects overlap issues between error list and database
- ✅ **Detailed reporting**: Shows exactly which entities violate data integrity rules
- ✅ **Three comprehensive reports**: Errors-to-DB, DB-to-Errors, and Combined Summary
- ✅ **Real-time database queries**: Always validates against current database state

## 📊 What Gets Validated

### Error Exclusion Validation
Confirms that entities from `errors.csv` are **correctly excluded** from the API:

- ✅ **119 unique entities** with validation errors
- ✅ **130 total error records**
- ✅ **100% exclusion rate** (all errored entities blocked)

### Database Validation
Confirms that API property names **exist in the database**:

- ✅ **142 API property names** validated
- ✅ **100% found in database** (all property names exist)
- ✅ **Multi-table search**: projects (8), property (206), phases (5) = 219 total records
- ✅ **Match breakdown**: 1 in projects, 141 in property, 0 in phases

### Errors-Database Cross-Validation
Bidirectional validation ensuring **no overlap** between errors and database:

- **Validation 1 (Errors → Database):**
  - ⚠️ **120 unique entities** from errors.csv validated against database
  - ⚠️ **112/120 correctly excluded** (93.33%)
  - ❌ **8/120 incorrectly included** in database (6.67% - data integrity issue)
  
- **Validation 2 (Database → Errors):**
  - ⚠️ **219 database records** validated against errors.csv
  - ⚠️ **211/219 correctly absent** from errors (96.35%)
  - ❌ **8/219 incorrectly in errors** (3.65% - same 8 entities)

- **Data Integrity Status:**
  - ❌ **16 total violations** (8 entities appearing in both errors and database)
  - ❌ Entities that should be cleaned up or have errors resolved

### Error Types Tracked

| Error Type             | Count |
| ---------------------- | ----- |
| State                  | 40    |
| Sub community          | 19    |
| Community              | 15    |
| Project number         | 14    |
| Developer companies cn | 11    |
| Country                | 11    |
| Location URL           | 8     |
| City                   | 7     |
| Unit type              | 3     |
| Property type          | 2     |

## 📁 Generated Reports

### Typesense Error Validation Reports

- `error-exclusion-validation-report.json` - Entities correctly excluded from API
  - Lists all 119 entities that were correctly excluded
  - Breakdown by entity type (Project/Property/Phase)
  - Error field details for each entity

- `field-validation-report.json` - Field-level validation details
  - Specific field errors found in CSV
  - Cross-reference with API data

- `error-analysis-report.json` - Error pattern analysis
  - Errors by entity type
  - Errors by field (Sub community, Country, State, etc.)
  - Statistical breakdown

### Typesense to Database Reports ⚡ REFACTORED

- `api-to-database-validation-report.json` - Property name validation results
  - **validationMethod**: "Database Query per API Property Name"
  - All 142 property names found with their database table locations
  - Match breakdown by table (projects: 1, property: 141, phases: 0)
  - Any missing properties (currently none)

- `data-inconsistencies-report.json` - Name consistency validation
  - Compares exact case matching between API and database
  - Sample validation of 10 properties
  - Case mismatch detection

- `api-db-statistics-report.json` - Statistical comparison
  - API statistics (142 records, all with property names)
  - Database statistics (219 total: 8 projects, 206 properties, 5 phases)
  - Difference analysis

### XML Combined Validation Reports ⭐ NEW

- `xml-error-exclusion-report.json` - XML feed error exclusion results
  - Summary: 69 correctly excluded, 50 incorrectly included (57.98% exclusion rate)
  - List of errored entities found in XML (data quality issues)
  - Breakdown by entity type and error fields

- `xml-database-validation-report.json` - XML to database validation results
  - Project-by-project validation (175 total projects)
  - 50 projects found in database (28.57% match rate)
  - 125 projects missing from database
  - Match statistics by table (projects: 1, property: 49, phases: 0)
  - URLs and metadata for missing projects

- `xml-combined-validation-summary.json` - Combined summary
  - Overall validation status
  - Error exclusion summary
  - Database validation summary
  - Timestamp and source information

### Errors-Database Cross-Validation Reports 🔄 NEW

- `errors-to-database-validation-report.json` - Validation 1 results (Errors → Database)
  - Total error entities validated (120 unique entities)
  - Correctly excluded entities (entities with errors NOT in database)
  - Incorrectly included entities (entities with errors FOUND in database - data issues)
  - Breakdown by entity type (Projects, Property, Phases)
  - Complete details with database IDs and error fields

- `database-to-errors-validation-report.json` - Validation 2 results (Database → Errors)
  - Total database entities validated (219 records)
  - Correctly absent entities (database records NOT in errors)
  - Incorrectly in errors (database records FOUND in errors - data issues)
  - Entity-by-entity validation results
  - Associated error messages and fields

- `errors-database-cross-validation-summary.json` - Comprehensive summary
  - Bidirectional validation results
  - Overall data integrity status
  - Total issues found across both validations
  - Pass/fail status for each validation direction
  - Data quality assessment

### HTML Reports

- `playwright-report/` - Interactive Playwright HTML report (open with `npm run test:report`)
- `allure-report/` - Beautiful Allure test report with history and trends (open with `npm run allure:open`)
  - Test execution timeline
  - Pass/fail statistics with graphs
  - Historical trends
  - Detailed test steps and console logs
  - All 3 test suites with complete logs

## 📖 API Endpoint Details

```
GET {TYPESENSE_API_URL}/collections/properties/documents/search

Query Parameters:
  - q: * (search all)
  - page: 1
  - per_page: 250

Headers:
  - X-TYPESENSE-API-KEY: {TYPESENSE_API_KEY}
```

**Note:** Actual values are loaded from `.env` file. See `ENVIRONMENT_SETUP.md` for configuration.

## 📝 CSV Format

The `errors.csv` file contains:

- **Timestamp** - When the error was detected
- **Tenant ID** - Tenant identifier
- **Entity Type** - Project/Property/Phase
- **Entity Name** - Name of the entity (validated against API)
- **Parent Entity** - Parent entity reference
- **Reference Number** - Entity reference number
- **Field** - Field with validation error
- **Error Message** - Description of the error

## ✅ Validation Logic

### Typesense Error Exclusion Suite

1. Load all error records from `errors.csv`
2. Fetch all documents from Typesense API (with pagination)
3. Cross-reference entity names between errors and API data
4. **Confirm errored entities are NOT in the API** (correct behavior)
5. Generate comprehensive validation reports

### Typesense to Database Validation Suite

1. Fetch all property names from Typesense API (142 records)
2. Connect to PostgreSQL database
3. **For each property name, query database on-demand** across all tables:
   - `SELECT FROM projects WHERE project_name = ?`
   - `SELECT FROM property WHERE property_name = ?`
   - `SELECT FROM phases WHERE phase_name = ?`
4. Track which table each property was found in
5. Report any missing properties and generate detailed reports

**Architecture Benefits:**
- No bulk data loading (memory efficient)
- Real-time validation against live database
- Clear reporting of which table contains each property
- Scalable to any database size

### XML Combined Validation Suite ⭐ NEW

1. Fetch complete project feed from `aqaryproperty.com/investment/investment/project.xml`
2. Parse XML to extract project data (name, URL, description, status, etc.)
3. **Part 1: Error Exclusion**
   - Check each errored entity from `errors.csv`
   - Verify it's NOT in the XML feed
   - Report data quality issues (soft assertions)
4. **Part 2: Database Validation**
   - For each XML project, query PostgreSQL database
   - Search across projects, property, and phases tables
   - Report which projects are missing from database
5. Generate three comprehensive reports (error, database, combined)

### Errors-Database Cross-Validation Suite 🔄 NEW

1. Load error records from `errors.csv` (130 error records, 120 unique entities)
2. Connect to PostgreSQL and load all database records from three tables
3. **Validation 1: Errors → Database (Should NOT exist)**
   - For each entity in errors.csv, search database
   - Entities with errors should NOT be found in database
   - Report any violations (incorrectly included entities)
   - Track correctly excluded entities
4. **Validation 2: Database → Errors (Should NOT have errors)**
   - For each database entity, check if it's in errors.csv
   - Database entities should NOT be in error list
   - Report any violations (entities in both places)
   - Track correctly clean entities
5. **Generate comprehensive summary**
   - Overall data integrity assessment
   - Bidirectional validation results
   - Total issues found (sum of both validation failures)

**Data Integrity Rules:**
- ❌ Entities with errors → Should NOT exist in database
- ❌ Database entities → Should NOT have errors in CSV
- ✅ Perfect data integrity = 0 overlaps in both directions

## 🎯 Expected Results

### Error Exclusion Validation
```
📊 VALIDATION SUMMARY:
  ✅ Correctly Excluded (Good): 119 (100.00%)
  ❌ Incorrectly Included (Bad): 0 (0.00%)
  📊 Total Entities Validated: 119

🎉 SUCCESS! All entities with errors are correctly excluded from the API.
```

### Database Validation
```
📊 VALIDATION SUMMARY:
  ✅ Property Names Found in DB: 142 (100.00%)
  ❌ Property Names Missing from DB: 0 (0.00%)
  📊 Total API Property Names Validated: 142

📊 Matches by Database Table:
   Projects table: 1
   Property table: 141
   Phases table: 0

🎉 SUCCESS! All API property names exist in the Database.
```

### Errors-Database Cross-Validation
```
📊 VALIDATION 1 SUMMARY (Errors → Database):
  ✅ Correctly Excluded: 112 (93.33%)
  ❌ Incorrectly Included: 8 (6.67%)
  📊 Total Entities Validated: 120

⚠️  WARNING! 8 entities with errors were found in database!

📊 VALIDATION 2 SUMMARY (Database → Errors):
  ✅ Correctly Absent from Errors: 211 (96.35%)
  ❌ Incorrectly in Errors: 8 (3.65%)
  📊 Total Database Entities Validated: 219

⚠️  WARNING! 8 database entities were found in errors CSV!

🎯 OVERALL RESULT:
  Total Issues Found: 16
  Data Integrity: ISSUES DETECTED - Overlap exists between errors and database
  ❌ SOME VALIDATIONS FAILED

⚠️ Data Integrity Issues:
  - 8 entities with validation errors still exist in the production database
  - These should be removed or their errors should be resolved
```

## 🛠️ Code Standards

This project follows industry-standard JavaScript coding practices:

- **ESLint** for code quality
- **Prettier** for code formatting
- Single quotes, semicolons, 2-space indentation
- 100 character line length

See [CODING_STANDARDS.md](./CODING_STANDARDS.md) for detailed guidelines.

## 📂 Project Structure

```
XMLVALIDATOR/
├── tests/
│   ├── api-to-errors.spec.js              # Error exclusion validation (CSV → API)
│   ├── api-to-database.spec.js            # Database validation (API → DB) ⚡ REFACTORED
│   ├── xml-combined-validation.spec.js    # XML feed validation ⭐ NEW
│   └── errors-database-cross-validation.spec.js  # Bidirectional errors ↔ DB validation 🔄 NEW
│
├── database/                          # Database connectors
│   ├── mysql-connector.js            # MySQL connector (not used currently)
│   ├── mongodb-connector.js          # MongoDB connector (not used currently)
│   └── postgresql-connector.js       # PostgreSQL connector (legacy, replaced by inline queries)
│
├── errors.csv                         # Error records to validate (130 records)
├── database-mock.json                 # Mock database data for testing
│
├── playwright.config.js               # Playwright configuration with Allure reporter
├── package.json                       # Dependencies and npm scripts
│
├── .eslintrc.json                     # ESLint code quality rules
├── .prettierrc.json                   # Prettier formatting rules
├── .prettierignore                    # Files to ignore for formatting
├── .gitignore                         # Git ignore patterns
│
├── README.md                          # This file - Complete project guide
├── ALLURE_REPORT_GUIDE.md             # Allure reporting documentation
├── CODING_STANDARDS.md                # Code quality guidelines
├── DATABASE_SETUP.md                  # Database connection setup
├── API_TO_DATABASE_VALIDATION.md      # Database validation guide
└── VALIDATION_SUCCESS.md              # Validation results summary
```

### Generated Directories (Git Ignored)

```
├── node_modules/                      # NPM dependencies
├── test-results/                      # Playwright test results
├── playwright-report/                 # HTML test reports
├── allure-results/                    # Allure raw test data
└── allure-report/                     # Allure generated HTML reports
```

## 📊 Allure Features

Allure provides advanced test reporting with:

- ✅ **Test execution history** - Track trends over time
- ✅ **Categorized failures** - Group failures by type
- ✅ **Detailed test steps** - See exactly what each test does
- ✅ **Attachments** - Screenshots, logs, and traces
- ✅ **Timing graphs** - Performance analysis
- ✅ **Beautiful UI** - Professional, interactive reports

### Allure Report Screenshots

The Allure report includes:
- Overview dashboard with pass/fail statistics
- Detailed test suites breakdown
- Timeline view of test execution
- Historical trends across test runs
- Categorization of errors and failures

## 🔧 Troubleshooting

### Common Issues

- **API not accessible**: Check that your `TYPESENSE_API_URL` in `.env` is reachable
- **Wrong API key**: Verify `TYPESENSE_API_KEY` in your `.env` file
- **Missing .env file**: Copy `.env.example` to `.env` and configure your credentials
- **CSV not found**: Ensure `errors.csv` is in the root directory
- **Node version**: Use Node.js v16 or higher
- **Allure command not found**: Ensure `allure-commandline` is installed via npm

### Database Issues

- **Connection timeout**: Verify `DB_HOST` and `DB_PORT` in your `.env` file are accessible
- **Authentication failed**: Check `DB_USER` and `DB_PASSWORD` in your `.env` file
- **Missing .env file**: Ensure you've created `.env` from `.env.example` with your credentials
- **Table not found**: Ensure `projects`, `property`, and `phases` tables exist in the database
- **Query timeout**: Database queries are executed individually for each property name; ensure good network connection

### Performance Tips

- The database validation runs 142 individual queries (one per property name)
- On a good network connection, this typically completes in 1-2 seconds
- If slower, consider adding connection pooling or batch queries in future iterations

## 🎨 IDE Setup (VS Code)

Install these extensions:

- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

Add to `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

## 📄 License

ISC

## 🤝 Contributing

1. Format code: `npm run format`
2. Check linting: `npm run lint`
3. Run tests: `npm test`
4. All checks must pass before committing

## 🎯 Current Test Status

As of the latest run:

| Test Suite | Total Tests | Passed | Failed | Duration | Success Rate |
|------------|-------------|--------|--------|----------|--------------|
| **Typesense Error Exclusion** | 6 | 6 | 0 | ~20ms | 100% ✅ |
| **Typesense DB Validation** | 5 | 5 | 0 | ~1.7s | 100% ✅ |
| **XML Combined Validation** ⭐ | 5 | 5 | 0 | ~3.7s | 100% ✅ |
| **Errors-DB Cross-Validation** 🔄 | 4 | 1 | 3 | ~2.1s | 25% ⚠️ |
| **TOTAL** | **20** | **17** | **3** | **~7.5s** | **85%** ⚠️ |

### Validation Results Summary

#### Typesense API Validation:
- ✅ **119/119** entities with errors correctly excluded from API (100%)
- ✅ **142/142** API property names found in database (100%)
- ✅ **0** inconsistencies detected

#### XML Feed Validation:
- ⚠️ **69/119** errored entities correctly excluded from XML (57.98%)
- ⚠️ **50/119** errored entities found in XML (42.02% - data quality issue)
- ⚠️ **50/175** XML projects found in database (28.57%)
- ⚠️ **125/175** XML projects missing from database (71.43%)

#### Errors-Database Cross-Validation: 🔄
- ⚠️ **Validation 1 (Errors → Database):** 112/120 correctly excluded (93.33%)
  - ❌ **8 entities** with errors were found in database (should NOT exist):
    - Reeman Living 2A, 1A, 3A, 5A, 3B, 4B, 5B (Sub community errors)
    - Addax Tower (Property type error)
- ⚠️ **Validation 2 (Database → Errors):** 211/219 correctly absent (96.35%)
  - ❌ **8 database entities** found in errors CSV (same 8 entities)
- ❌ **Total Data Integrity Issues:** 16 violations detected
- 📊 **Data Integrity:** Issues detected - overlap exists between errors and database

> **Note:** XML validation uses soft assertions to monitor data quality without failing builds. The errors-database cross-validation test **identifies real data integrity issues** that should be resolved - 8 entities have validation errors but still exist in the production database.

---

**Last Updated:** 2025-10-22  
**Project Status:** ⚠️ Data Integrity Issues Detected  
**Test Coverage:** 4 Test Suites, 20 Tests (17 Pass, 3 Fail - Identifying Real Data Issues)
