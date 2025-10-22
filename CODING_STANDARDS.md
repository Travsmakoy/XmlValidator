# Coding Standards

This project follows industry-standard JavaScript coding practices using ESLint and Prettier.

## 📋 Tools

- **ESLint** - Code quality and style linting
- **Prettier** - Code formatting
- **eslint-config-prettier** - Integration between ESLint and Prettier
- **eslint-plugin-prettier** - Runs Prettier as an ESLint rule

---

## 🎯 Code Quality Rules

### ESLint Rules

The project enforces the following rules:

- ✅ **No console warnings** - `console.log()` is allowed (useful for test output)
- ✅ **Prefer const** - Use `const` for variables that don't change
- ✅ **No var** - Always use `const` or `let`, never `var`
- ✅ **Strict equality** - Always use `===` instead of `==`
- ✅ **Curly braces** - Always use braces for control statements
- ✅ **Semicolons** - Always use semicolons
- ✅ **Single quotes** - Prefer single quotes for strings

### Prettier Configuration

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "auto"
}
```

---

## 📝 Code Style Examples

### ✅ Good

```javascript
const API_CONFIG = {
  COLLECTION_PATH: '/collections/properties/documents/search',
  API_KEY: '[TYPESENSE_API_KEY from .env]',
  PER_PAGE: 250,
};

const fetchData = async (request) => {
  const response = await request.get(API_CONFIG.COLLECTION_PATH, {
    params: {
      q: '*',
      page: 1,
      per_page: API_CONFIG.PER_PAGE,
    },
  });

  if (response.ok()) {
    return await response.json();
  }

  throw new Error('Failed to fetch data');
};
```

### ❌ Bad

```javascript
// Using var instead of const
var config = {
  path: '/api',
};

// Using == instead of ===
if (data.count == 0) {
  console.log('empty');
}

// Missing braces
if (error) throw error;

// Using double quotes
const message = "Hello World";
```

---

## 🛠️ Available Commands

### Linting

```bash
# Check for linting errors
npm run lint

# Fix linting errors automatically
npm run lint:fix
```

### Formatting

```bash
# Format all files
npm run format

# Check if files are formatted (CI)
npm run format:check
```

### Testing

```bash
# Run tests
npm test

# Run tests with UI
npm run test:ui

# Run tests in headed mode
npm run test:headed
```

---

## 🔄 Development Workflow

### Before Committing

1. **Format your code:**
   ```bash
   npm run format
   ```

2. **Check for linting errors:**
   ```bash
   npm run lint
   ```

3. **Run tests:**
   ```bash
   npm test
   ```

### IDE Integration

#### VS Code

Install the following extensions:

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

---

## 📂 File Structure

```
XMLVALIDATOR/
├── tests/
│   └── api-validation.spec.js    # Test files following standards
├── .eslintrc.json                 # ESLint configuration
├── .prettierrc.json               # Prettier configuration
├── .prettierignore                # Files to ignore for Prettier
├── playwright.config.js           # Playwright config (formatted)
├── package.json                   # NPM scripts and dependencies
└── CODING_STANDARDS.md            # This file
```

---

## 🎨 Key Improvements

### 1. **Constants Configuration**

```javascript
// Before
const response = await request.get('/collections/properties/documents/search', {
  headers: { 'X-TYPESENSE-API-KEY': '[TYPESENSE_API_KEY from .env]' },
});

// After
const API_CONFIG = {
  COLLECTION_PATH: '/collections/properties/documents/search',
  API_KEY: '[TYPESENSE_API_KEY from .env]',
};

const response = await request.get(API_CONFIG.COLLECTION_PATH, {
  headers: { 'X-TYPESENSE-API-KEY': API_CONFIG.API_KEY },
});
```

### 2. **Consistent Formatting**

- Single quotes throughout
- Proper indentation (2 spaces)
- Trailing commas in objects and arrays
- Line length max 100 characters

### 3. **Best Practices**

- Use `const` for values that don't change
- Use `let` for values that will be reassigned
- Never use `var`
- Always use strict equality (`===`)
- Add semicolons consistently

---

## 🚀 CI/CD Integration

### Pre-commit Hook (Recommended)

Install husky:

```bash
npm install --save-dev husky
npx husky init
```

Add to `.husky/pre-commit`:

```bash
#!/bin/sh
npm run lint
npm run format:check
npm test
```

### GitHub Actions (Example)

```yaml
name: Code Quality

on: [push, pull_request]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run lint
      - run: npm run format:check
      - run: npm test
```

---

## ✅ Code Review Checklist

Before submitting code, ensure:

- [ ] Code is formatted with Prettier (`npm run format`)
- [ ] No ESLint errors (`npm run lint`)
- [ ] All tests pass (`npm test`)
- [ ] No console errors or warnings
- [ ] Code follows naming conventions
- [ ] Functions are small and focused
- [ ] Comments explain "why", not "what"

---

## 📚 Resources

- [ESLint Documentation](https://eslint.org/)
- [Prettier Documentation](https://prettier.io/)
- [Airbnb JavaScript Style Guide](https://github.com/airbnb/javascript)
- [Clean Code JavaScript](https://github.com/ryanmcdermott/clean-code-javascript)

---

**Last Updated:** $(date +%Y-%m-%d)

