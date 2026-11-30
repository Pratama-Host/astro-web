import { describe, expect, it } from 'vitest';
import { buildHomepageStats } from '../src/lib/homepage-stats';

describe('homepage statistics', () => {
  it('derives every metric from the public data collections', () => {
    expect(buildHomepageStats({
      namaSiswa: [{}, {}, {}],
      guru: [{}, {}],
      galeri: [{}, {}, {}, {}],
      skills: [{}],
      stats: [{ angka: 999, label: 'Unverified' }],
    })).toEqual([
      { angka: 3, suffix: '', label: 'Anggota' },
      { angka: 2, suffix: '', label: 'Pengajar' },
      { angka: 4, suffix: '', label: 'Foto Galeri' },
      { angka: 1, suffix: '', label: 'Keahlian' },
    ]);
  });

  it('uses zero for unavailable collections', () => {
    expect(buildHomepageStats({})).toEqual([
      { angka: 0, suffix: '', label: 'Anggota' },
      { angka: 0, suffix: '', label: 'Pengajar' },
      { angka: 0, suffix: '', label: 'Foto Galeri' },
      { angka: 0, suffix: '', label: 'Keahlian' },
    ]);
  });
});
