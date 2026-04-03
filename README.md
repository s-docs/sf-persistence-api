# Apex Persistence Framework

An automated tool to manage Salesforce Custom Objects, Fields, and Page Layouts using a code-first `.entity` DSL. Inspired by Java Persistence API (JPA), it generates standard Apex model classes, Repository classes, and Salesforce Metadata XML files.

## Features

- **Code-First Schema**: Define your Salesforce objects and fields in simple `.entity` files.
- **Automatic Metadata**: Generates `CustomObject`, `CustomField`, and `PageLayout` XML files.
- **Apex Models**: Generates `<Name>Entity` classes with `toObject()` and `fromObject()` mapping logic.
- **Repository Pattern**: Generates `<Name>Repository` classes with CRUD operations (`findById`, `update`, `upsert`, `delete`) and custom query support.
- **JPA-like Annotations**: Use familiar annotations like `@Entity`, `@Field`, `@Lookup`, `@MasterDetail`, and `@Formula`.
- **Integrated Deployment**: Automatically push changes to your Salesforce org via the `sf` CLI.

## Syntax Overview

### Class Annotations

- `@Entity(name="Object_API_Name", label="Label", pluralLabel="Labels", description="...")`: Defines the Salesforce object.
- `@PageLayout(label="Section Label")`: Customizes the primary section of the generated Page Layout.

### Field Annotations

- `@Field(type="Text|Date|Formula|...", label="...", required="true|false", externalId="true|false", apiName="Custom_API_Name")`: Defines a standard field.
- `@Formula("Salesforce_Formula_Expression")`: Used when `type="Formula"`.
- `@Lookup(targetEntity="Object", relationshipName="...", label="...")`: Defines a Lookup relationship.
- `@MasterDetail(targetEntity="Object", relationshipName="...", label="...")`: Defines a Master-Detail relationship.
- `@LayoutItem(behavior="Readonly|Edit|Required")`: Customizes field behavior on the page layout.

### Method Annotations

- `@Find(includeRelationships="true|false")`: Generates a finder method.
- `@SOQL(value="SELECT ...")`: Generates a custom SOQL-based finder method.
- `@Update`, `@Upsert`, `@Delete`: Maps to standard lifecycle operations.

### Example

See [examples/Project.entity](examples/Project.entity) for a complete demonstration.

## Usage

```bash
# Generate from a file and save to force-app
npm start Project.entity force-app

# Generate and deploy to a Salesforce org
npm start -- --in Project.entity --out force-app --orgAlias my-scratch-org
```

## License

This project is licensed under the MIT License - see the [MIT.license](MIT.license) file for details.
