import {describe, expect, test} from 'vitest';

import {toBodyParameters, toDocumentedParameter} from './resolveOpenAPI';

const EXPERIMENTAL_NOTICE =
  '**Experimental:** This parameter is under active development and may change.\n\n';

describe('toDocumentedParameter', () => {
  test('marks a parameter experimental and keeps the notice in the description', () => {
    const description = `${EXPERIMENTAL_NOTICE}Optional fields to expand. Pass \`context\` to include attribute metadata.`;
    const parameter = toDocumentedParameter({
      name: 'expand',
      description,
      required: false,
      'x-sentry-experimental': true,
    });

    expect(parameter.experimental).toBe(true);
    expect(parameter.description).toBe(description);
  });

  test('keeps the description when the extension is set without a notice', () => {
    const parameter = toDocumentedParameter({
      name: 'expand',
      description: 'Optional fields to expand.',
      required: false,
      'x-sentry-experimental': true,
    });

    expect(parameter.experimental).toBe(true);
    expect(parameter.description).toBe('Optional fields to expand.');
  });

  test('leaves stable parameters unchanged', () => {
    const parameter = toDocumentedParameter({
      name: 'project',
      description: '**Experimental:** not really, this is just text.',
      required: true,
    });

    expect(parameter.experimental).toBe(false);
    expect(parameter.description).toBe(
      '**Experimental:** not really, this is just text.'
    );
  });
});

describe('toBodyParameters', () => {
  test('documents the fields of objects inside an array', () => {
    const [widgets] = toBodyParameters({
      properties: {
        widgets: {
          type: 'array',
          description: 'Widgets on the dashboard.',
          items: {
            type: 'object',
            required: ['title'],
            properties: {
              title: {type: 'string', description: 'Widget title.'},
              queries: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    aggregates: {
                      type: 'array',
                      items: {type: 'string'},
                      description: 'Aggregates to compute.',
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    expect(widgets.schema).toEqual({type: 'array', format: '', items: {type: 'object'}});
    expect(widgets.children?.map(child => [child.name, child.required])).toEqual([
      ['title', true],
      ['queries', false],
    ]);
    const aggregates = widgets.children?.[1].children?.[0];
    expect(aggregates?.description).toBe('Aggregates to compute.');
    expect(aggregates?.schema.items).toEqual({type: 'string'});
    expect(aggregates?.children).toBeUndefined();
  });

  test('unwraps a single-branch allOf and keeps the outer description', () => {
    const [layout] = toBodyParameters({
      properties: {
        layout: {
          nullable: true,
          description: 'Grid position.',
          allOf: [
            {
              type: 'object',
              description: 'Serializer docstring.',
              properties: {x: {type: 'integer', description: 'Column.'}},
            },
          ],
        },
      },
    });

    expect(layout.description).toBe('Grid position.');
    expect(layout.schema.type).toBe('object');
    expect(layout.children?.map(child => child.name)).toEqual(['x']);
  });

  test('stops nesting at the depth limit', () => {
    let schema: Record<string, any> = {type: 'object', properties: {}};
    const root = {properties: {level0: schema}};
    for (let level = 1; level <= 6; level++) {
      const child = {type: 'object', properties: {}};
      schema.properties[`level${level}`] = child;
      schema = child;
    }

    let depth = 0;
    let params = toBodyParameters(root);
    while (params[0]?.children) {
      params = params[0].children;
      depth++;
    }
    expect(depth).toBe(4);
  });
});
