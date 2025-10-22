const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const path = require('path');
require('dotenv').config();

const API_CONFIG = {
  COLLECTION_PATH:
    process.env.TYPESENSE_COLLECTION_PATH || '/collections/properties/documents/search',
  API_KEY: process.env.TYPESENSE_API_KEY,
  PER_PAGE: 250,
};

test.describe('Typesense API Validation', () => {
  let errorData = [];
  let apiResponse;
  const allHits = [];

  test.beforeAll(async ({ request }) => {
    // Read and parse the errors.csv file
    const csvFilePath = path.join(__dirname, '..', 'errors.csv');
    const fileContent = fs.readFileSync(csvFilePath, 'utf-8');

    errorData = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`\n📋 Loaded ${errorData.length} error records from CSV`);

    // Fetch all pages from the API to get complete data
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
        apiResponse = data;
        totalPages = Math.ceil((data.found || 0) / API_CONFIG.PER_PAGE);
        console.log(`📊 Total records found in API: ${data.found}`);
        console.log(`📄 Total pages to fetch: ${totalPages}`);
      }

      if (data.hits && data.hits.length > 0) {
        allHits.push(...data.hits);
        console.log(`✓ Fetched page ${currentPage}/${totalPages} (${data.hits.length} records)`);
      }

      currentPage++;
    } while (currentPage <= totalPages);

    console.log(`\n✅ Total records fetched from API: ${allHits.length}\n`);
  });

  test('should successfully fetch data from Typesense API', async () => {
    expect(apiResponse).toBeDefined();
    expect(apiResponse.hits).toBeDefined();
    expect(Array.isArray(apiResponse.hits)).toBeTruthy();
    console.log(`✓ API returned ${allHits.length} total hits`);
  });

  test('should validate API response structure', async () => {
    expect(apiResponse).toHaveProperty('hits');
    expect(apiResponse).toHaveProperty('found');

    if (allHits.length > 0) {
      const firstHit = allHits[0];
      expect(firstHit).toHaveProperty('document');
      const docPreview = JSON.stringify(firstHit.document, null, 2).substring(0, 200);
      console.log('✓ First document structure:', `${docPreview}...`);
    }
  });

  test('should check if project_name exists in documents', async () => {
    const documentsWithProjectName = allHits.filter(
      (hit) => hit.document && hit.document.project_name
    );

    console.log(
      `\n📊 Documents with project_name: ${documentsWithProjectName.length} / ${allHits.length}`
    );

    if (documentsWithProjectName.length > 0) {
      console.log('\n📝 Sample project names:');
      documentsWithProjectName.slice(0, 5).forEach((hit, idx) => {
        console.log(`  ${idx + 1}. ${hit.document.project_name}`);
      });
    }
  });

  test('should validate that errored entities are NOT in API (correct behavior)', async () => {
    console.log('\n' + '='.repeat(70));
    console.log('  ERROR VALIDATION - Confirming Errored Entities are Excluded');
    console.log('='.repeat(70) + '\n');

    const errorEntities = [...new Set(errorData.map((row) => row['Entity Name']))];
    console.log(`📊 Unique entities with errors in CSV: ${errorEntities.length}`);
    console.log(`📊 Total error records: ${errorData.length}\n`);

    // Get all name fields from API to search thoroughly
    const apiFields = allHits.length > 0 ? Object.keys(allHits[0].document) : [];
    const nameFields = apiFields.filter(
      (field) =>
        field.includes('name') ||
        field.includes('title') ||
        field.includes('project') ||
        field.includes('property') ||
        field.includes('phase')
    );

    console.log(`🔍 Searching in API fields: ${nameFields.join(', ')}\n`);

    let correctlyExcludedCount = 0;
    let incorrectlyIncludedCount = 0;
    const incorrectlyIncluded = [];
    const correctlyExcluded = [];

    console.log('📋 Validation Results:\n');

    errorEntities.forEach((entityName) => {
      const entityRecords = errorData.filter((row) => row['Entity Name'] === entityName);
      const entityType = entityRecords[0]['Entity Type'];
      const errorFields = [...new Set(entityRecords.map((r) => r.Field))];

      // Search across all name fields
      let foundInField = null;
      let matchedDocument = null;

      for (const hit of allHits) {
        const doc = hit.document;
        for (const field of nameFields) {
          if (doc[field] && doc[field].toString().toLowerCase() === entityName.toLowerCase()) {
            foundInField = field;
            matchedDocument = doc;
            break;
          }
        }
        if (foundInField) {
          break;
        }
      }

      if (foundInField) {
        // ❌ BAD - Entity with errors should NOT be in API
        incorrectlyIncludedCount++;
        incorrectlyIncluded.push({
          entityName,
          entityType,
          foundInField,
          documentId: matchedDocument.id,
          errorFields,
          errorCount: entityRecords.length,
        });
        console.log(`  ❌ ERROR - Found in API: "${entityName}"`);
        console.log(
          `     └─ Type: ${entityType}, Field: ${foundInField}, Errors: ${errorFields.join(', ')}\n`
        );
      } else {
        // ✅ GOOD - Entity with errors is correctly excluded
        correctlyExcludedCount++;
        correctlyExcluded.push({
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
    console.log('📊 VALIDATION SUMMARY:');
    console.log('='.repeat(70));
    console.log(
      `  ✅ Correctly Excluded (Good): ${correctlyExcludedCount} (${((correctlyExcludedCount / errorEntities.length) * 100).toFixed(2)}%)`
    );
    console.log(
      `  ❌ Incorrectly Included (Bad): ${incorrectlyIncludedCount} (${((incorrectlyIncludedCount / errorEntities.length) * 100).toFixed(2)}%)`
    );
    console.log(`  📊 Total Entities Validated: ${errorEntities.length}`);
    console.log('='.repeat(70) + '\n');

    if (incorrectlyIncludedCount === 0) {
      console.log('🎉 SUCCESS! All entities with errors are correctly excluded from the API.\n');
    } else {
      console.log(
        `⚠️  WARNING! ${incorrectlyIncludedCount} entities with errors were found in the API!\n`
      );
    }

    // Group by entity type
    const byEntityType = {};
    errorData.forEach((error) => {
      const type = error['Entity Type'];
      if (!byEntityType[type]) {
        byEntityType[type] = { total: 0, excluded: 0, included: 0 };
      }
      byEntityType[type].total++;
    });

    correctlyExcluded.forEach((item) => {
      if (byEntityType[item.entityType]) {
        byEntityType[item.entityType].excluded++;
      }
    });

    incorrectlyIncluded.forEach((item) => {
      if (byEntityType[item.entityType]) {
        byEntityType[item.entityType].included++;
      }
    });

    console.log('📊 Breakdown by Entity Type:\n');
    Object.entries(byEntityType).forEach(([type, counts]) => {
      console.log(`  ${type}:`);
      console.log(`    ✅ Correctly Excluded: ${counts.excluded || 0}`);
      console.log(`    ❌ Incorrectly Included: ${counts.included || 0}`);
      console.log(`    📊 Total Errors: ${counts.total}\n`);
    });

    // Create comprehensive validation report
    const report = {
      summary: {
        totalErrorRecords: errorData.length,
        uniqueEntitiesWithErrors: errorEntities.length,
        correctlyExcluded: correctlyExcludedCount,
        incorrectlyIncluded: incorrectlyIncludedCount,
        exclusionRate: `${((correctlyExcludedCount / errorEntities.length) * 100).toFixed(2)}%`,
        validationPassed: incorrectlyIncludedCount === 0,
      },
      byEntityType,
      incorrectlyIncludedEntities: incorrectlyIncluded,
      correctlyExcludedSample: correctlyExcluded.slice(0, 10),
      totalCorrectlyExcluded: correctlyExcludedCount,
      apiFieldsSearched: nameFields,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'error-exclusion-validation-report.json'),
      JSON.stringify(report, null, 2)
    );
    console.log(
      '✅ Detailed error exclusion report saved to error-exclusion-validation-report.json\n'
    );

    // Assert that all errored entities are correctly excluded
    if (incorrectlyIncludedCount > 0) {
      const failedEntities = incorrectlyIncluded
        .map(
          (e) =>
            `\n  - "${e.entityName}" (${e.entityType}) - Found in field: ${e.foundInField}, Errors: ${e.errorFields.join(', ')}`
        )
        .join('');
      expect(
        incorrectlyIncludedCount,
        `Found ${incorrectlyIncludedCount} entities with errors in the API:${failedEntities}`
      ).toBe(0);
    } else {
      expect(incorrectlyIncludedCount).toBe(0);
    }
  });

  test('should validate error fields against API data', async () => {
    console.log('\n🔍 Validating specific error fields...\n');

    const errorsByProject = {};
    errorData.forEach((error) => {
      const projectName = error['Entity Name'];
      if (!errorsByProject[projectName]) {
        errorsByProject[projectName] = [];
      }
      errorsByProject[projectName].push({
        field: error.Field,
        error: error['Error Message'],
        entityType: error['Entity Type'],
      });
    });

    const validationResults = [];

    for (const [projectName, errors] of Object.entries(errorsByProject)) {
      const matchingDoc = allHits.find(
        (hit) =>
          hit.document &&
          hit.document.project_name &&
          hit.document.project_name.toLowerCase() === projectName.toLowerCase()
      );

      if (matchingDoc) {
        const doc = matchingDoc.document;
        console.log(`\n📝 Project: "${projectName}"`);
        console.log(`  Entity Type: ${errors[0].entityType}`);

        errors.forEach((err) => {
          const fieldName = err.field.toLowerCase().replace(/ /g, '_');
          const fieldValue = doc[fieldName] || doc[err.field];

          console.log(`  - Field: ${err.field}`);
          console.log(`    Error: ${err.error}`);
          console.log(`    API Value: ${fieldValue || 'NOT FOUND'}`);

          validationResults.push({
            project: projectName,
            field: err.field,
            errorMessage: err.error,
            apiValue: fieldValue,
            hasValue: !!fieldValue,
          });
        });
      }
    }

    fs.writeFileSync(
      path.join(__dirname, '..', 'field-validation-report.json'),
      JSON.stringify(validationResults, null, 2)
    );
    console.log('\n✅ Field validation report saved to field-validation-report.json');
  });

  test('should analyze error patterns', async () => {
    console.log('\n📊 Error Pattern Analysis:\n');

    const errorsByType = {};
    const errorsByField = {};

    errorData.forEach((error) => {
      const entityType = error['Entity Type'];
      const field = error.Field;
      const errorMsg = error['Error Message'];

      // Group by entity type
      if (!errorsByType[entityType]) {
        errorsByType[entityType] = 0;
      }
      errorsByType[entityType]++;

      // Group by field
      if (!errorsByField[field]) {
        errorsByField[field] = [];
      }
      errorsByField[field].push(errorMsg);
    });

    console.log('📋 Errors by Entity Type:');
    Object.entries(errorsByType).forEach(([type, count]) => {
      console.log(`  ${type}: ${count}`);
    });

    console.log('\n📋 Errors by Field:');
    Object.entries(errorsByField).forEach(([field, messages]) => {
      console.log(`  ${field}: ${messages.length} errors`);
    });

    const analysisReport = {
      errorsByType,
      errorsByField: Object.entries(errorsByField).reduce((acc, [field, messages]) => {
        acc[field] = {
          count: messages.length,
          uniqueErrors: [...new Set(messages)].length,
        };
        return acc;
      }, {}),
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'error-analysis-report.json'),
      JSON.stringify(analysisReport, null, 2)
    );
    console.log('\n✅ Error analysis report saved to error-analysis-report.json');
  });
});
