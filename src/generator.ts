import * as fs from 'fs';
import * as path from 'path';
import * as ejs from 'ejs';
import { create } from 'xmlbuilder2';
import { consola } from 'consola';
import { EntityParser } from './parser';
import { EntityDefinition, FieldDefinition } from './types';

export class Generator {
    private parser: EntityParser;
    private standardTypes = ['String', 'Integer', 'Double', 'Decimal', 'Boolean', 'Date', 'DateTime', 'Id', 'Long'];

    constructor(private outputDir: string) {
        this.parser = new EntityParser();
        this.ensureDirectories();
    }

    private ensureDirectories() {
        const dirs = ['classes', 'objects', 'layouts'];
        dirs.forEach(dir => {
            const fullPath = path.join(this.outputDir, dir);
            if (!fs.existsSync(fullPath)) {
                fs.mkdirSync(fullPath, { recursive: true });
            }
        });
    }

    public generate(filePath: string) {
        const content = fs.readFileSync(filePath, 'utf-8');
        const entity = this.parser.parse(content);
        
        // Pre-process fields to compute API names
        entity.fields.forEach(f => {
            (f as any).computedApiName = this.deriveApiName(f);
        });

        this.generateEntityClass(entity);
        this.generateRepositoryClass(entity);
        this.generateMetadata(entity);
        this.generatePageLayout(entity);
    }

    private deriveApiName(field: FieldDefinition): string {
        let name = field.params.apiName as string || field.params.name as string || field.params.field as string;
        
        if (name) {
            if (name.endsWith('__c')) {
                const stripped = name.slice(0, -3);
                consola.warn(`Field '${field.name}': Stripping '__c' from explicit apiName '${name}'. The framework automatically appends '__c' for custom fields.`);
                name = stripped;
            }
            return `${name}__c`;
        }

        const label = field.params.label as string || field.name;
        // Replace non-alphanumeric with _, collapse multiples, trim _, add __c
        let apiName = label.replace(/[^a-zA-Z0-9]/g, '_')
                           .replace(/_+/g, '_')
                           .replace(/^_|_$/g, '');
        
        return `${apiName}__c`;
    }

    private generatePageLayout(entity: EntityDefinition) {
        const layoutName = `${entity.className}-${entity.annotations.Entity.label} Layout`;
        const pageLayout = entity.annotations.PageLayout || {};
        
        const doc = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('Layout', { xmlns: 'http://soap.sforce.com/2006/04/metadata' });
            
        const layoutSections = doc.ele('layoutSections');
        layoutSections.ele('customLabel').txt('false').up()
            .ele('detailHeading').txt('false').up()
            .ele('editHeading').txt('true').up()
            .ele('label').txt((pageLayout.label as string) || 'Information').up();
            
        const layoutColumns = layoutSections.ele('layoutColumns');
        
        layoutColumns.ele('layoutItems')
            .ele('behavior').txt('Required').up()
            .ele('field').txt('Name').up()
        .up();
        
        entity.fields.forEach(field => {
            const layoutItem = field.annotations.LayoutItem || {};
            const behavior = (layoutItem.behavior as string) || (field.params.required === 'true' || field.annotation === 'MasterDetail' ? 'Required' : 'Edit');
            const fieldName = (field as any).computedApiName;
            
            layoutColumns.ele('layoutItems')
                .ele('behavior').txt(behavior).up()
                .ele('field').txt(fieldName).up()
            .up();
        });

        layoutSections.ele('layoutColumns').up();

        doc.ele('showEmailCheckbox').txt('false').up()
            .ele('showHighlightsPanel').txt('false').up()
            .ele('showInteractionLogPanel').txt('false').up()
            .ele('showRunAssignmentRulesCheckbox').txt('false').up()
            .ele('showSubmitAndAttachButton').txt('false').up();

        fs.writeFileSync(path.join(this.outputDir, 'layouts', `${layoutName}.layout-meta.xml`), doc.end({ prettyPrint: true }));
    }

    private generateEntityClass(entity: EntityDefinition) {
        const templatePath = path.join(__dirname, 'templates', 'Entity.cls.ejs');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const dateStr = new Date().toISOString().split('T')[0];
        
        const rendered = ejs.render(template, { 
            entity, 
            standardTypes: this.standardTypes, 
            dateStr 
        });
        
        fs.writeFileSync(path.join(this.outputDir, 'classes', `${entity.className}Entity.cls`), rendered.trim());
        this.writeMetaXml(path.join(this.outputDir, 'classes', `${entity.className}Entity.cls-meta.xml`), 'ApexClass');
    }

    private generateRepositoryClass(entity: EntityDefinition) {
        const templatePath = path.join(__dirname, 'templates', 'Repository.cls.ejs');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const dateStr = new Date().toISOString().split('T')[0];
        
        const extField = entity.fields.find(f => f.params.externalId === 'true');
        const extFieldName = extField ? ((extField as any).computedApiName) : null;
        
        const rendered = ejs.render(template, { 
            entity, 
            standardTypes: this.standardTypes, 
            dateStr, 
            extFieldName 
        });
        
        fs.writeFileSync(path.join(this.outputDir, 'classes', `${entity.className}Repository.cls`), rendered.trim());
        this.writeMetaXml(path.join(this.outputDir, 'classes', `${entity.className}Repository.cls-meta.xml`), 'ApexClass');
    }

