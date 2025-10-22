# Allure Report Guide

## 🎯 What is Allure?

Allure is an advanced test reporting framework that provides beautiful, interactive HTML reports with detailed test execution analytics, trends, and history.

## 🚀 Quick Start

### Generate and View Report (All-in-One)

```bash
npm run test:allure
```

This command will:
1. Run all tests
2. Generate the Allure report
3. Automatically open it in your default browser

### Step-by-Step Approach

```bash
# Step 1: Run tests (generates allure-results/)
npm test

# Step 2: Generate HTML report from results
npm run allure:generate

# Step 3: Open the report in browser
npm run allure:open
```

### Quick Serve (Alternative)

```bash
# Generate and serve in one command
npm run allure:serve
```

## 📊 What You'll See in Allure Reports

### 1. **Overview Dashboard**
- Total tests executed
- Pass/Fail/Skip statistics
- Success rate percentage
- Test duration and timing

### 2. **Suites**
- Tests grouped by suite
- Individual test status
- Detailed test steps
- Console output and logs

### 3. **Graphs**
- Status distribution (pie chart)
- Severity distribution
- Duration trends
- Success rate over time

### 4. **Timeline**
- Visual representation of test execution
- Parallel execution view
- Test duration bars
- Identify bottlenecks

### 5. **Behaviors (BDD)**
- Tests organized by features
- Epic → Feature → Story hierarchy
- Business-oriented view

### 6. **Packages**
- Tests organized by file structure
- Package-level statistics

### 7. **Categories**
- Failed tests categorized by error type
- Product/Infrastructure/Test defects
- Custom categorization support

## 📁 Directory Structure

```
XMLVALIDATOR/
├── allure-results/          # Raw test results (JSON)
│   ├── *-result.json        # Test results
│   └── *-attachment.txt     # Console logs
│
└── allure-report/           # Generated HTML report
    ├── index.html           # Main report page
    ├── data/                # Report data
    └── history/             # Historical trends
```

## 🔧 Available NPM Scripts

| Command | Description |
|---------|-------------|
| `npm test` | Run tests and generate allure-results |
| `npm run allure:generate` | Generate HTML report from results |
| `npm run allure:open` | Open existing report in browser |
| `npm run allure:serve` | Generate and serve report (one command) |
| `npm run test:allure` | Run tests + generate + open report |

## 📈 Features in Your Reports

### Test Suites Included

1. **API to Database Validation**
   - API accessibility test
   - Database connectivity test
   - Entity existence validation (142 records)
   - Data consistency checks
   - Statistical analysis

2. **Error Validation (CSV → API)**
   - API connection test
   - Response structure validation
   - Project name validation
   - Error exclusion validation (119 entities)
   - Field validation
   - Error pattern analysis

### Detailed Information Per Test

- ✅ Test name and description
- ✅ Execution status (passed/failed/skipped)
- ✅ Duration in milliseconds
- ✅ Console output and logs
- ✅ Test parameters and data
- ✅ Error stack traces (if failed)
- ✅ Attachments (screenshots, JSON, etc.)

## 🎨 Customization Options

### Add Test Descriptions

```javascript
test('test name', async () => {
  await test.info().annotations.push({
    type: 'description',
    description: 'This test validates...'
  });
  // ... test code
});
```

### Add Severity

```javascript
import { test, expect } from '@playwright/test';

test('critical test', async () => {
  await test.info().annotations.push({
    type: 'severity',
    description: 'critical'
  });
  // ... test code
});
```

### Attach Screenshots/Files

```javascript
await test.info().attach('screenshot', {
  body: await page.screenshot(),
  contentType: 'image/png',
});
```

## 🗂️ Report Retention

- **allure-results/**: Cleared on each `npm run allure:generate --clean`
- **allure-report/**: Contains the latest generated report
- Both directories are git-ignored (not committed to repository)

## 💡 Best Practices

1. **Run tests regularly** to build historical trends
2. **Review the Timeline** to identify slow tests
3. **Check Categories** to group similar failures
4. **Use Behaviors view** for stakeholder presentations
5. **Attach relevant data** (API responses, screenshots) to tests

## 🔍 Analyzing Test Results

### Passed Tests
- Green checkmark ✅
- Execution time displayed
- Console logs available

### Failed Tests
- Red X ❌
- Error message and stack trace
- Failed assertion details
- Attached logs and screenshots

### Skipped Tests
- Gray dash ➖
- Reason for skip (if provided)

## 📊 Sample Statistics from Latest Run

```
Total Tests: 11
Passed: 11 (100%)
Failed: 0 (0%)
Duration: ~954ms
```

### Test Breakdown

**API to Database Validation:** 5 tests
- All API entities exist in database: ✅ (142/142 matched)
- Data consistency validation: ✅ (0 inconsistencies)

**Error Validation:** 6 tests
- Error exclusion validation: ✅ (119/119 correctly excluded)
- Field validation: ✅
- Pattern analysis: ✅

## 🌐 Viewing Reports

### Local Server

When you run `npm run allure:serve`, a local server starts at:
```
http://localhost:PORT
```

The browser will open automatically.

### Static HTML

After running `npm run allure:generate`, you can manually open:
```
allure-report/index.html
```

## 🛠️ Troubleshooting

### Command Not Found

```bash
npm install --save-dev allure-commandline
```

### Reports Not Generating

1. Ensure tests ran successfully: `npm test`
2. Check `allure-results/` directory exists
3. Verify `playwright.config.js` has Allure reporter configured

### Port Already in Use

```bash
# Kill the process using the port
npx kill-port PORT_NUMBER

# Or use a different port
allure serve allure-results -p 8080
```

## 📚 Additional Resources

- [Allure Documentation](https://docs.qameta.io/allure/)
- [Playwright Allure Reporter](https://www.npmjs.com/package/allure-playwright)
- [Test Report Examples](https://demo.qameta.io/allure/)

---

**Last Updated:** 2025-10-22

