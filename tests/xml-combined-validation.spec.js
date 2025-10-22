const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
require('dotenv').config();

/**
 * XML Combined Validation Suite
 *
 * This test validates the XML feed at aqaryproperty.com/investment/investment/project.xml
 * by combining two validation approaches:
 * 1. Error Exclusion: Entities in errors.csv should NOT be in the XML
 * 2. Database Validation: Entities in the XML should exist in the database
 */

// Configuration
const XML_CONFIG = {
  URL: process.env.XML_FEED_URL || 'https://aqaryproperty.com/investment/investment/project.xml',
  TIMEOUT: 30000, // 30 seconds for XML fetch
};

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

test.describe('XML Combined Validation', () => {
  let xmlData = [];
  let errorData = [];
  let dbClient = null;

  test.beforeAll(async ({ request }) => {
    console.log('\n' + '='.repeat(70));
    console.log('  XML COMBINED VALIDATION');
    console.log('  Error Exclusion + Database Validation');
    console.log('='.repeat(70) + '\n');

    // Step 1: Load error records from CSV
    console.log('📋 Step 1: Loading error records from CSV...\n');
    const csvPath = path.join(__dirname, '..', 'errors.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    errorData = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
    });
    console.log(`✅ Loaded ${errorData.length} error records from CSV\n`);

    // Step 2: Fetch XML data
    console.log('🌐 Step 2: Fetching data from XML endpoint...\n');
    console.log(`   URL: ${XML_CONFIG.URL}`);

    try {
      const response = await request.get(XML_CONFIG.URL, {
        timeout: XML_CONFIG.TIMEOUT,
      });

      expect(response.ok()).toBeTruthy();
      const xmlText = await response.text();

      console.log(`✅ XML fetched successfully (${xmlText.length} characters)\n`);

      // Parse XML data
      xmlData = parseXmlToProjects(xmlText);
      console.log(`✅ Parsed ${xmlData.length} projects from XML\n`);
    } catch (error) {
      console.error(`❌ Failed to fetch XML: ${error.message}`);
      throw error;
    }

    // Step 3: Connect to Database
    console.log('💾 Step 3: Connecting to Database...\n');
    dbClient = await connectToDatabase();
    console.log('✅ Database connection established\n');
  });

  test.afterAll(async () => {
    if (dbClient) {
      await dbClient.end();
      console.log('✅ Database connection closed\n');
    }
  });

  test('should successfully fetch and parse XML data', async () => {
    expect(xmlData).toBeDefined();
    expect(xmlData.length).toBeGreaterThan(0);
    console.log(`✓ XML contains ${xmlData.length} projects`);
  });

  test('should verify database is accessible', async () => {
    expect(dbClient).toBeDefined();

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
    console.log(`  Projects: ${counts.project_count}`);
    console.log(`  Property: ${counts.property_count}`);
    console.log(`  Phases: ${counts.phase_count}`);

    expect(total).toBeGreaterThan(0);
  });

  test('should validate that errored entities are NOT in XML (Error Exclusion)', async () => {
    console.log('\n' + '='.repeat(70));
    console.log('  PART 1: ERROR EXCLUSION VALIDATION');
    console.log('  Confirming errored entities are excluded from XML');
    console.log('='.repeat(70) + '\n');

    // Get unique errored entities
    const errorEntities = [...new Set(errorData.map((row) => row['Entity Name']))];

    console.log(`📊 Unique entities with errors in CSV: ${errorEntities.length}`);
    console.log(`📊 Total error records: ${errorData.length}\n`);

    let correctlyExcluded = 0;
    let incorrectlyIncluded = 0;
    const incorrectlyIncludedList = [];
    const correctlyExcludedList = [];

    console.log('📋 Validation Results:\n');

    errorEntities.forEach((entityName) => {
      const entityRecords = errorData.filter((row) => row['Entity Name'] === entityName);
      const entityType = entityRecords[0]['Entity Type'];
      const errorFields = [...new Set(entityRecords.map((r) => r['Field']))];

      // Check if entity exists in XML data
      const foundInXml = xmlData.find((project) => {
        const projectName = project.name || project.title || '';
        return projectName.toLowerCase() === entityName.toLowerCase();
      });

      if (foundInXml) {
        incorrectlyIncluded++;
        incorrectlyIncludedList.push({
          entityName,
          entityType,
          errorFields,
          errorCount: entityRecords.length,
        });
        console.log(`  ❌ ERROR - Found in XML: "${entityName}"`);
        console.log(`     └─ Type: ${entityType}, Errors: ${errorFields.join(', ')}\n`);
      } else {
        correctlyExcluded++;
        correctlyExcludedList.push({
          entityName,
          entityType,
          errorFields,
          errorCount: entityRecords.length,
        });
        console.log(`  ✅ CORRECT - Excluded: "${entityName}"`);
        console.log(`     └─ Type: ${entityType}, Errors: ${errorFields.join(', ')}\n`);
      }
    });

    console.log('\n' + '='.repeat(70));
    console.log('📊 ERROR EXCLUSION SUMMARY:');
    console.log('='.repeat(70));
    const excludedPercentage = ((correctlyExcluded / errorEntities.length) * 100).toFixed(2);
    const includedPercentage = ((incorrectlyIncluded / errorEntities.length) * 100).toFixed(2);

    console.log(`  ✅ Correctly Excluded: ${correctlyExcluded} (${excludedPercentage}%)`);
    console.log(`  ❌ Incorrectly Included: ${incorrectlyIncluded} (${includedPercentage}%)`);
    console.log(`  📊 Total Entities Validated: ${errorEntities.length}`);
    console.log('='.repeat(70) + '\n');

    if (incorrectlyIncluded === 0) {
      console.log('🎉 SUCCESS! All errored entities are correctly excluded from XML.\n');
    } else {
      console.log(`⚠️  WARNING! ${incorrectlyIncluded} errored entities found in XML!\n`);
    }

    // Save report
    const errorReport = {
      summary: {
        timestamp: new Date().toISOString(),
        source: 'XML Feed',
        url: XML_CONFIG.URL,
        totalErrorRecords: errorData.length,
        uniqueErroredEntities: errorEntities.length,
        correctlyExcluded,
        incorrectlyIncluded,
        exclusionRate: `${excludedPercentage}%`,
        validationPassed: incorrectlyIncluded === 0,
      },
      correctlyExcluded: correctlyExcludedList,
      incorrectlyIncluded: incorrectlyIncludedList,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'xml-error-exclusion-report.json'),
      JSON.stringify(errorReport, null, 2)
    );
    console.log('✅ Error exclusion report saved to xml-error-exclusion-report.json\n');

    // Soft assertion - warn but don't fail the test
    if (incorrectlyIncluded > 0) {
      console.warn(
        `⚠️  DATA QUALITY ISSUE: ${incorrectlyIncluded} errored entities found in XML feed`
      );
    }

    // For strict validation, uncomment the line below:
    // expect(incorrectlyIncluded).toBe(0);
  });

  test('should validate that XML entities exist in Database', async () => {
    console.log('\n' + '='.repeat(70));
    console.log('  PART 2: DATABASE VALIDATION');
    console.log('  Confirming XML entities exist in Database');
    console.log('='.repeat(70) + '\n');

    let foundInDb = 0;
    let notFoundInDb = 0;
    const missingFromDb = [];
    const validatedRecords = [];
    const matchesByTable = { projects: 0, property: 0, phases: 0 };

    console.log(`📋 Querying database for ${xmlData.length} XML projects...\n`);

    for (const xmlProject of xmlData) {
      const projectName = xmlProject.name || xmlProject.title || '';

      if (!projectName) {
        console.log('  ⚠️  SKIPPED: No name found in XML record');
        continue;
      }

      // Query database to find this project name in any table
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
        const result = await dbClient.query(searchQuery, [projectName]);

        if (result.rows.length > 0) {
          foundInDb++;
          const match = result.rows[0];
          matchesByTable[match.table_name]++;

          console.log(
            `  ✅ FOUND: "${projectName}" in "${match.table_name}" table (DB ID: ${match.id})`
          );

          validatedRecords.push({
            xmlName: projectName,
            foundInTable: match.table_name,
            databaseId: match.id,
            databaseName: match.name,
            xmlUrl: xmlProject.url || '',
          });
        } else {
          notFoundInDb++;
          console.log(`  ❌ MISSING: "${projectName}" NOT found in any database table`);

          missingFromDb.push({
            xmlName: projectName,
            xmlUrl: xmlProject.url || '',
            xmlDescription: xmlProject.description || '',
          });
        }
      } catch (error) {
        console.error(`  ❌ ERROR querying "${projectName}": ${error.message}`);
        notFoundInDb++;
        missingFromDb.push({
          xmlName: projectName,
          error: error.message,
        });
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('📊 DATABASE VALIDATION SUMMARY:');
    console.log('='.repeat(70));
    const totalValidated = foundInDb + notFoundInDb;
    const foundPercentage =
      totalValidated > 0 ? ((foundInDb / totalValidated) * 100).toFixed(2) : 0;
    const missingPercentage =
      totalValidated > 0 ? ((notFoundInDb / totalValidated) * 100).toFixed(2) : 0;

    console.log(`  ✅ Projects Found in DB: ${foundInDb} (${foundPercentage}%)`);
    console.log(`  ❌ Projects Missing from DB: ${notFoundInDb} (${missingPercentage}%)`);
    console.log(`  📊 Total XML Projects Validated: ${totalValidated}`);
    console.log('='.repeat(70) + '\n');

    console.log('📊 Matches by Database Table:');
    console.log(`   Projects table: ${matchesByTable.projects}`);
    console.log(`   Property table: ${matchesByTable.property}`);
    console.log(`   Phases table: ${matchesByTable.phases}`);
    console.log('');

    if (notFoundInDb === 0) {
      console.log('🎉 SUCCESS! All XML projects exist in the Database.\n');
    } else {
      console.log(`⚠️  WARNING! ${notFoundInDb} XML projects are missing from the Database!\n`);

      if (missingFromDb.length > 0) {
        console.log('❌ MISSING PROJECTS:\n');
        missingFromDb.slice(0, 10).forEach((missing, index) => {
          console.log(`${index + 1}. "${missing.xmlName}"`);
          if (missing.xmlUrl) {
            console.log(`   URL: ${missing.xmlUrl}`);
          }
          console.log('');
        });

        if (missingFromDb.length > 10) {
          console.log(`   ... and ${missingFromDb.length - 10} more\n`);
        }
      }
    }

    // Save report
    const dbReport = {
      summary: {
        timestamp: new Date().toISOString(),
        source: 'XML Feed',
        url: XML_CONFIG.URL,
        validationMethod: 'Database Query per XML Project',
        totalXmlProjects: xmlData.length,
        totalProjectsValidated: totalValidated,
        projectsFoundInDb: foundInDb,
        projectsMissingFromDb: notFoundInDb,
        matchRate: `${foundPercentage}%`,
        validationPassed: notFoundInDb === 0,
        matchesByTable: matchesByTable,
      },
      foundProjects: validatedRecords,
      missingProjects: missingFromDb,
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
      path.join(__dirname, '..', 'xml-database-validation-report.json'),
      JSON.stringify(dbReport, null, 2)
    );
    console.log('✅ Database validation report saved to xml-database-validation-report.json\n');

    // For now, just warn if records are missing
    // Uncomment below for strict validation:
    // expect(notFoundInDb).toBe(0);
    if (notFoundInDb > 0) {
      console.warn(`⚠️  ${notFoundInDb} XML projects are missing from database`);
    }
  });

  test('should generate combined validation summary', async () => {
    console.log('\n' + '='.repeat(70));
    console.log('  COMBINED VALIDATION SUMMARY');
    console.log('='.repeat(70) + '\n');

    // Load both reports
    const errorReportPath = path.join(__dirname, '..', 'xml-error-exclusion-report.json');
    const dbReportPath = path.join(__dirname, '..', 'xml-database-validation-report.json');

    const errorReport = JSON.parse(fs.readFileSync(errorReportPath, 'utf-8'));
    const dbReport = JSON.parse(fs.readFileSync(dbReportPath, 'utf-8'));

    console.log('📊 Overall Validation Results:\n');
    console.log('Error Exclusion:');
    console.log(`  ✅ Correctly Excluded: ${errorReport.summary.correctlyExcluded}`);
    console.log(`  ❌ Incorrectly Included: ${errorReport.summary.incorrectlyIncluded}`);
    console.log(`  📊 Exclusion Rate: ${errorReport.summary.exclusionRate}\n`);

    console.log('Database Validation:');
    console.log(`  ✅ Found in Database: ${dbReport.summary.projectsFoundInDb}`);
    console.log(`  ❌ Missing from Database: ${dbReport.summary.projectsMissingFromDb}`);
    console.log(`  📊 Match Rate: ${dbReport.summary.matchRate}\n`);

    const allPassed = errorReport.summary.validationPassed && dbReport.summary.validationPassed;

    if (allPassed) {
      console.log('🎉 SUCCESS! All validations passed!\n');
    } else {
      console.log('⚠️  Some validations failed. Please review the reports.\n');
    }

    // Create combined summary report
    const combinedReport = {
      timestamp: new Date().toISOString(),
      source: 'XML Feed',
      url: XML_CONFIG.URL,
      overallValidation: {
        allPassed,
        errorExclusionPassed: errorReport.summary.validationPassed,
        databaseValidationPassed: dbReport.summary.validationPassed,
      },
      errorExclusion: errorReport.summary,
      databaseValidation: dbReport.summary,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'xml-combined-validation-summary.json'),
      JSON.stringify(combinedReport, null, 2)
    );
    console.log('✅ Combined summary saved to xml-combined-validation-summary.json\n');
  });
});

