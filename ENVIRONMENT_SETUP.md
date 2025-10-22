# Environment Setup Guide

This guide explains how to configure environment variables for the validation suite.

## 🔐 Security

**IMPORTANT:** Sensitive credentials are stored in `.env` which is **gitignored**. Never commit this file to version control.

## 📋 Setup Steps

### 1. Copy the example file

```bash
cp .env.example .env
```

### 2. Edit `.env` with your actual credentials

Open `.env` and replace the placeholder values with your actual configuration:

```bash
# Typesense API Configuration
TYPESENSE_API_URL=http://your-typesense-server:8108
TYPESENSE_API_KEY=your-actual-api-key
TYPESENSE_COLLECTION_PATH=/collections/properties/documents/search

# PostgreSQL Database Configuration
DB_TYPE=postgresql
DB_HOST=your-actual-database-host
DB_PORT=5433
DB_USER=your-database-username
DB_PASSWORD=your-database-password
DB_DATABASE=your-database-name

# XML Feed URL
XML_FEED_URL=https://aqaryproperty.com/investment/investment/project.xml
```

### 3. Verify .gitignore

Ensure `.env` is listed in `.gitignore`:

```
.env
```

✅ This file is already gitignored in this project.

## 🔑 Environment Variables

### Typesense API

| Variable | Description | Example |
|----------|-------------|---------|
| `TYPESENSE_API_URL` | Typesense server URL | `http://your-server:8108` |
| `TYPESENSE_API_KEY` | API authentication key | `your-api-key` |
| `TYPESENSE_COLLECTION_PATH` | Collection endpoint path | `/collections/properties/documents/search` |

### PostgreSQL Database

| Variable | Description | Example |
|----------|-------------|---------|
| `DB_TYPE` | Database type | `postgresql` |
| `DB_HOST` | Database server host | `your-db-host` |
| `DB_PORT` | Database server port | `5432` |
| `DB_USER` | Database username | `your-username` |
| `DB_PASSWORD` | Database password | `your-password` |
| `DB_DATABASE` | Database name | `your-database` |

### XML Feed

| Variable | Description | Example |
|----------|-------------|---------|
| `XML_FEED_URL` | XML feed URL | `https://aqaryproperty.com/investment/investment/project.xml` |

## 🧪 Testing Configuration

After setting up your `.env` file, run tests to verify:

```bash
# Run all tests
npm test

# Run specific test suite
npx playwright test api-to-database
```

## 🚀 Fallback Values

All test files include fallback values if environment variables are not set. However, **using environment variables is strongly recommended** for:

- ✅ Security (credentials not in code)
- ✅ Flexibility (easy to change environments)
- ✅ Team collaboration (each developer can use their own credentials)

## 📦 CI/CD Integration

For continuous integration environments, set environment variables through your CI/CD platform:

### GitHub Actions Example

```yaml
env:
  TYPESENSE_API_URL: ${{ secrets.TYPESENSE_API_URL }}
  TYPESENSE_API_KEY: ${{ secrets.TYPESENSE_API_KEY }}
  DB_HOST: ${{ secrets.DB_HOST }}
  DB_PORT: ${{ secrets.DB_PORT }}
  DB_USER: ${{ secrets.DB_USER }}
  DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
  DB_DATABASE: ${{ secrets.DB_DATABASE }}
```

### GitLab CI Example

```yaml
variables:
  TYPESENSE_API_URL: ${TYPESENSE_API_URL}
  TYPESENSE_API_KEY: ${TYPESENSE_API_KEY}
  DB_HOST: ${DB_HOST}
  DB_PASSWORD: ${DB_PASSWORD}
```

## 🔍 Verification

To verify your environment is properly configured:

```bash
# Check if .env exists
ls -la .env

# Verify .env is gitignored
git status .env
# Should show: "The following paths are ignored by one of your .gitignore files"
```

## ⚠️ Important Notes

1. **Never commit `.env`** - It contains sensitive credentials
2. **Keep `.env.example` updated** - When adding new variables, update the example
3. **Document new variables** - Add them to this guide
4. **Use strong passwords** - Follow security best practices
5. **Rotate credentials** - Change passwords regularly

## 🆘 Troubleshooting

### Tests fail with connection errors

- Verify your `.env` file exists in the project root
- Check that all required variables are set
- Test database connectivity separately
- Verify API endpoint is accessible

### Environment variables not loading

- Ensure `dotenv` package is installed: `npm install`
- Check that `require('dotenv').config()` is at the top of test files
- Restart your test runner after changing `.env`

### Accidentally committed .env

If you accidentally committed `.env`:

```bash
# Remove from git but keep local file
git rm --cached .env

# Commit the removal
git commit -m "Remove .env from version control"

# Rotate all credentials in the .env file
# Update passwords and API keys on the server side
```

---

**Last Updated:** 2025-10-22  
**Security Level:** 🔐 High - Credentials Protected

