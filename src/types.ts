export interface AnnotationParams {
    [key: string]: string | string[];
}

export interface FieldDefinition {
    annotation: string;
    params: AnnotationParams;
    annotations: { [key: string]: AnnotationParams };
    type: string;
    name: string;
    visibility: 'public' | 'private' | 'protected';
}

export interface MethodDefinition {
    annotation: string;
    params: AnnotationParams;
    annotations: { [key: string]: AnnotationParams };
    returnType: string;
    name: string;
    parameters: Array<{ type: string; name: string }>;
}

export interface EntityDefinition {
    className: string;
    annotations: { [key: string]: AnnotationParams };
    fields: FieldDefinition[];
    methods: MethodDefinition[];
}
