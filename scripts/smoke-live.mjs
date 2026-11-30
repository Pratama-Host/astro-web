const origin = (process.env.SITE_ORIGIN || 'https://astro-web.mabarpropesonal234.workers.dev').replace(/\/$/, '');

const routes = ['/', '/pengembang', '/anggota', '/struktur', '/tkj', '/galeri'];
const advisoryHeaders = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
];

let failures = 0;

async function checkRoute(path) {
  const url = new URL(path, origin);
  let response;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(20_000),
        headers: { 'user-agent': 'astro-web-phase4-smoke/1.0' },
      });
      break;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const hsts = response.headers.get('strict-transport-security') || '';
  const body = await response.text();
  const passed = response.status === 200
    && contentType.toLowerCase().includes('text/html')
    && body.length > 100
    && /(?:^|;)\\s*max-age=31536000(?:;|$)/i.test(hsts);

  console.log(`${passed ? 'PASS' : 'FAIL'} ${path} status=${response.status} content-type=${contentType} bytes=${body.length} hsts=${hsts || 'MISSING'}`);

  for (const name of advisoryHeaders) {
    if (!response.headers.has(name)) {
      console.log(`WARN header absent: ${name} (${path})`);
    }
  }

  if (!passed) failures += 1;
}

console.log(`Phase 4 read-only smoke check: ${origin}`);

for (const path of routes) {
  try {
    await checkRoute(path);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures > 0) {
  console.error(`Smoke check failed: ${failures} route(s) did not pass.`);
  process.exitCode = 1;
} else {
  console.log(`Smoke check passed: all ${routes.length} routes returned usable HTML.`);
}
