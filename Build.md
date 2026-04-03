# Build Instructions

This guide is for developers who want to clone, build, and extend the Apex Persistence Framework.

## Prerequisites

- **Node.js** (v16 or higher)
- **npm**
- **Salesforce CLI** (`sf`) - optional, for deployment features

## Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd sf-persistence-api
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

## Development Workflow

### Building the Project
The project is written in TypeScript. To compile it to JavaScript:
```bash
npm run build
```
This will output the compiled files to the `dist/` directory.

### Running in Development
You can run the tool directly using `ts-node` without a separate build step:
```bash
npm start <input-file> <output-directory>
```

### Extending the Templates
The generated Apex code is driven by EJS templates located in `src/templates/`.
- `Entity.cls.ejs`: Template for the Entity model class.
- `Repository.cls.ejs`: Template for the Repository class.

Modify these files to change the structure of the generated code.

## Project Structure

- `src/index.ts`: CLI entry point and argument parsing.
- `src/parser.ts`: Logic for parsing the `.entity` DSL.
- `src/generator.ts`: Core logic for generating files and metadata.
- `src/types.ts`: Type definitions for internal data structures.
- `src/templates/`: EJS templates for code generation.
