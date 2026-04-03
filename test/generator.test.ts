import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Generator } from '../src/generator';

describe('Generator', () => {
    let generator: Generator;
    let tempDir: string;

    beforeEach(() => {
        tempDir = path.join(os.tmpdir(), 'sf-persist-test-' + Math.random().toString(36).substring(7));
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
        generator = new Generator(tempDir);
    });

    afterEach(() => {
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });

    it('should generate files correctly', () => {
        const entityPath = path.join(tempDir, 'Test.entity');
        const content = `
            @Entity(name="Test__c", label="Test", pluralLabel="Tests")
            public class Test {
                @Field(type="Text", label="My Field")
                private String myField;
            }
        `;
        fs.writeFileSync(entityPath, content);

        generator.generate(entityPath);

        // Check if directories were created
        expect(fs.existsSync(path.join(tempDir, 'classes'))).toBe(true);
        expect(fs.existsSync(path.join(tempDir, 'objects', 'Test__c'))).toBe(true);
        expect(fs.existsSync(path.join(tempDir, 'layouts'))).toBe(true);

        // Check if Apex classes were generated
        expect(fs.existsSync(path.join(tempDir, 'classes', 'TestEntity.cls'))).toBe(true);
        expect(fs.existsSync(path.join(tempDir, 'classes', 'TestRepository.cls'))).toBe(true);

        // Check content of generated field
        const fieldXmlPath = path.join(tempDir, 'objects', 'Test__c', 'fields', 'My_Field__c.field-meta.xml');
        expect(fs.existsSync(fieldXmlPath)).toBe(true);
        const fieldXml = fs.readFileSync(fieldXmlPath, 'utf-8');
        expect(fieldXml).toContain('<fullName>My_Field__c</fullName>');
        expect(fieldXml).toContain('<label>My Field</label>');
    });
});