    private generateMetadata(entity: EntityDefinition) {
        const objectName = entity.annotations.Entity.name as string;
        const objectDir = path.join(this.outputDir, 'objects', objectName);
        if (!fs.existsSync(objectDir)) fs.mkdirSync(objectDir, { recursive: true });

        const objXml = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('CustomObject', { xmlns: 'http://soap.sforce.com/2006/04/metadata' })
                .ele('label').txt(entity.annotations.Entity.label as string).up()
                .ele('pluralLabel').txt(entity.annotations.Entity.pluralLabel as string).up()
                .ele('deploymentStatus').txt('Deployed').up()
                .ele('sharingModel').txt(entity.fields.some(f => f.annotation === 'MasterDetail') ? 'ControlledByParent' : 'ReadWrite').up()
                .ele('nameField')
                    .ele('label').txt(entity.annotations.Entity.label + ' Name').up()
                    .ele('type').txt('Text').up()
                .up()
            .end({ prettyPrint: true });
        
        fs.writeFileSync(path.join(objectDir, `${objectName}.object-meta.xml`), objXml);

        const fieldsDir = path.join(objectDir, 'fields');
        if (!fs.existsSync(fieldsDir)) fs.mkdirSync(fieldsDir, { recursive: true });

        entity.fields.forEach(field => {
            const fieldName = (field as any).computedApiName;
            const fieldXml = this.generateFieldXml(field);
            fs.writeFileSync(path.join(fieldsDir, `${fieldName}.field-meta.xml`), fieldXml);
        });
    }

    private generateFieldXml(field: FieldDefinition): string {
        const fieldName = (field as any).computedApiName;
        const root = create({ version: '1.0', encoding: 'UTF-8' })
            .ele('CustomField', { xmlns: 'http://soap.sforce.com/2006/04/metadata' })
                .ele('fullName').txt(fieldName).up()
                .ele('label').txt((field.params.label as string) || field.name).up();

        if (field.params.description) {
            root.ele('description').txt(field.params.description as string).up();
        }
        if (field.params.helpText) {
            root.ele('inlineHelpText').txt(field.params.helpText as string).up();
        }

        if (field.annotation === 'Field') {
            let sfType = field.params.type as string;

            if (sfType === 'Formula') {
                const formulaAnn = field.annotations.Formula;
                if (formulaAnn && formulaAnn.value) {
                    root.ele('formula').txt(formulaAnn.value as string).up();
                    root.ele('formulaTreatBlanksAs').txt('BlankAsZero').up();
                    
                    // Determine return type based on Apex type
                    const apexType = field.type;
                    if (apexType === 'String') sfType = 'Text';
                    else if (apexType === 'Boolean') sfType = 'Checkbox';
                    else if (['Integer', 'Double', 'Decimal'].includes(apexType)) sfType = 'Number';
                    else if (apexType === 'Date') sfType = 'Date';
                    else if (apexType === 'DateTime') sfType = 'DateTime';

                    if (sfType === 'Number') {
                        root.ele('precision').txt('18').up();
                        root.ele('scale').txt('2').up();
                    }
                }
            }

            root.ele('type').txt(sfType).up();
            if (field.params.length && sfType !== 'LongTextArea') root.ele('length').txt(field.params.length as string).up();
            if (sfType === 'LongTextArea') {
                root.ele('length').txt(field.params.length as string || '32768').up();
                root.ele('visibleLines').txt('3').up();
            }
            if (field.params.required === 'true') root.ele('required').txt('true').up();
            if (field.params.unique === 'true') root.ele('unique').txt('true').up();
            if (field.params.externalId === 'true') root.ele('externalId').txt('true').up();
        } else if (field.annotation === 'Lookup') {
            root.ele('type').txt('Lookup').up()
                .ele('referenceTo').txt(field.params.targetEntity as string).up()
                .ele('relationshipName').txt((field.params.relationshipName as string) || field.name + 's').up();
        } else if (field.annotation === 'MasterDetail') {
            root.ele('type').txt('MasterDetail').up()
                .ele('referenceTo').txt(field.params.targetEntity as string).up()
                .ele('relationshipName').txt((field.params.relationshipName as string) || field.name + 's').up()
                .ele('writeRequiresMasterRead').txt('false').up();
        }

        return root.end({ prettyPrint: true });
    }

    private writeMetaXml(filePath: string, type: string) {
        const xml = create({ version: '1.0', encoding: 'UTF-8' })
            .ele(type, { xmlns: 'http://soap.sforce.com/2006/04/metadata' })
                .ele('apiVersion').txt('60.0').up()
                .ele('status').txt('Active').up()
            .end({ prettyPrint: true });
        fs.writeFileSync(filePath, xml);
    }
}
