export type PaginationInput = {
  page: number;
  pageSize: number;
  offset: number;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPrevious: boolean;
  hasMore: boolean;
};

/** Parse a bounded page window from URL query parameters. */
export function parsePagination(
  url: URL,
  options: { defaultPageSize?: number; maxPageSize?: number; maxPage?: number } = {},
): PaginationInput {
  const defaultPageSize = Math.max(1, options.defaultPageSize ?? 25);
  const maxPageSize = Math.max(defaultPageSize, options.maxPageSize ?? 100);
  const maxPage = Math.max(1, options.maxPage ?? 100_000);
  const rawPage = Number(url.searchParams.get('page'));
  const rawPageSize = Number(url.searchParams.get('pageSize'));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0
    ? Math.min(rawPage, maxPage)
    : 1;
  const pageSize = Number.isSafeInteger(rawPageSize) && rawPageSize > 0
    ? Math.min(rawPageSize, maxPageSize)
    : defaultPageSize;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** Create metadata after the exact count for a filtered query is known. */
export function paginationMeta(totalValue: number | null | undefined, input: PaginationInput): PaginationMeta {
  const total = Number.isFinite(totalValue) ? Math.max(0, Number(totalValue)) : 0;
  const totalPages = Math.max(1, Math.ceil(total / input.pageSize));
  return {
    page: input.page,
    pageSize: input.pageSize,
    total,
    totalPages,
    hasPrevious: input.page > 1,
    hasMore: input.offset + input.pageSize < total,
  };
}
