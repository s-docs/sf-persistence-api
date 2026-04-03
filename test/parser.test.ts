import { EntityParser } from '../src/parser';

describe('EntityParser', () => {
    let parser: EntityParser;

    beforeEach(() => {
        parser = new EntityParser();
    });

    it('should parse class-level annotations', () => {
        const content = `
            @Entity(name="Test__c", label="Test")
            @PageLayout(label="Custom Layout")
            public class Test { }
        `;
        const result = parser.parse(content);
        expect(result.className).toBe('Test');
        expect(result.annotations.Entity.name).toBe('Test__c');
        expect(result.annotations.PageLayout.label).toBe('Custom Layout');
    });

    it('should parse fields with visibility and annotations', () => {
        const content = `
            @Entity(name="T__c")
            public class T {
                @Field(type="Text", label="Name")
                private String name;

                @Field(type="Date")
                public Date startDate;
            }
        `;
        const result = parser.parse(content);
        expect(result.fields).toHaveLength(2);
        
        const nameField = result.fields.find(f => f.name === 'name');
        expect(nameField?.visibility).toBe('private');
        expect(nameField?.annotation).toBe('Field');
        expect(nameField?.params.type).toBe('Text');

        const dateField = result.fields.find(f => f.name === 'startDate');
        expect(dateField?.visibility).toBe('public');
    });

    it('should parse formula fields', () => {
        const content = `
            @Entity(name="T__c")
            public class T {
                @Field(type="Formula")
                @Formula("Name & ' - ' & Id")
                private String fullName;
            }
        `;
        const result = parser.parse(content);
        const field = result.fields[0];
        expect(field.annotations.Formula.value).toBe("Name & ' - ' & Id");
    });

    it('should parse methods', () => {
        const content = `
            @Entity(name="T__c")
            public class T {
                @Find(includeRelationships="true")
                Project findByRef(String ref);

                @SOQL(value="SELECT Id FROM T__c")
                List<T> findAll();
            }
        `;
        const result = parser.parse(content);
        expect(result.methods).toHaveLength(2);
        
        const findMethod = result.methods.find(m => m.name === 'findByRef');
        expect(findMethod?.annotation).toBe('Find');
        expect(findMethod?.params.includeRelationships).toBe('true');

        const soqlMethod = result.methods.find(m => m.name === 'findAll');
        expect(soqlMethod?.annotation).toBe('SOQL');
        expect(soqlMethod?.params.value).toBe("SELECT Id FROM T__c");
    });
});
