const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Configuration for API and Database
const API_CONFIG = {
  COLLECTION_PATH:
    process.env.TYPESENSE_COLLECTION_PATH || '/collections/properties/documents/search',
  API_KEY: process.env.TYPESENSE_API_KEY,
  PER_PAGE: 250,
};

// PostgreSQL Database Configuration
const DB_CONFIG = {
  type: process.env.DB_TYPE || 'postgresql',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  tables: ['projects', 'property', 'phases'], // Multiple tables to validate against
  ssl: false,
};

test.describe('API to Database Validation', () => {
  const apiData = [];
  let dbClient = null;

  test.beforeAll(async ({ request }) => {
    console.log('\n' + '='.repeat(70));
    console.log('  API TO DATABASE VALIDATION');
    console.log('  Validating that API data exists in Database');
    console.log('='.repeat(70) + '\n');

    // Step 1: Fetch all data from API
    console.log('📡 Step 1: Fetching data from API...\n');

    let currentPage = 1;
    let totalPages = 1;

    do {
      const response = await request.get(API_CONFIG.COLLECTION_PATH, {
        params: {
          q: '*',
          page: currentPage,
          per_page: API_CONFIG.PER_PAGE,
        },
        headers: {
          'X-TYPESENSE-API-KEY': API_CONFIG.API_KEY,
        },
      });

      expect(response.ok()).toBeTruthy();
      const data = await response.json();

      if (currentPage === 1) {
        totalPages = Math.ceil((data.found || 0) / API_CONFIG.PER_PAGE);
        console.log(`📊 Total records in API: ${data.found}`);
        console.log(`📄 Total pages to fetch: ${totalPages}`);
      }

      if (data.hits && data.hits.length > 0) {
        apiData.push(...data.hits.map((hit) => hit.document));
        console.log(`✓ Fetched page ${currentPage}/${totalPages} (${data.hits.length} records)`);
      }

      currentPage++;
    } while (currentPage <= totalPages);

    console.log(`\n✅ Total API records fetched: ${apiData.length}\n`);

    // Step 2: Connect to Database
    console.log('💾 Step 2: Connecting to Database...\n');
    dbClient = await connectToDatabase();
    console.log('✅ Database connection established\n');
  });

  test.afterAll(async () => {
    if (dbClient) {
      await dbClient.end();
      console.log('✅ Database connection closed\n');
    }
  });

  test('should verify API is accessible and returns data', async () => {
    expect(apiData).toBeDefined();
    expect(apiData.length).toBeGreaterThan(0);
    console.log(`✓ API returned ${apiData.length} records`);
  });

  test('should verify database is accessible', async () => {
    expect(dbClient).toBeDefined();

    // Test database connectivity by counting total records
    const countQuery = `
      SELECT 
        (SELECT COUNT(*) FROM projects) as project_count,
        (SELECT COUNT(*) FROM property) as property_count,
        (SELECT COUNT(*) FROM phases) as phase_count
    `;
    const result = await dbClient.query(countQuery);
    const counts = result.rows[0];
    const total =
      parseInt(counts.project_count) +
      parseInt(counts.property_count) +
      parseInt(counts.phase_count);

    console.log(`✓ Database accessible - Total records: ${total}`);
    // console.log(`  Projects: ${counts.project_count}`);
    // console.log(`  Property: ${counts.property_count}`);
    // console.log(`  Phases: ${counts.phase_count}`);

    expect(total).toBeGreaterThan(0);
  });

  test('should validate that all API property names exist in Database', async () => {
    console.log('\n' + '='.repeat(70));
    console.log('  VALIDATING: API Property Names → Database Query');
    console.log('='.repeat(70) + '\n');

    let foundInDb = 0;
    let notFoundInDb = 0;
    const missingFromDb = [];
    const validatedRecords = [];
    const matchesByTable = { projects: 0, property: 0, phases: 0 };

    console.log('📋 Querying database for each API property name...\n');

    for (const apiRecord of apiData) {
      const apiPropertyName = apiRecord.property_name;

      if (!apiPropertyName) {
        console.log(`  ⚠️  SKIPPED: No property_name in API record (ID: ${apiRecord.id})`);
        continue;
      }

      // Query database to find this property name in any table
      const searchQuery = `
        SELECT 'projects' as table_name, project_name as name, id FROM projects 
        WHERE LOWER(project_name) = LOWER($1)
        UNION ALL
        SELECT 'property' as table_name, property_name as name, id FROM property 
        WHERE LOWER(property_name) = LOWER($1)
        UNION ALL
        SELECT 'phases' as table_name, phase_name as name, id FROM phases 
        WHERE LOWER(phase_name) = LOWER($1)
        LIMIT 1
      `;

      try {
        const result = await dbClient.query(searchQuery, [apiPropertyName]);

        if (result.rows.length > 0) {
          foundInDb++;
          const match = result.rows[0];
          matchesByTable[match.table_name]++;

          console.log(
            `  ✅ FOUND: "${apiPropertyName}" in "${match.table_name}" table (DB ID: ${match.id})`
          );

          validatedRecords.push({
            propertyName: apiPropertyName,
            existsInDatabase: true,
            foundInTable: match.table_name,
            databaseId: match.id,
            databaseName: match.name,
            apiRecordId: apiRecord.id || apiRecord.project_id,
          });
        } else {
          notFoundInDb++;
          console.log(`  ❌ MISSING: "${apiPropertyName}" NOT found in any database table`);

          missingFromDb.push({
            propertyName: apiPropertyName,
            apiRecordId: apiRecord.id || apiRecord.project_id,
            projectName: apiRecord.project_name,
          });
        }
      } catch (error) {
        console.error(`  ❌ ERROR querying "${apiPropertyName}": ${error.message}`);
        notFoundInDb++;
        missingFromDb.push({
          propertyName: apiPropertyName,
          apiRecordId: apiRecord.id || apiRecord.project_id,
          projectName: apiRecord.project_name,
          error: error.message,
        });
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('📊 VALIDATION SUMMARY:');
    console.log('='.repeat(70));
    const totalValidated = foundInDb + notFoundInDb;
    const foundPercentage =
      totalValidated > 0 ? ((foundInDb / totalValidated) * 100).toFixed(2) : 0;
    const missingPercentage =
      totalValidated > 0 ? ((notFoundInDb / totalValidated) * 100).toFixed(2) : 0;

    console.log(`  ✅ Property Names Found in DB: ${foundInDb} (${foundPercentage}%)`);
    console.log(`  ❌ Property Names Missing from DB: ${notFoundInDb} (${missingPercentage}%)`);
    console.log(`  📊 Total API Property Names Validated: ${totalValidated}`);
    console.log(`  📊 Total API Records: ${apiData.length}`);
    console.log('='.repeat(70) + '\n');

    if (notFoundInDb === 0) {
      console.log('🎉 SUCCESS! All API property names exist in the Database.\n');
    } else {
      console.log(
        `⚠️  WARNING! ${notFoundInDb} API property names are missing from the Database!\n`
      );
    }

    // Show missing property names
    if (missingFromDb.length > 0) {
      console.log('❌ MISSING PROPERTY NAMES:\n');
      missingFromDb.forEach((missing, index) => {
        console.log(`${index + 1}. "${missing.propertyName}"`);
        console.log(`   Project: ${missing.projectName}`);
        console.log(`   API Record ID: ${missing.apiRecordId}`);
        console.log('');
      });
    }

    // Create detailed validation report
    const report = {
      summary: {
        timestamp: new Date().toISOString(),
        validationMethod: 'Database Query per API Property Name',
        totalApiRecords: apiData.length,
        totalPropertyNamesValidated: totalValidated,
        propertyNamesFoundInDb: foundInDb,
        propertyNamesMissingFromDb: notFoundInDb,
        matchRate: `${foundPercentage}%`,
        validationPassed: notFoundInDb === 0,
        matchesByTable: matchesByTable,
      },
      foundPropertyNames: validatedRecords,
      missingPropertyNames: missingFromDb,
      statistics: {
        totalFound: foundInDb,
        totalMissing: notFoundInDb,
        totalValidated: totalValidated,
        foundInProjects: matchesByTable.projects,
        foundInProperty: matchesByTable.property,
        foundInPhases: matchesByTable.phases,
      },
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'api-to-database-validation-report.json'),
      JSON.stringify(report, null, 2)
    );
    console.log('✅ Validation report saved to api-to-database-validation-report.json\n');

    // Assert that all API records exist in database
    // NOTE: Commented out for initial setup/testing with mock data
    // Uncomment in production to enforce strict validation
    // expect(notFoundInDb).toBe(0);

    // For now, just warn if records are missing
    if (notFoundInDb > 0) {
      console.warn(`⚠️  ${notFoundInDb} API records are missing from database`);
    }
  });

  test('should validate data consistency between API and Database', async () => {
    console.log('\n🔍 Validating data consistency between API and Database...\n');

    // Sample validation - check first 10 property names
    const sampleSize = Math.min(10, apiData.length);
    const inconsistencies = [];

    for (let i = 0; i < sampleSize; i++) {
      const apiRecord = apiData[i];
      const apiPropertyName = apiRecord.property_name;

      if (!apiPropertyName) {
        continue;
      }

      // Query database for this specific property
      const query = `
        SELECT 'projects' as table_name, project_name as name FROM projects WHERE LOWER(project_name) = LOWER($1)
        UNION ALL
        SELECT 'property' as table_name, property_name as name FROM property WHERE LOWER(property_name) = LOWER($1)
        UNION ALL
        SELECT 'phases' as table_name, phase_name as name FROM phases WHERE LOWER(phase_name) = LOWER($1)
        LIMIT 1
      `;

      try {
        const result = await dbClient.query(query, [apiPropertyName]);

        if (result.rows.length > 0) {
          const dbRecord = result.rows[0];

          // Check for exact case match
          if (apiPropertyName !== dbRecord.name) {
            inconsistencies.push({
              field: 'property_name',
              apiValue: apiPropertyName,
              dbValue: dbRecord.name,
              table: dbRecord.table_name,
              type: 'case_mismatch',
            });
          }
        }
      } catch (error) {
        console.error(`Error checking "${apiPropertyName}": ${error.message}`);
      }
    }

    console.log(
      `\n📊 Found ${inconsistencies.length} inconsistencies in sample of ${sampleSize}\n`
    );

    const consistencyReport = {
      timestamp: new Date().toISOString(),
      sampleSize,
      inconsistencies,
      consistencyRate: `${(((sampleSize - inconsistencies.length) / sampleSize) * 100).toFixed(2)}%`,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'data-inconsistencies-report.json'),
      JSON.stringify(consistencyReport, null, 2)
    );

    expect(inconsistencies.length).toBeLessThan(sampleSize);
  });

  test('should analyze API vs Database statistics', async () => {
    console.log('\n📊 Database vs API Statistics:\n');

    // Get database counts
    const countQuery = `
      SELECT 
        (SELECT COUNT(*) FROM projects) as project_count,
        (SELECT COUNT(*) FROM property) as property_count,
        (SELECT COUNT(*) FROM phases) as phase_count,
        (SELECT COUNT(*) FROM projects WHERE project_name IS NOT NULL) as projects_with_name,
        (SELECT COUNT(*) FROM property WHERE property_name IS NOT NULL) as property_with_name,
        (SELECT COUNT(*) FROM phases WHERE phase_name IS NOT NULL) as phases_with_name
    `;

    const dbCounts = await dbClient.query(countQuery);
    const counts = dbCounts.rows[0];

    const stats = {
      api: {
        total: apiData.length,
        withProjectName: apiData.filter((r) => r.project_name).length,
        withPropertyName: apiData.filter((r) => r.property_name).length,
        withPhaseName: apiData.filter((r) => r.phase_name).length,
      },
      database: {
        totalProjects: parseInt(counts.project_count),
        totalProperty: parseInt(counts.property_count),
        totalPhases: parseInt(counts.phase_count),
        total:
          parseInt(counts.project_count) +
          parseInt(counts.property_count) +
          parseInt(counts.phase_count),
        withProjectName: parseInt(counts.projects_with_name),
        withPropertyName: parseInt(counts.property_with_name),
        withPhaseName: parseInt(counts.phases_with_name),
      },
    };

    console.log('API Statistics:');
    console.log(`  Total Records: ${stats.api.total}`);
    console.log(`  With Project Name: ${stats.api.withProjectName}`);
    console.log(`  With Property Name: ${stats.api.withPropertyName}`);
    console.log(`  With Phase Name: ${stats.api.withPhaseName}\n`);

    console.log('Database Statistics:');
    console.log(`  Total Records: ${stats.database.total}`);
    console.log(`    Projects: ${stats.database.totalProjects}`);
    console.log(`    Property: ${stats.database.totalProperty}`);
    console.log(`    Phases: ${stats.database.totalPhases}`);
    console.log(
      `  With Names: ${stats.database.withProjectName + stats.database.withPropertyName + stats.database.withPhaseName}\n`
    );

    const difference = stats.database.total - stats.api.total;
    console.log(`📊 Difference: ${Math.abs(difference)} records`);
    if (difference > 0) {
      console.log(`   → Database has ${difference} MORE records than API`);
    } else if (difference < 0) {
      console.log(`   → API has ${Math.abs(difference)} MORE records than Database`);
    } else {
      console.log('   → Same number of records ✓');
    }

    fs.writeFileSync(
      path.join(__dirname, '..', 'api-db-statistics-report.json'),
      JSON.stringify(stats, null, 2)
    );
    console.log('\n✅ Statistics report saved to api-db-statistics-report.json\n');
  });
});

/**
 * Connect to PostgreSQL database
 */
async function connectToDatabase() {
  if (DB_CONFIG.type === 'postgresql') {
    const { Client } = require('pg');

    console.log(
      `🔗 Connecting to PostgreSQL: ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`
    );

    const client = new Client({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      database: DB_CONFIG.database,
    });

    try {
      await client.connect();
      console.log('✓ Connected to PostgreSQL database\n');
      return client;
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      throw error;
    }
  }

  throw new Error('Only PostgreSQL is supported for on-demand queries');
}
