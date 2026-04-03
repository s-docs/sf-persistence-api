import { EntityDefinition, AnnotationParams, FieldDefinition, MethodDefinition } from './types';

export class EntityParser {
    public parse(content: string): EntityDefinition {
        const entity: EntityDefinition = {
            annotations: {},
            fields: [],
            methods: [],
            className: ''
        };

        // 1. Parse Class Annotations and Name
        const classHeaderRegex = /((?:@\w+\([\s\S]*?\)\s+)+)public\s+class\s+(\w+)/;
        const classMatch = content.match(classHeaderRegex);
        if (classMatch) {
            const annBlock = classMatch[1];
            entity.className = classMatch[2];
            const annRegex = /@(\w+)\(([\s\S]*?)\)/g;
            let m;
            while ((m = annRegex.exec(annBlock)) !== null) {
                entity.annotations[m[1]] = this.parseAnnotationParams(m[2]);
            }
        }

        // 2. Parse Fields with multiple annotations
        const fieldRegex = /((?:@\w+\((?:[\s\S]*?)\)\s+)+)(?:(public|private|protected)\s+)?([\w<>, ]+)\s+(\w+);/g;
        let fMatch;
        while ((fMatch = fieldRegex.exec(content)) !== null) {
            const annBlock = fMatch[1];
            const visibility = fMatch[2] || 'public';
            const type = fMatch[3].trim();
            const name = fMatch[4].trim();
            
            const fieldAnns: { [key: string]: AnnotationParams } = {};
            const annRegex = /@(\w+)\(([\s\S]*?)\)/g;
            let m;
            while ((m = annRegex.exec(annBlock)) !== null) {
                fieldAnns[m[1]] = this.parseAnnotationParams(m[2]);
            }
            
            const primary = ['Field', 'Lookup', 'MasterDetail'].find(a => fieldAnns[a]) || 'Field';
            entity.fields.push({
                annotation: primary,
                params: fieldAnns[primary] || {},
                annotations: fieldAnns,
                type,
                name,
                // We'll add visibility to the type definition in next step
                visibility: visibility as any 
            } as any);
        }

        // 3. Parse Methods with multiple annotations
        const methodRegex = /((?:@\w+(?:\((?:[\s\S]*?)\))?\s+)+)([\w<>, ]+)\s+(\w+)\s*\(([\s\S]*?)\);/g;
        let m;
        while ((m = methodRegex.exec(content)) !== null) {
            const annBlock = m[1];
            const returnType = m[2].trim();
            const methodName = m[3].trim();
            const paramsPart = m[4].trim();

            if (returnType === 'class') continue;

            const methodAnns: { [key: string]: AnnotationParams } = {};
            const annRegex = /@(\w+)(?:\(([\s\S]*?)\))?/g;
            let ma;
            while ((ma = annRegex.exec(annBlock)) !== null) {
                methodAnns[ma[1]] = ma[2] ? this.parseAnnotationParams(ma[2]) : {};
            }
            
            const primary = ['Find', 'SOQL', 'Update', 'Upsert', 'Delete'].find(a => methodAnns[a]) || 'Find';

            entity.methods.push({
                annotation: primary,
                params: methodAnns[primary] || {},
                annotations: methodAnns,
                returnType: returnType,
                name: methodName,
                parameters: this.parseMethodParams(paramsPart)
            });
        }

        return entity;
    }

    private parseAnnotationParams(paramString: string): AnnotationParams {
        const params: AnnotationParams = {};
        const pairs = paramString.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
        pairs.forEach(pair => {
            const match = pair.match(/^\s*(\w+)\s*=\s*([\s\S]*)$/);
            if (match) {
                const key = match[1].trim();
                let value = match[2].trim();
                if (value.startsWith('{')) {
                    params[key] = value.slice(1, -1).split(',').map(v => v.trim().replace(/"/g, ''));
                } else {
                    params[key] = value.replace(/^"|"$/g, '');
                }
            } else {
                const val = pair.trim().replace(/^"|"$/g, '');
                if (val) params['value'] = val;
            }
        });
        return params;
    }

    private parseMethodParams(paramString: string): Array<{ type: string; name: string }> {
        if (!paramString.trim()) return [];
        return paramString.split(',').map(p => {
            const parts = p.trim().split(/\s+/);
            return { type: parts[0], name: parts[1] };
        });
    }
}
