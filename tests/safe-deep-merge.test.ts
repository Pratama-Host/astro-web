import { describe, expect, it } from 'vitest';
import { deepMergeJson } from '../src/lib/safe-deep-merge';

describe('deepMergeJson prototype pollution protection', () => {
  it('merges ordinary nested JSON records', () => {
    expect(deepMergeJson(
      { site: { title: 'Class', theme: 'dark' }, list: [1, 2] },
      { site: { title: 'TKJ XII-9' }, list: [3] },
    )).toEqual({ site: { title: 'TKJ XII-9', theme: 'dark' }, list: [3] });
  });

  it('drops prototype-related keys at every depth', () => {
    const override = JSON.parse(
      '{"safe":{"value":1},"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"nested":{"prototype":{"polluted":true},"ok":true}}',
    );
    const result = deepMergeJson({}, override) as Record<string, unknown>;

    expect(result).toEqual({ safe: { value: 1 }, nested: { ok: true } });
    expect(Object.prototype).not.toHaveProperty('polluted');
    expect(Reflect.get({}, 'polluted')).toBeUndefined();
  });

  it('also sanitizes dangerous keys already present in the base object', () => {
    const base = JSON.parse('{"constructor":{"prototype":{"polluted":true}},"kept":true}');
    const result = deepMergeJson(base, { added: true }) as Record<string, unknown>;

    expect(result).toEqual({ kept: true, added: true });
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});
