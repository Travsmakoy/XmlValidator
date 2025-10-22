const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const path = require('path');
require('dotenv').config();

// PostgreSQL Database Configuration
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

test.describe('Errors and Database Cross-Validation', () => {
  let errorData = [];
  let dbClient = null;
  const dbRecords = { projects: [], property: [], phases: [] };

  test.beforeAll(async () => {
    console.log('\n' + '='.repeat(80));
    console.log('  ERRORS ↔ DATABASE CROSS-VALIDATION');
    console.log('  Validating that errors are NOT in database and vice versa');
    console.log('='.repeat(80) + '\n');

    // Step 1: Load errors from CSV
    console.log('📋 Step 1: Loading errors from CSV...\n');
    const csvFilePath = path.join(__dirname, '..', 'errors.csv');
    const fileContent = fs.readFileSync(csvFilePath, 'utf-8');

    errorData = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`✅ Loaded ${errorData.length} error records from CSV\n`);

    // Step 2: Connect to Database
    console.log('💾 Step 2: Connecting to Database...\n');
    dbClient = await connectToDatabase();
    console.log('✅ Database connection established\n');

    // Step 3: Load all database records
    console.log('📊 Step 3: Loading all records from database tables...\n');

    // Load projects
    const projectsResult = await dbClient.query(
      'SELECT id, project_name FROM projects WHERE project_name IS NOT NULL'
    );
    dbRecords.projects = projectsResult.rows;
    console.log(`✓ Loaded ${dbRecords.projects.length} projects`);

    // Load property
    const propertyResult = await dbClient.query(
      'SELECT id, property_name FROM property WHERE property_name IS NOT NULL'
    );
    dbRecords.property = propertyResult.rows;
    console.log(`✓ Loaded ${dbRecords.property.length} properties`);

    // Load phases
    const phasesResult = await dbClient.query(
      'SELECT id, phase_name FROM phases WHERE phase_name IS NOT NULL'
    );
    dbRecords.phases = phasesResult.rows;
    console.log(`✓ Loaded ${dbRecords.phases.length} phases\n`);

    const totalDbRecords =
      dbRecords.projects.length + dbRecords.property.length + dbRecords.phases.length;
    console.log(`✅ Total database records loaded: ${totalDbRecords}\n`);
  });

  test.afterAll(async () => {
    if (dbClient) {
      await dbClient.end();
      console.log('✅ Database connection closed\n');
    }
  });

  test('should verify errors CSV and database are loaded', async () => {
    expect(errorData).toBeDefined();
    expect(errorData.length).toBeGreaterThan(0);

    const totalDbRecords =
      dbRecords.projects.length + dbRecords.property.length + dbRecords.phases.length;
    expect(totalDbRecords).toBeGreaterThan(0);

    console.log(`✓ Errors CSV: ${errorData.length} records`);
    console.log(`✓ Database: ${totalDbRecords} records`);
  });

  test('should validate that entities with errors are NOT in database', async () => {
    console.log('\n' + '='.repeat(80));
    console.log('  VALIDATION 1: Errors → Database');
    console.log('  Checking that entities with errors are NOT present in database');
    console.log('='.repeat(80) + '\n');

    // Get unique entities from errors grouped by type
    const errorEntitiesByType = {
      Project: new Set(),
      Property: new Set(),
      Phase: new Set(),
    };

    errorData.forEach((error) => {
      const entityType = error['Entity Type'];
      const entityName = error['Entity Name'];
      if (entityType && entityName && errorEntitiesByType[entityType]) {
        errorEntitiesByType[entityType].add(entityName.trim());
      }
    });

    console.log('📊 Error entities by type:');
    console.log(`  Projects: ${errorEntitiesByType.Project.size}`);
    console.log(`  Property: ${errorEntitiesByType.Property.size}`);
    console.log(`  Phase: ${errorEntitiesByType.Phase.size}\n`);

    const validationResults = {
      correctlyExcluded: 0,
      incorrectlyIncluded: 0,
      details: [],
    };

    // Validate Projects
    console.log('🔍 Validating Projects with errors...\n');
    for (const projectName of errorEntitiesByType.Project) {
      const foundInDb = dbRecords.projects.find(
        (p) => p.project_name && p.project_name.toLowerCase() === projectName.toLowerCase()
      );

      if (foundInDb) {
        validationResults.incorrectlyIncluded++;
        console.log(`  ❌ ERROR: "${projectName}" found in database (ID: ${foundInDb.id})`);

        // Get associated errors
        const associatedErrors = errorData.filter(
          (e) =>
            e['Entity Type'] === 'Project' &&
            e['Entity Name'].toLowerCase() === projectName.toLowerCase()
        );

        console.log(`     Errors: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: projectName,
          entityType: 'Project',
          status: 'incorrectly_included',
          databaseId: foundInDb.id,
          databaseTable: 'projects',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
        });
      } else {
        validationResults.correctlyExcluded++;
        console.log(`  ✅ CORRECT: "${projectName}" not found in database (as expected)\n`);

        validationResults.details.push({
          entityName: projectName,
          entityType: 'Project',
          status: 'correctly_excluded',
        });
      }
    }

    // Validate Property
    console.log('\n🔍 Validating Properties with errors...\n');
    for (const propertyName of errorEntitiesByType.Property) {
      const foundInDb = dbRecords.property.find(
        (p) => p.property_name && p.property_name.toLowerCase() === propertyName.toLowerCase()
      );

      if (foundInDb) {
        validationResults.incorrectlyIncluded++;
        console.log(`  ❌ ERROR: "${propertyName}" found in database (ID: ${foundInDb.id})`);

        const associatedErrors = errorData.filter(
          (e) =>
            e['Entity Type'] === 'Property' &&
            e['Entity Name'].toLowerCase() === propertyName.toLowerCase()
        );

        console.log(`     Errors: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: propertyName,
          entityType: 'Property',
          status: 'incorrectly_included',
          databaseId: foundInDb.id,
          databaseTable: 'property',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
        });
      } else {
        validationResults.correctlyExcluded++;
        console.log(`  ✅ CORRECT: "${propertyName}" not found in database (as expected)\n`);

        validationResults.details.push({
          entityName: propertyName,
          entityType: 'Property',
          status: 'correctly_excluded',
        });
      }
    }

    // Validate Phases
    console.log('\n🔍 Validating Phases with errors...\n');
    for (const phaseName of errorEntitiesByType.Phase) {
      const foundInDb = dbRecords.phases.find(
        (p) => p.phase_name && p.phase_name.toLowerCase() === phaseName.toLowerCase()
      );

      if (foundInDb) {
        validationResults.incorrectlyIncluded++;
        console.log(`  ❌ ERROR: "${phaseName}" found in database (ID: ${foundInDb.id})`);

        const associatedErrors = errorData.filter(
          (e) =>
            e['Entity Type'] === 'Phase' &&
            e['Entity Name'].toLowerCase() === phaseName.toLowerCase()
        );

        console.log(`     Errors: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: phaseName,
          entityType: 'Phase',
          status: 'incorrectly_included',
          databaseId: foundInDb.id,
          databaseTable: 'phases',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
        });
      } else {
        validationResults.correctlyExcluded++;
        console.log(`  ✅ CORRECT: "${phaseName}" not found in database (as expected)\n`);

        validationResults.details.push({
          entityName: phaseName,
          entityType: 'Phase',
          status: 'correctly_excluded',
        });
      }
    }

    // Summary
    const totalValidated =
      errorEntitiesByType.Project.size +
      errorEntitiesByType.Property.size +
      errorEntitiesByType.Phase.size;

    console.log('\n' + '='.repeat(80));
    console.log('📊 VALIDATION 1 SUMMARY:');
    console.log('='.repeat(80));
    console.log(
      `  ✅ Correctly Excluded: ${validationResults.correctlyExcluded} (${((validationResults.correctlyExcluded / totalValidated) * 100).toFixed(2)}%)`
    );
    console.log(
      `  ❌ Incorrectly Included: ${validationResults.incorrectlyIncluded} (${((validationResults.incorrectlyIncluded / totalValidated) * 100).toFixed(2)}%)`
    );
    console.log(`  📊 Total Entities Validated: ${totalValidated}`);
    console.log('='.repeat(80) + '\n');

    if (validationResults.incorrectlyIncluded === 0) {
      console.log('🎉 SUCCESS! All entities with errors are correctly excluded from database.\n');
    } else {
      console.log(
        `⚠️  WARNING! ${validationResults.incorrectlyIncluded} entities with errors were found in database!\n`
      );
    }

    // Save report
    const report1 = {
      timestamp: new Date().toISOString(),
      validation: 'errors_to_database',
      description: 'Validates that entities with errors are NOT in database',
      summary: {
        totalErrorEntities: totalValidated,
        correctlyExcluded: validationResults.correctlyExcluded,
        incorrectlyIncluded: validationResults.incorrectlyIncluded,
        exclusionRate: `${((validationResults.correctlyExcluded / totalValidated) * 100).toFixed(2)}%`,
        validationPassed: validationResults.incorrectlyIncluded === 0,
      },
      byEntityType: {
        projects: errorEntitiesByType.Project.size,
        property: errorEntitiesByType.Property.size,
        phases: errorEntitiesByType.Phase.size,
      },
      validationResults: validationResults.details,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'errors-to-database-validation-report.json'),
      JSON.stringify(report1, null, 2)
    );
    console.log('✅ Report saved to errors-to-database-validation-report.json\n');

    // Assert
    expect(validationResults.incorrectlyIncluded).toBe(0);
  });

  test('should validate that database entities are NOT in errors CSV', async () => {
    console.log('\n' + '='.repeat(80));
    console.log('  VALIDATION 2: Database → Errors');
    console.log('  Checking that database entities are NOT present in errors CSV');
    console.log('='.repeat(80) + '\n');

    // Create lookup sets for errors by entity type
    const errorEntityLookup = {
      Project: new Set(),
      Property: new Set(),
      Phase: new Set(),
    };

    errorData.forEach((error) => {
      const entityType = error['Entity Type'];
      const entityName = error['Entity Name'];
      if (entityType && entityName) {
        if (errorEntityLookup[entityType]) {
          errorEntityLookup[entityType].add(entityName.toLowerCase().trim());
        }
      }
    });

    console.log('📊 Error lookup sets created:');
    console.log(`  Projects in errors: ${errorEntityLookup.Project.size}`);
    console.log(`  Property in errors: ${errorEntityLookup.Property.size}`);
    console.log(`  Phases in errors: ${errorEntityLookup.Phase.size}\n`);

    const validationResults = {
      correctlyAbsent: 0,
      incorrectlyInErrors: 0,
      details: [],
    };

    // Validate Projects in Database
    console.log('🔍 Validating Database Projects against errors...\n');
    for (const project of dbRecords.projects) {
      const projectName = project.project_name.toLowerCase().trim();
      const isInErrors = errorEntityLookup.Project.has(projectName);

      if (isInErrors) {
        validationResults.incorrectlyInErrors++;
        console.log(`  ❌ ERROR: "${project.project_name}" is in database BUT also has errors`);
        console.log(`     DB ID: ${project.id}`);

        // Get associated errors
        const associatedErrors = errorData.filter(
          (e) =>
            e['Entity Type'] === 'Project' && e['Entity Name'].toLowerCase().trim() === projectName
        );

        console.log(`     Error fields: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: project.project_name,
          entityType: 'Project',
          databaseId: project.id,
          databaseTable: 'projects',
          status: 'incorrectly_in_errors',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
          errorMessages: associatedErrors.map((e) => e['Error Message']),
        });
      } else {
        validationResults.correctlyAbsent++;
        console.log(`  ✅ CORRECT: "${project.project_name}" is in database and NOT in errors\n`);

        validationResults.details.push({
          entityName: project.project_name,
          entityType: 'Project',
          databaseId: project.id,
          databaseTable: 'projects',
          status: 'correctly_absent_from_errors',
        });
      }
    }

    // Validate Property in Database
    console.log('\n🔍 Validating Database Properties against errors...\n');
    for (const property of dbRecords.property) {
      const propertyName = property.property_name.toLowerCase().trim();
      const isInErrors = errorEntityLookup.Property.has(propertyName);

      if (isInErrors) {
        validationResults.incorrectlyInErrors++;
        console.log(`  ❌ ERROR: "${property.property_name}" is in database BUT also has errors`);
        console.log(`     DB ID: ${property.id}`);

        const associatedErrors = errorData.filter(
          (e) =>
            e['Entity Type'] === 'Property' &&
            e['Entity Name'].toLowerCase().trim() === propertyName
        );

        console.log(`     Error fields: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: property.property_name,
          entityType: 'Property',
          databaseId: property.id,
          databaseTable: 'property',
          status: 'incorrectly_in_errors',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
          errorMessages: associatedErrors.map((e) => e['Error Message']),
        });
      } else {
        validationResults.correctlyAbsent++;
        console.log(`  ✅ CORRECT: "${property.property_name}" is in database and NOT in errors\n`);

        validationResults.details.push({
          entityName: property.property_name,
          entityType: 'Property',
          databaseId: property.id,
          databaseTable: 'property',
          status: 'correctly_absent_from_errors',
        });
      }
    }

    // Validate Phases in Database
    console.log('\n🔍 Validating Database Phases against errors...\n');
    for (const phase of dbRecords.phases) {
      const phaseName = phase.phase_name.toLowerCase().trim();
      const isInErrors = errorEntityLookup.Phase.has(phaseName);

      if (isInErrors) {
        validationResults.incorrectlyInErrors++;
        console.log(`  ❌ ERROR: "${phase.phase_name}" is in database BUT also has errors`);
        console.log(`     DB ID: ${phase.id}`);

        const associatedErrors = errorData.filter(
          (e) => e['Entity Type'] === 'Phase' && e['Entity Name'].toLowerCase().trim() === phaseName
        );

        console.log(`     Error fields: ${associatedErrors.map((e) => e.Field).join(', ')}\n`);

        validationResults.details.push({
          entityName: phase.phase_name,
          entityType: 'Phase',
          databaseId: phase.id,
          databaseTable: 'phases',
          status: 'incorrectly_in_errors',
          errorCount: associatedErrors.length,
          errorFields: [...new Set(associatedErrors.map((e) => e.Field))],
          errorMessages: associatedErrors.map((e) => e['Error Message']),
        });
      } else {
        validationResults.correctlyAbsent++;
        console.log(`  ✅ CORRECT: "${phase.phase_name}" is in database and NOT in errors\n`);

        validationResults.details.push({
          entityName: phase.phase_name,
          entityType: 'Phase',
          databaseId: phase.id,
          databaseTable: 'phases',
          status: 'correctly_absent_from_errors',
        });
      }
    }

    // Summary
    const totalDbRecords =
      dbRecords.projects.length + dbRecords.property.length + dbRecords.phases.length;

    console.log('\n' + '='.repeat(80));
    console.log('📊 VALIDATION 2 SUMMARY:');
    console.log('='.repeat(80));
    console.log(
      `  ✅ Correctly Absent from Errors: ${validationResults.correctlyAbsent} (${((validationResults.correctlyAbsent / totalDbRecords) * 100).toFixed(2)}%)`
    );
    console.log(
      `  ❌ Incorrectly in Errors: ${validationResults.incorrectlyInErrors} (${((validationResults.incorrectlyInErrors / totalDbRecords) * 100).toFixed(2)}%)`
    );
    console.log(`  📊 Total Database Entities Validated: ${totalDbRecords}`);
    console.log('='.repeat(80) + '\n');

    if (validationResults.incorrectlyInErrors === 0) {
      console.log('🎉 SUCCESS! All database entities are correctly absent from errors.\n');
    } else {
      console.log(
        `⚠️  WARNING! ${validationResults.incorrectlyInErrors} database entities were found in errors CSV!\n`
      );
    }

    // Save report
    const report2 = {
      timestamp: new Date().toISOString(),
      validation: 'database_to_errors',
      description: 'Validates that database entities are NOT in errors CSV',
      summary: {
        totalDatabaseEntities: totalDbRecords,
        correctlyAbsentFromErrors: validationResults.correctlyAbsent,
        incorrectlyInErrors: validationResults.incorrectlyInErrors,
        absenceRate: `${((validationResults.correctlyAbsent / totalDbRecords) * 100).toFixed(2)}%`,
        validationPassed: validationResults.incorrectlyInErrors === 0,
      },
      byEntityType: {
        projects: dbRecords.projects.length,
        property: dbRecords.property.length,
        phases: dbRecords.phases.length,
      },
      validationResults: validationResults.details,
    };

    fs.writeFileSync(
      path.join(__dirname, '..', 'database-to-errors-validation-report.json'),
      JSON.stringify(report2, null, 2)
    );
    console.log('✅ Report saved to database-to-errors-validation-report.json\n');

    // Assert
    expect(validationResults.incorrectlyInErrors).toBe(0);
  });

  test('should generate comprehensive cross-validation summary report', async () => {
    console.log('\n' + '='.repeat(80));
    console.log('  COMPREHENSIVE CROSS-VALIDATION SUMMARY');
    console.log('='.repeat(80) + '\n');

    // Load both validation reports
    const report1Path = path.join(__dirname, '..', 'errors-to-database-validation-report.json');
    const report2Path = path.join(__dirname, '..', 'database-to-errors-validation-report.json');

    const report1 = JSON.parse(fs.readFileSync(report1Path, 'utf-8'));
    const report2 = JSON.parse(fs.readFileSync(report2Path, 'utf-8'));

    // Create combined summary
    const combinedSummary = {
      timestamp: new Date().toISOString(),
      validationType: 'bidirectional_cross_validation',
      description:
        'Validates that errors and database entities do not overlap - bidirectional check',

      validation1_ErrorsToDatabase: {
        description: 'Entities with errors should NOT be in database',
        totalErrorEntities: report1.summary.totalErrorEntities,
        correctlyExcluded: report1.summary.correctlyExcluded,
        incorrectlyIncluded: report1.summary.incorrectlyIncluded,
        exclusionRate: report1.summary.exclusionRate,
        passed: report1.summary.validationPassed,
      },

      validation2_DatabaseToErrors: {
        description: 'Database entities should NOT be in errors',
        totalDatabaseEntities: report2.summary.totalDatabaseEntities,
        correctlyAbsentFromErrors: report2.summary.correctlyAbsentFromErrors,
        incorrectlyInErrors: report2.summary.incorrectlyInErrors,
        absenceRate: report2.summary.absenceRate,
        passed: report2.summary.validationPassed,
      },

      overallResult: {
        bothValidationsPassed: report1.summary.validationPassed && report2.summary.validationPassed,
        totalIssuesFound: report1.summary.incorrectlyIncluded + report2.summary.incorrectlyInErrors,
        dataIntegrity:
          report1.summary.validationPassed && report2.summary.validationPassed
            ? 'EXCELLENT - No overlap between errors and database'
            : 'ISSUES DETECTED - Overlap exists between errors and database',
      },

      detailedBreakdown: {
        errorEntitiesByType: report1.byEntityType,
        databaseEntitiesByType: report2.byEntityType,
      },
    };

    console.log('📊 BIDIRECTIONAL VALIDATION RESULTS:\n');
    console.log('Validation 1: Errors → Database');
    console.log(
      `  ✅ Correctly Excluded: ${combinedSummary.validation1_ErrorsToDatabase.correctlyExcluded}`
    );
    console.log(
      `  ❌ Incorrectly Included: ${combinedSummary.validation1_ErrorsToDatabase.incorrectlyIncluded}`
    );
    console.log(
      `  📊 Exclusion Rate: ${combinedSummary.validation1_ErrorsToDatabase.exclusionRate}`
    );
    console.log(
      `  ${combinedSummary.validation1_ErrorsToDatabase.passed ? '✅ PASSED' : '❌ FAILED'}\n`
    );

    console.log('Validation 2: Database → Errors');
    console.log(
      `  ✅ Correctly Absent: ${combinedSummary.validation2_DatabaseToErrors.correctlyAbsentFromErrors}`
    );
    console.log(
      `  ❌ Incorrectly in Errors: ${combinedSummary.validation2_DatabaseToErrors.incorrectlyInErrors}`
    );
    console.log(`  📊 Absence Rate: ${combinedSummary.validation2_DatabaseToErrors.absenceRate}`);
    console.log(
      `  ${combinedSummary.validation2_DatabaseToErrors.passed ? '✅ PASSED' : '❌ FAILED'}\n`
    );

    console.log('='.repeat(80));
    console.log('🎯 OVERALL RESULT:');
    console.log('='.repeat(80));
    console.log(`  Total Issues Found: ${combinedSummary.overallResult.totalIssuesFound}`);
    console.log(`  Data Integrity: ${combinedSummary.overallResult.dataIntegrity}`);
    console.log(
      `  ${combinedSummary.overallResult.bothValidationsPassed ? '✅ ALL VALIDATIONS PASSED' : '❌ SOME VALIDATIONS FAILED'}\n`
    );

    // Save comprehensive report
    fs.writeFileSync(
      path.join(__dirname, '..', 'errors-database-cross-validation-summary.json'),
      JSON.stringify(combinedSummary, null, 2)
    );
    console.log(
      '✅ Comprehensive summary saved to errors-database-cross-validation-summary.json\n'
    );

    // Assert overall validation
    expect(combinedSummary.overallResult.bothValidationsPassed).toBeTruthy();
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

  throw new Error('Only PostgreSQL is supported for this validation');
}
