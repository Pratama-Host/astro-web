export type HomepageStat = {
  angka: number;
  suffix: string;
  label: string;
};

function countVisibleItems(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

/**
 * Public homepage metrics are derived from the same collections rendered by
 * the site. Editorial/manual numbers must not override these counts.
 */
export function buildHomepageStats(site: Record<string, unknown>): HomepageStat[] {
  return [
    { angka: countVisibleItems(site.namaSiswa), suffix: "", label: "Anggota" },
    { angka: countVisibleItems(site.guru), suffix: "", label: "Pengajar" },
    { angka: countVisibleItems(site.galeri), suffix: "", label: "Foto Galeri" },
    { angka: countVisibleItems(site.skills), suffix: "", label: "Keahlian" },
  ];
}
