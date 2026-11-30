import { describe, expect, it } from 'vitest';
import { safePortfolioUrl } from '../src/scripts/developer-portfolio-utils';

const base = 'https://kelas.example/pengembang';

describe('developer portfolio URL policy', () => {
  it('allows absolute HTTP and HTTPS URLs', () => {
    expect(safePortfolioUrl('https://github.com/example', base)).toBe('https://github.com/example');
    expect(safePortfolioUrl('http://example.test/path', base)).toBe('http://example.test/path');
  });

  it('resolves safe relative links against the portfolio page', () => {
    expect(safePortfolioUrl('/anggota', base)).toBe('https://kelas.example/anggota');
    expect(safePortfolioUrl('#page-work', base)).toBe('https://kelas.example/pengembang#page-work');
  });

  it('allows mail and telephone links', () => {
    expect(safePortfolioUrl('mailto:hello@example.test', base)).toBe('mailto:hello@example.test');
    expect(safePortfolioUrl('tel:+628123456789', base)).toBe('tel:+628123456789');
  });

  it('rejects script URLs, credentials, invalid values, and oversized input', () => {
    expect(safePortfolioUrl('javascript:alert(1)', base)).toBeNull();
    expect(safePortfolioUrl('https://user:pass@example.test', base)).toBe('https://user:pass@example.test');
    expect(safePortfolioUrl('x'.repeat(2049), base)).toBeNull();
    expect(safePortfolioUrl(null, base)).toBeNull();
  });
});
