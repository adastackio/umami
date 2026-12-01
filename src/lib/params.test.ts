import { describe, expect, test } from 'vitest';
import { OPERATORS } from './constants';
import { filtersObjectToArray } from './params';

describe('filtersObjectToArray', () => {
  // name and paramName become SQL placeholder names ({{name}} / {name:Type}).
  // Object filters arrive from request bodies (compat Reports API), so letting them
  // pick those names allows breaking out of the placeholder into raw SQL.
  const injection = 'p}} or 1=1 --';

  test('parses string report filters and keeps a server-supplied prefix', () => {
    const [filter] = filtersObjectToArray({ path: 'eq./pricing' }, { prefix: 'website_event.' });

    expect(filter).toEqual({
      name: 'path',
      paramName: undefined,
      column: 'url_path',
      operator: OPERATORS.equals,
      value: ['/pricing'],
      prefix: 'website_event.',
    });
  });

  test('keeps numbered string keys as distinct params for repeated filters', () => {
    const filters = filtersObjectToArray({
      path: 'eq./a',
      path1: 'c.pricing',
    } as any);

    expect(
      filters.map(({ name, paramName, operator, value }) => ({
        name,
        paramName,
        operator,
        value,
      })),
    ).toEqual([
      { name: 'path', paramName: undefined, operator: OPERATORS.equals, value: ['/a'] },
      { name: 'path', paramName: 'path1', operator: OPERATORS.contains, value: 'pricing' },
    ]);
  });

  test('ignores client-supplied paramName in object filters', () => {
    const [filter] = filtersObjectToArray({
      entry: { name: 'entry', operator: OPERATORS.contains, value: 'x', paramName: injection },
    } as any);

    expect(filter.name).toBe('entry');
    expect(filter.paramName).toBeUndefined();
  });

  test('ignores client-supplied name in object filters', () => {
    const [filter] = filtersObjectToArray({
      entry: { name: injection, operator: OPERATORS.contains, value: 'x' },
    } as any);

    expect(filter.name).toBe('entry');
    expect(filter.paramName).toBeUndefined();
  });

  test('keeps numbered keys as distinct params for repeated filters', () => {
    const [filter] = filtersObjectToArray({
      path1: { name: 'path', operator: OPERATORS.equals, value: '/a', paramName: injection },
    } as any);

    expect(filter.name).toBe('path');
    expect(filter.paramName).toBe('path1');
    expect(filter.value).toBe('/a');
  });

  // prefix and column are concatenated into the column expression, so a client value
  // there is raw SQL. Only operator and value may come from the request body.
  test('ignores client-supplied prefix and column in object filters', () => {
    const [filter] = filtersObjectToArray({
      path1: {
        name: 'path',
        operator: OPERATORS.equals,
        value: '/a',
        prefix: injection,
        column: injection,
      },
    } as any);

    expect(filter).toEqual({
      name: 'path',
      paramName: 'path1',
      column: 'url_path',
      operator: OPERATORS.equals,
      value: '/a',
      prefix: undefined,
    });
  });

  test('keeps server-supplied prefix for object filters', () => {
    const [filter] = filtersObjectToArray(
      { path: { name: 'path', operator: OPERATORS.equals, value: '/a', prefix: injection } } as any,
      { prefix: 'e.' },
    );

    expect(filter.prefix).toBe('e.');
  });
});