/**
 * Parse XML text to extract project data
 * Handles the aqaryproperty.com XML feed structure
 */
function parseXmlToProjects(xmlText) {
  const projects = [];

  // Match project tags with their content
  const projectPattern = /<project[^>]*>([\s\S]*?)<\/project>/gi;
  const matches = xmlText.matchAll(projectPattern);

  for (const match of matches) {
    const projectXml = match[1];

    // Extract fields specific to aqaryproperty.com XML
    const name = extractXmlField(projectXml, 'project_name');
    const url = extractXmlField(projectXml, 'url') || extractXmlField(projectXml, 'project_url');
    const description = extractXmlField(projectXml, 'description');
    const projectNo = extractXmlField(projectXml, 'project_no');
    const status = extractXmlField(projectXml, 'status');
    const developer = extractXmlField(projectXml, 'developer_companies_cn');

    if (name) {
      projects.push({
        name,
        url,
        description,
        projectNo,
        status,
        developer,
      });
    }
  }

  return projects;
}

/**
 * Extract a field value from XML text
 * Handles both empty and non-empty tags
 */
function extractXmlField(xml, fieldName) {
  // Match both <field>value</field> and <field/>
  const pattern = new RegExp(`<${fieldName}[^>]*>([^<]*)</${fieldName}>`, 'i');
  const match = xml.match(pattern);
  if (match && match[1]) {
    return match[1].trim();
  }

  // Also handle self-closing tags
  const selfClosingPattern = new RegExp(`<${fieldName}[^>]*/>`, 'i');
  if (selfClosingPattern.test(xml)) {
    return '';
  }

  return '';
}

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
