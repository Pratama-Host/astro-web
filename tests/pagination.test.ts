import { describe, expect, it } from 'vitest';
import { paginationMeta, parsePagination } from '../src/lib/pagination';

describe('pagination helpers', () => {
  it('uses safe defaults and clamps page size', () => {
    const result = parsePagination(new URL('https://example.test/admin?page=0&pageSize=1000'), {
      defaultPageSize: 25,
      maxPageSize: 50,
    });
    expect(result).toEqual({ page: 1, pageSize: 50, offset: 0 });
  });

  it('rejects non-integer and negative parameters', () => {
    const result = parsePagination(new URL('https://example.test/admin?page=-2&pageSize=3.5'));
    expect(result).toEqual({ page: 1, pageSize: 25, offset: 0 });
  });

  it('calculates exact page state for a partial last page', () => {
    const input = parsePagination(new URL('https://example.test/admin?page=3&pageSize=20'));
    expect(paginationMeta(45, input)).toEqual({
      page: 3,
      pageSize: 20,
      total: 45,
      totalPages: 3,
      hasPrevious: true,
      hasMore: false,
    });
  });

  it('keeps an empty result navigable at page one', () => {
    const input = parsePagination(new URL('https://example.test/admin'));
    expect(paginationMeta(0, input)).toMatchObject({ total: 0, totalPages: 1, hasMore: false });
  });
});
