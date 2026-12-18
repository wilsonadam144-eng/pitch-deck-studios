const cheerio = require('cheerio');
const puppeteer = require('puppeteer-core');
const fs = require('node:fs');

const BROWSER_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

const AGGREGATOR_DOMAINS = new Set([
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'youtube.com',
  'twitter.com',
  'x.com',
  'tiktok.com',
  'wikipedia.org',
  'yelp.com',
  'yelp.com.au',
  'yellowpages.com',
  'yellowpages.com.au',
  'whitepages.com.au',
  'truelocal.com.au',
  'hipages.com.au',
  'localsearch.com.au',
  'hotfrog.com.au',
  'wordofmousemarketing.com.au',
  'realestate.com.au',
  'domain.com.au',
  'ratemyagent.com.au',
  'homely.com.au',
  'allhomes.com.au',
  'hotdoc.com.au',
  'healthengine.com.au',
  'healthdirect.gov.au',
  'tripadvisor.com',
  'tripadvisor.com.au',
  'reddit.com',
  'pinterest.com',
  'bing.com',
  'google.com',
  'google.com.au',
]);

function findBrowserExecutable() {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function normalizeUrl(raw) {
  let u = (raw || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    return new URL(u).toString();
  } catch {
    return '';
  }
}

function getRootDomain(urlOrHost) {
  try {
    const host = urlOrHost.includes('://') ? new URL(urlOrHost).hostname : urlOrHost;
    return host.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

function isAggregator(domain) {
  if (!domain) return true;
  if (AGGREGATOR_DOMAINS.has(domain)) return true;
  for (const agg of AGGREGATOR_DOMAINS) {
    if (domain.endsWith('.' + agg)) return true;
  }
  return false;
}

function inferCountryCode(url, location) {
  const host = getRootDomain(url);
  const loc = (location || '').toLowerCase();
  if (host.endsWith('.com.au') || host.endsWith('.au') || /\b(nsw|vic|qld|wa|sa|tas|nt|act|sydney|melbourne|brisbane|perth|adelaide|australia)\b/.test(loc)) {
    return { gl: 'au', locationName: 'Australia', locationCode: 2036 };
  }
  if (host.endsWith('.co.uk') || host.endsWith('.uk') || /\b(london|manchester|uk|united kingdom)\b/.test(loc)) {
    return { gl: 'uk', locationName: 'United Kingdom', locationCode: 2826 };
  }
  if (host.endsWith('.co.nz') || host.endsWith('.nz') || /\b(auckland|wellington|new zealand)\b/.test(loc)) {
    return { gl: 'nz', locationName: 'New Zealand', locationCode: 2554 };
  }
  if (host.endsWith('.in') || /\b(india|mumbai|delhi|bangalore|bengaluru|pune|hyderabad)\b/.test(loc)) {
    return { gl: 'in', locationName: 'India', locationCode: 2356 };
  }
  if (host.endsWith('.ca') || /\b(toronto|vancouver|canada)\b/.test(loc)) {
    return { gl: 'ca', locationName: 'Canada', locationCode: 2124 };
  }
  return { gl: 'us', locationName: 'United States', locationCode: 2840 };
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        ...(opts.headers || {}),
      },
    });
  } finally {
    clearTimeout(id);
  }
}

async function imageUrlToDataUrl(imgUrl) {
  if (!imgUrl) return '';
  try {
    const res = await fetchWithTimeout(imgUrl, {}, 8000);
    if (!res.ok) return '';
    const ct = res.headers.get('content-type') || 'image/png';
    if (!ct.startsWith('image/') || ct.includes('svg')) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 2_500_000 || buf.length < 200) return '';
    return `data:${ct.split(';')[0]};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

async function checkEndpointExists(baseOrigin, pathname) {
  try {
    const res = await fetchWithTimeout(`${baseOrigin}${pathname}`, { method: 'GET' }, 5000);
    return res.ok;
  } catch {
    return false;
  }
}

async function scanBrokenLinks(baseUrl, linksFromDom, maxLinks = 35) {
  const seen = new Set();
  const candidates = [];

  for (const item of linksFromDom) {
    if (!item.url || seen.has(item.url)) continue;
    seen.add(item.url);
    candidates.push(item);
    if (candidates.length >= maxLinks) break;
  }

  const results = [];
  const batchSize = 8;
  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    const settled = await Promise.all(
      batch.map(async (item) => {
        try {
          let res = await fetchWithTimeout(item.url, { method: 'HEAD', redirect: 'follow' }, 5000);
          if (res.status === 405 || res.status === 403) {
            res = await fetchWithTimeout(item.url, { method: 'GET', redirect: 'follow' }, 5000);
          }
          return {
            url: item.url,
            sourceText: item.sourceText,
            status: res.status,
            statusText: res.statusText || '',
            ok: res.status >= 200 && res.status < 400,
          };
        } catch (err) {
          return {
            url: item.url,
            sourceText: item.sourceText,
            status: 0,
            statusText: err.name === 'AbortError' ? 'Timeout' : 'Request Failed',
            ok: false,
          };
        }
      })
    );
    results.push(...settled);
  }

  const okCount = results.filter((r) => r.ok).length;
  const failed = results
    .filter((r) => !r.ok)
    .map((r) => ({
      status: r.status ? `${r.status} ${r.statusText}`.trim() : r.statusText,
      url: r.url,
      sourceText: r.sourceText,
    }));

  return { totalChecked: results.length, okCount, failedCount: failed.length, items: failed };
}

function mapSchemaTypeToIndustry(types) {
  const joined = (types || []).join(' ').toLowerCase();
  if (/dentist|dental/.test(joined)) return 'Dental Clinic';
  if (/realestate/.test(joined)) return 'Real Estate Agency';
  if (/legal|attorney|lawyer/.test(joined)) return 'Legal Services';
  if (/medical|clinic|physician|hospital/.test(joined)) return 'Medical & Healthcare';
  if (/plumber|hvac|electrician|roofing|homeandconstruction/.test(joined)) return 'Home & Trade Services';
  if (/restaurant|bakery|cafe|food/.test(joined)) return 'Hospitality & Dining';
  if (/beautysalon|hairsalon|dayspa/.test(joined)) return 'Beauty & Wellness';
  if (/accounting|financial/.test(joined)) return 'Accounting & Finance';
  if (/autorepair|autodealer/.test(joined)) return 'Automotive';
  if (/store|ecommerce/.test(joined)) return 'E-commerce & Retail';
  return '';
}

function extractAddressFromText(text) {
  const auMatch = text.match(
    /\b\d{1,4}[A-Za-z]?\s+[A-Z][a-zA-Z0-9\s]{2,30}(?:St|Street|Rd|Road|Ave|Avenue|Blvd|Boulevard|Dr|Drive|Ln|Lane|Pde|Parade|Hwy|Highway|Pl|Place|Ct|Court|Way|Tce|Terrace),?\s+[A-Z][a-zA-Z\s]{2,25}\s+(?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT)\s+\d{4}\b/
  );
  if (auMatch) return auMatch[0].replace(/\s+/g, ' ').trim();
  const usMatch = text.match(
    /\b\d{1,5}\s+[A-Z][a-zA-Z0-9\s]{2,30}(?:St|Street|Rd|Road|Ave|Avenue|Blvd|Dr|Drive),?\s+[A-Z][a-zA-Z\s]{2,25},\s+[A-Z]{2}\s+\d{5}\b/
  );
  if (usMatch) return usMatch[0].replace(/\s+/g, ' ').trim();
  return '';
}

function extractFromHtml(html, baseUrl) {
  const $ = cheerio.load(html || '<html></html>');
  const pageTitle = $('title').first().text().trim();
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')?.trim() || '';
  const metaDesc = $('meta[name="description"]').attr('content')?.trim() || $('meta[property="og:description"]').attr('content')?.trim() || '';
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() || '';
  const viewport = $('meta[name="viewport"]').attr('content')?.trim() || '';

  const headings = [];
  $('h1, h2, h3').each((_, el) => {
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (t && t.length < 140) headings.push(t);
  });

  const navItems = [];
  $('header nav a, nav a').each((_, el) => {
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (t && t.length >= 3 && t.length <= 32 && !/home|contact|about|login|blog|privacy|terms/i.test(t)) {
      if (!navItems.includes(t)) navItems.push(t);
    }
  });

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText ? bodyText.split(' ').length : 0;

  let imgTotal = 0;
  let imgMissingAlt = 0;
  $('img').each((_, el) => {
    imgTotal++;
    if (!($(el).attr('alt') || '').trim()) imgMissingAlt++;
  });

  const schemaTypes = [];
  let schemaName = '';
  let schemaAddress = '';
  let schemaLocality = '';
  let schemaPhone = '';
  let schemaEmail = '';
  let schemaRating = '';
  let schemaReviewCount = '';

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).html() || '{}');
      const walk = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) return obj.forEach(walk);
        if (obj['@type']) {
          if (Array.isArray(obj['@type'])) schemaTypes.push(...obj['@type']);
          else schemaTypes.push(String(obj['@type']));
        }
        if (obj.name && !schemaName && /organization|localbusiness|dentist|realestate|legal|store|medical|corporation/i.test(String(obj['@type'] || ''))) {
          schemaName = String(obj.name).trim();
        }
        if (obj.telephone && !schemaPhone) schemaPhone = String(obj.telephone).trim();
        if (obj.email && !schemaEmail) schemaEmail = String(obj.email).trim();
        if (obj.address && typeof obj.address === 'object' && !schemaAddress) {
          const a = obj.address;
          const parts = [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode].filter(Boolean);
          if (parts.length) schemaAddress = parts.join(', ');
          if (a.addressLocality) schemaLocality = [a.addressLocality, a.addressRegion].filter(Boolean).join(', ');
        }
        if (obj.aggregateRating && typeof obj.aggregateRating === 'object') {
          if (obj.aggregateRating.ratingValue) schemaRating = String(obj.aggregateRating.ratingValue);
          if (obj.aggregateRating.reviewCount || obj.aggregateRating.ratingCount) {
            schemaReviewCount = String(obj.aggregateRating.reviewCount || obj.aggregateRating.ratingCount);
          }
        }
        if (obj['@graph']) walk(obj['@graph']);
      };
      walk(parsed);
    } catch {
      // ignore bad JSON-LD
    }
  });

  // Tel & mailto first, then regex
  const telHref = $('a[href^="tel:"]').first().attr('href')?.replace(/^tel:/i, '').trim() || '';
  const mailHref = $('a[href^="mailto:"]').first().attr('href')?.replace(/^mailto:/i, '').split('?')[0].trim() || '';
  const phoneRegex = bodyText.match(/(?:\+?61|0)[2-478](?:[ -]?\d){8}|1[38]00(?:[ -]?\d){6}|\(\d{2,3}\)\s?\d{4}\s?\d{4}|\+\d{1,3}[ -]?\(?\d{2,4}\)?[ -]?\d{3,4}[ -]?\d{3,4}/);
  const emailCandidates = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).filter(
    (e) => !/(example\.com|sentry\.io|wixpress|@2x|\.png|\.jpg|\.webp)/i.test(e)
  );

  // Social links
  const socials = { facebook: '', instagram: '', linkedin: '', youtube: '' };
  $('a[href]').each((_, el) => {
    const h = ($(el).attr('href') || '').trim();
    if (!socials.facebook && /facebook\.com\/(?!sharer)/i.test(h)) socials.facebook = h;
    if (!socials.instagram && /instagram\.com\//i.test(h)) socials.instagram = h;
    if (!socials.linkedin && /linkedin\.com\//i.test(h)) socials.linkedin = h;
    if (!socials.youtube && /youtube\.com\//i.test(h)) socials.youtube = h;
  });

  // Links for broken link check
  const linksForScan = [];
  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    const text = ($(el).text() || '').trim().replace(/\s+/g, ' ').slice(0, 45) || 'Link';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
    try {
      linksForScan.push({ url: new URL(href, baseUrl).toString(), sourceText: text });
    } catch {}
  });
  $('img[src]').each((_, el) => {
    const src = ($(el).attr('src') || '').trim();
    if (!src || src.startsWith('data:')) return;
    try {
      linksForScan.push({ url: new URL(src, baseUrl).toString(), sourceText: 'img/src' });
    } catch {}
  });

  const rawLogo =
    $('img[class*="logo" i], img[id*="logo" i], img[alt*="logo" i], header a img, header img').first().attr('src') ||
    $('link[rel="apple-touch-icon"]').attr('href') ||
    $('link[rel="icon"]').attr('href') ||
    '';
  const rawHero = $('meta[property="og:image"]').attr('content') || '';

  return {
    pageTitle,
    ogSiteName,
    metaDesc,
    canonical,
    viewport,
    headings,
    services: navItems.slice(0, 6),
    wordCount,
    missingAltRatio: imgTotal ? imgMissingAlt / imgTotal : 0,
    imgMissingAlt,
    schemaTypes: [...new Set(schemaTypes)],
    schemaName,
    schemaAddress: schemaAddress || extractAddressFromText(bodyText),
    schemaLocality,
    phone: telHref || schemaPhone || (phoneRegex ? phoneRegex[0] : ''),
    email: mailHref || schemaEmail || emailCandidates[0] || '',
    schemaRating,
    schemaReviewCount,
    socials,
    linksForScan,
    rawLogo,
    rawHero,
  };
}

async function fetchMicrolinkScreenshots(url) {
  try {
    const enc = encodeURIComponent(url);
    const [dRes, mRes] = await Promise.all([
      fetchWithTimeout(`https://api.microlink.io/?url=${enc}&screenshot=true&viewport.width=1440&viewport.height=900`, {}, 18000),
      fetchWithTimeout(`https://api.microlink.io/?url=${enc}&screenshot=true&viewport.width=390&viewport.height=844&viewport.isMobile=true`, {}, 18000),
    ]);
    const dJson = dRes.ok ? await dRes.json() : null;
    const mJson = mRes.ok ? await mRes.json() : null;
    const [desktopScreenshot, mobileScreenshot, domLogoDataUrl] = await Promise.all([
      imageUrlToDataUrl(dJson?.data?.screenshot?.url || ''),
      imageUrlToDataUrl(mJson?.data?.screenshot?.url || ''),
      imageUrlToDataUrl(dJson?.data?.logo?.url || ''),
    ]);
    return { desktopScreenshot, mobileScreenshot, domLogoDataUrl, renderedHtml: '' };
  } catch (err) {
    return { desktopScreenshot: '', mobileScreenshot: '', renderedHtml: '', error: err.message };
  }
}

async function captureAndRenderPage(url) {
  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    return fetchMicrolinkScreenshots(url);
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    );

    const readTiming = () =>
      page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const paints = performance.getEntriesByType('paint');
        const fcp = paints.find((p) => p.name === 'first-contentful-paint')?.startTime || 0;
        const load = nav?.loadEventEnd || nav?.domComplete || 0;
        return { fcpMs: Math.round(fcp), loadMs: Math.round(load) };
      });

    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 25000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200));
    const renderedHtml = await page.content().catch(() => '');
    const desktopBuf = Buffer.from(await page.screenshot({ type: 'jpeg', quality: 82 }));
    const desktopTiming = await readTiming().catch(() => ({ fcpMs: 0, loadMs: 0 }));

    // Capture logo (supports img OR inline svg logo inside header/navbar)
    let domLogoDataUrl = '';
    try {
      const logoHandle = await page.$(
        'header img[src], header svg, a[class*="logo" i] img, a[class*="logo" i] svg, img[class*="logo" i], img[alt*="logo" i], .navbar-brand img, .site-logo img'
      );
      if (logoHandle) {
        const box = await logoHandle.boundingBox();
        if (box && box.width >= 20 && box.height >= 14 && box.width <= 550 && box.height <= 260) {
          const lBuf = Buffer.from(await logoHandle.screenshot({ type: 'png' }));
          domLogoDataUrl = `data:image/png;base64,${lBuf.toString('base64')}`;
        }
      }
    } catch {}

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await page.reload({ waitUntil: 'networkidle2', timeout: 20000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 1000));
    const mobileBuf = Buffer.from(await page.screenshot({ type: 'jpeg', quality: 82 }));
    const mobileTiming = await readTiming().catch(() => ({ fcpMs: 0, loadMs: 0 }));

    return {
      renderedHtml,
      desktopScreenshot: `data:image/jpeg;base64,${desktopBuf.toString('base64')}`,
      mobileScreenshot: `data:image/jpeg;base64,${mobileBuf.toString('base64')}`,
      domLogoDataUrl,
      desktopTiming,
      mobileTiming,
    };
  } catch (err) {
    return { desktopScreenshot: '', mobileScreenshot: '', renderedHtml: '', error: err.message };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function fetchPageSpeed(url, strategy, psiApiKey) {
  const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  endpoint.searchParams.set('url', url);
  endpoint.searchParams.set('strategy', strategy);
  endpoint.searchParams.append('category', 'performance');
  endpoint.searchParams.append('category', 'accessibility');
  endpoint.searchParams.append('category', 'best-practices');
  endpoint.searchParams.append('category', 'seo');
  if (psiApiKey) endpoint.searchParams.set('key', psiApiKey);

  try {
    const res = await fetchWithTimeout(endpoint.toString(), {}, 35000);
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const data = await res.json();
    const cats = data.lighthouseResult?.categories || {};
    const audits = data.lighthouseResult?.audits || {};
    return {
      ok: true,
      performance: Math.round((cats.performance?.score ?? 0) * 100),
      accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round((cats['best-practices']?.score ?? 0) * 100),
      seo: Math.round((cats.seo?.score ?? 0) * 100),
      fcp: audits['first-contentful-paint']?.displayValue || '—',
      lcp: audits['largest-contentful-paint']?.displayValue || '—',
      tbt: audits['total-blocking-time']?.displayValue || '—',
      cls: audits['cumulative-layout-shift']?.displayValue || '—',
      speedIndex: audits['speed-index']?.displayValue || '—',
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function fetchSerperCompetitorsAndGbp({ clientName, clientDomain, industry, location, gl, serperApiKey }) {
  if (!serperApiKey) return null;
  const result = { competitors: [], gbp: null, socialCompetitors: [] };
  const headers = { 'X-API-KEY': serperApiKey, 'Content-Type': 'application/json' };

  try {
    const searchQuery = `${industry} ${location}`.trim();
    const [searchRes, placesRes] = await Promise.all([
      fetchWithTimeout('https://google.serper.dev/search', {
        method: 'POST',
        headers,
        body: JSON.stringify({ q: searchQuery, gl, num: 12 }),
      }),
      fetchWithTimeout('https://google.serper.dev/places', {
        method: 'POST',
        headers,
        body: JSON.stringify({ q: `${clientName} ${location}`.trim(), gl }),
      }),
    ]);

    if (searchRes.ok) {
      const sData = await searchRes.json();
      const seen = new Set();
      for (const item of sData.organic || []) {
        const d = getRootDomain(item.link);
        if (!d || d === clientDomain || isAggregator(d) || seen.has(d)) continue;
        seen.add(d);
        const brandName = (item.title || d).split(/\s[-|–—:]\s/)[0].trim().slice(0, 38);
        result.competitors.push({
          domain: d,
          name: brandName,
          keywords: '—',
          traffic: '—',
          dr: '—',
          note: `Ranks #${item.position || '?'} for "${searchQuery}"`,
        });
        if (result.competitors.length >= 3) break;
      }
    }

    if (placesRes.ok) {
      const pData = await placesRes.json();
      const match = (pData.places || [])[0];
      if (match) {
        result.gbp = {
          gmbName: match.title || clientName,
          gmbRating: match.rating ? String(match.rating) : '—',
          gmbReviewCount: match.ratingCount ? String(match.ratingCount) : '—',
          gmbCategory: match.category || industry,
          gmbAddress: match.address || location,
          phone: match.phoneNumber || '',
        };
      }
      // Also pick 2 other local places for social competitor reference
      const otherPlaces = (pData.places || []).filter((p) => !p.website || getRootDomain(p.website) !== clientDomain).slice(0, 2);
      result.socialCompetitors = otherPlaces.map((p) => ({
        name: p.title,
        handle: '@' + p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18),
      }));
    }
  } catch {
    return null;
  }
  return result;
}

async function fetchGooglePlacesGbp({ clientName, location, googlePlacesApiKey }) {
  if (!googlePlacesApiKey) return null;
  try {
    const q = encodeURIComponent(`${clientName} ${location}`.trim());
    const res = await fetchWithTimeout(
      `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${q}&key=${encodeURIComponent(googlePlacesApiKey)}`,
      {},
      10000
    );
    if (!res.ok) return null;
    const data = await res.json();
    const p = (data.results || [])[0];
    if (!p) return null;
    return {
      gmbName: p.name || clientName,
      gmbRating: p.rating ? String(p.rating) : '—',
      gmbReviewCount: p.user_ratings_total ? String(p.user_ratings_total) : '—',
      gmbCategory: (p.types?.[0] || '').replace(/_/g, ' '),
      gmbAddress: p.formatted_address || location,
    };
  } catch {
    return null;
  }
}

async function fetchDataForSeoMetrics({ clientDomain, competitorDomains, locationCode, dataForSeoLogin, dataForSeoPassword }) {
  if (!dataForSeoLogin || !dataForSeoPassword) return null;
  const auth = 'Basic ' + Buffer.from(`${dataForSeoLogin}:${dataForSeoPassword}`).toString('base64');
  const headers = { Authorization: auth, 'Content-Type': 'application/json' };

  try {
    const [rankRes, compRes, blRes] = await Promise.all([
      fetchWithTimeout('https://api.dataforseo.com/v3/dataforseo_labs/google/domain_rank_overview/live', {
        method: 'POST',
        headers,
        body: JSON.stringify([{ target: clientDomain, location_code: locationCode, language_code: 'en' }]),
      }),
      fetchWithTimeout('https://api.dataforseo.com/v3/dataforseo_labs/google/competitors_domain/live', {
        method: 'POST',
        headers,
        body: JSON.stringify([{ target: clientDomain, location_code: locationCode, language_code: 'en', limit: 6 }]),
      }),
      fetchWithTimeout('https://api.dataforseo.com/v3/backlinks/summary/live', {
        method: 'POST',
        headers,
        body: JSON.stringify([{ target: clientDomain }]),
      }),
    ]);

    const out = { domainMetrics: {}, competitors: [] };

    if (rankRes.ok) {
      const rj = await rankRes.json();
      const item = rj.tasks?.[0]?.result?.[0]?.items?.[0]?.metrics?.organic;
      if (item) {
        out.domainMetrics.organicKeywords = String(item.count ?? '0');
        out.domainMetrics.organicTraffic = String(Math.round(item.etv ?? 0));
      }
    }

    if (blRes.ok) {
      const bj = await blRes.json();
      const bl = bj.tasks?.[0]?.result?.[0];
      if (bl) {
        out.domainMetrics.domainRating = String(Math.round((bl.rank ?? 0) / 10));
        out.domainMetrics.backlinksCount = String(bl.backlinks ?? '0');
        out.domainMetrics.referringDomains = String(bl.referring_domains ?? '0');
      }
    }

    if (compRes.ok) {
      const cj = await compRes.json();
      const items = cj.tasks?.[0]?.result?.[0]?.items || [];
      for (const it of items) {
        const d = getRootDomain(it.domain);
        if (!d || d === clientDomain || isAggregator(d)) continue;
        out.competitors.push({
          domain: d,
          name: d,
          keywords: String(it.metrics?.organic?.count ?? '—'),
          traffic: String(Math.round(it.metrics?.organic?.etv ?? 0)),
          dr: String(Math.round((it.avg_position ? Math.max(5, 60 - it.avg_position) : 20))),
        });
        if (out.competitors.length >= 3) break;
      }
    }

    // If DataForSEO returned no organic overlap competitors, enrich SERP competitors if any
    if (out.competitors.length === 0 && competitorDomains?.length) {
      for (const comp of competitorDomains.slice(0, 3)) {
        const cr = await fetchWithTimeout('https://api.dataforseo.com/v3/dataforseo_labs/google/domain_rank_overview/live', {
          method: 'POST',
          headers,
          body: JSON.stringify([{ target: comp.domain, location_code: locationCode, language_code: 'en' }]),
        }).catch(() => null);
        if (cr && cr.ok) {
          const cj = await cr.json();
          const m = cj.tasks?.[0]?.result?.[0]?.items?.[0]?.metrics?.organic;
          if (m) {
            comp.keywords = String(m.count ?? '—');
            comp.traffic = String(Math.round(m.etv ?? 0));
          }
        }
      }
    }

    return out;
  } catch {
    return null;
  }
}

async function discoverLocalCompetitorsFallback({ clientDomain, clientName, industry, location, gl }) {
  const comps = [];
  const seenDomains = new Set([clientDomain]);
  const seenNames = new Set([(clientName || '').toLowerCase()]);

  // 1. OpenStreetMap Nominatim local business lookup (exact city/suburb accurate, zero IP bias)
  if (location) {
    try {
      const nq = encodeURIComponent(`${industry} ${location}`.trim());
      const res = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/search?q=${nq}&format=json&extratags=1&limit=10`,
        { headers: { 'User-Agent': 'WoMMPitchDeckStudio/1.0' } },
        8000
      );
      if (res.ok) {
        const places = await res.json();
        for (const p of places) {
          const pName = (p.name || '').trim();
          const web = p.extratags?.website || p.extratags?.['contact:website'] || '';
          const d = web ? getRootDomain(web) : '';
          if (d && (seenDomains.has(d) || isAggregator(d))) continue;
          if (!pName || seenNames.has(pName.toLowerCase())) continue;
          if (clientName && pName.toLowerCase().includes(clientName.toLowerCase().split(' ')[0])) continue;
          seenNames.add(pName.toLowerCase());
          if (d) seenDomains.add(d);
          comps.push({
            domain: d || `${pName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
            name: pName,
            keywords: 'Local Competitor',
            traffic: 'Local Map Listing',
            dr: '—',
          });
          if (comps.length >= 3) return comps;
        }
      }
    } catch {
      // fall through
    }
  }

  // 2. Bing RSS secondary fallback — strictly TLD-filtered when client has a country TLD
  try {
    const countrySuffix = clientDomain.endsWith('.au') ? '.au' : clientDomain.endsWith('.uk') ? '.uk' : clientDomain.endsWith('.nz') ? '.nz' : clientDomain.endsWith('.ca') ? '.ca' : clientDomain.endsWith('.in') ? '.in' : '';
    const q = encodeURIComponent(`${industry} ${location}`.trim());
    const res = await fetchWithTimeout(`https://www.bing.com/search?q=${q}&format=rss`, {}, 9000);
    if (res.ok) {
      const xml = await res.text();
      const $ = cheerio.load(xml, { xmlMode: true });
      $('item').each((_, el) => {
        if (comps.length >= 3) return;
        const link = $(el).find('link').text().trim();
        const title = $(el).find('title').text().trim();
        const d = getRootDomain(link);
        if (!d || seenDomains.has(d) || isAggregator(d)) return;
        if (countrySuffix && !d.endsWith(countrySuffix)) return;
        seenDomains.add(d);
        comps.push({
          domain: d,
          name: title.split(/\s[-|–—:]\s/)[0].trim().slice(0, 36) || d,
          keywords: 'Est. via SERP',
          traffic: 'Top Page 1',
          dr: '—',
        });
      });
    }
  } catch {
    // ignore
  }
  return comps.slice(0, 3);
}

function computeGeoAudit({ htmlInfo, hasRobots, hasSitemap, hasLlmsTxt, mobilePerf }) {
  const { schemaTypes, headings, wordCount, metaDesc, canonical, viewport, missingAltRatio } = htmlInfo;
  const hasFaqSchema = schemaTypes.some((t) => /faq/i.test(t));
  const hasOrgOrLocal = schemaTypes.some((t) => /organization|localbusiness|corporation|realestate|dentist|medical|legal/i.test(t));
  const qCount = headings.filter((h) => /\?|how |what |why |when |where |best /i.test(h)).length;

  const citation = Math.min(95, 22 + (wordCount > 600 ? 20 : wordCount > 250 ? 10 : 0) + (hasOrgOrLocal ? 25 : 0) + (schemaTypes.length > 1 ? 15 : 0));
  const answer = Math.min(95, 20 + Math.min(35, qCount * 12) + (hasFaqSchema ? 25 : 0) + (metaDesc ? 10 : 0));
  const kg = Math.min(95, 20 + (hasOrgOrLocal ? 35 : 0) + (schemaTypes.length > 0 ? 20 : 0) + (canonical ? 10 : 0));
  const authority = Math.min(95, 25 + (wordCount > 900 ? 30 : wordCount > 450 ? 20 : 10) + (headings.length >= 4 ? 15 : 5) + (missingAltRatio < 0.3 ? 10 : 0));
  const tech = Math.min(95, 20 + (hasRobots ? 15 : 0) + (hasSitemap ? 15 : 0) + (hasLlmsTxt ? 25 : 0) + (viewport ? 10 : 0) + (mobilePerf >= 75 ? 10 : 0));
  const comp = Math.min(95, 25 + (schemaTypes.length > 0 ? 15 : 0) + (hasLlmsTxt ? 20 : 0) + (qCount > 0 ? 15 : 0) + (wordCount > 500 ? 10 : 0));

  const geoScore = Math.round((citation + answer + kg + authority + tech + comp) / 6);
  return {
    geoScore,
    geoBreakdown: [
      { label: 'Citation Readiness', score: citation, note: hasOrgOrLocal ? `Detected ${schemaTypes.slice(0, 3).join(', ')} schema; add verifiable citations.` : 'Missing structured entity & citation markup for AI engines.' },
      { label: 'Answer Alignment', score: answer, note: qCount || hasFaqSchema ? `Found ${qCount} question headings${hasFaqSchema ? ' + FAQ schema' : ''}.` : 'Mostly promotional copy with few direct Q&A blocks.' },
      { label: 'Knowledge Graph Optimization', score: kg, note: schemaTypes.length ? `Schemas: ${schemaTypes.join(', ')}.` : 'No JSON-LD Schema.org entities detected.' },
      { label: 'Content Authority', score: authority, note: `Analyzed ~${wordCount} words across ${headings.length} headings.` },
      { label: 'Technical Optimization', score: tech, note: `${hasLlmsTxt ? 'llms.txt active' : 'Missing /llms.txt'}, ${hasSitemap ? 'sitemap.xml ok' : 'no sitemap.xml'}, ${hasRobots ? 'robots.txt ok' : 'no robots.txt'}.` },
      { label: 'Competitive Positioning', score: comp, note: 'Add clear differentiators, credentials, and FAQs for AI Overviews.' },
    ],
  };
}

async function generateTailoredCopy({ clientName, industry, location, tagline, services, website, geminiApiKey }) {
  const cleanLoc = location || 'Local Area';
  const shortLoc = cleanLoc.split(',')[0].trim();
  const cleanInd = industry || 'Business Services';
  const svcHint = services?.length ? services.slice(0, 2).join(' & ') : cleanInd;

  const fallback = {
    searchQuery: `${cleanInd.toLowerCase()} ${shortLoc.toLowerCase()}`.trim(),
    searchHeadline: `Trusted ${cleanInd} | ${shortLoc} Experts | ${clientName}`.slice(0, 72),
    searchDescription: `${tagline || `${clientName} provides expert ${svcHint.toLowerCase()} in ${cleanLoc}.`} Book a consultation today.`.slice(0, 155),
    displayAudienceText: `Our focus will be on targeting competitors' website visitors and custom in-market audiences actively searching for ${cleanInd.toLowerCase()} in ${cleanLoc}.`,
    displayBannerHeadline: `${cleanInd} · ${shortLoc}`,
    fbPrimaryText: `Looking for trusted ${cleanInd.toLowerCase()} in ${cleanLoc}? ${clientName} delivers personalised service and proven results.`,
    fbHeadline: `${clientName} — ${shortLoc} ${cleanInd}`,
    fbDescription: `Specialising in ${svcHint}. Enquire online today.`,
    fbCta: 'Contact Us',
    linkedinImageText: `${clientName} — Delivering trusted ${svcHint.toLowerCase()} across ${cleanLoc} with measurable results.`,
    linkedinVideoText: `See how ${clientName} helps clients in ${cleanLoc} achieve standout outcomes in ${cleanInd.toLowerCase()}.`,
    linkedinHeadline: `${cleanInd} Specialists`,
  };

  if (!geminiApiKey) return fallback;

  try {
    const prompt = `Create concise, high-converting digital ad copy in JSON for a client pitch deck.
Client: ${clientName}
Industry: ${cleanInd}
Location: ${cleanLoc}
Services detected: ${svcHint}
Website: ${website}
Value Prop: ${tagline}

Return ONLY valid JSON with keys:
searchQuery, searchHeadline (max 65 chars), searchDescription (max 150 chars),
displayAudienceText (1 sentence targeting competitors' visitors and custom audiences for ${cleanInd}),
displayBannerHeadline (max 34 chars),
fbPrimaryText (max 125 chars), fbHeadline (max 45 chars), fbDescription (max 70 chars), fbCta ("Contact Us" or "Learn More" or "Book Now"),
linkedinImageText (max 120 chars), linkedinVideoText (max 135 chars), linkedinHeadline (max 35 chars).`;

    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
      15000
    );
    if (!res.ok) return fallback;
    const json = await res.json();
    const raw = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

async function analyzeWebsite(input) {
  const url = normalizeUrl(input.website);
  if (!url) throw new Error('Please enter a valid website URL (e.g. https://example.com)');

  const origin = new URL(url).origin;
  const clientDomain = getRootDomain(url);
  const warnings = [];

  // 1. Fetch raw HTML + render page in Chrome for JS-rendered sites + screenshots
  const [rawRes, browserRes] = await Promise.all([
    fetchWithTimeout(url, {}, 12000).catch((err) => ({ ok: false, error: err.message })),
    captureAndRenderPage(url),
  ]);

  let rawHtml = '';
  if (rawRes && rawRes.ok) {
    rawHtml = await rawRes.text().catch(() => '');
  } else if (rawRes && rawRes.status) {
    warnings.push(`Homepage returned HTTP ${rawRes.status}`);
  } else if (!browserRes.renderedHtml) {
    warnings.push(`Could not load website HTML (${rawRes?.error || browserRes.error || 'network error'})`);
  }

  const bestHtml = browserRes.renderedHtml && browserRes.renderedHtml.length > rawHtml.length ? browserRes.renderedHtml : rawHtml;
  const htmlInfo = extractFromHtml(bestHtml, url);

  const inferredName =
    input.clientName?.trim() ||
    htmlInfo.schemaName ||
    htmlInfo.ogSiteName ||
    htmlInfo.pageTitle.split(/\s[-|–—]\s/)[0]?.trim() ||
    clientDomain;

  const inferredIndustry =
    input.industry?.trim() ||
    mapSchemaTypeToIndustry(htmlInfo.schemaTypes) ||
    'Local Business';

  const inferredLocation =
    input.location?.trim() ||
    htmlInfo.schemaLocality ||
    '';

  const { gl, locationCode } = inferCountryCode(url, inferredLocation);

  const resolveAbs = (u) => {
    if (!u) return '';
    try {
      return new URL(u, url).toString();
    } catch {
      return '';
    }
  };

  const psiApiKey = (input.psiApiKey || process.env.PSI_API_KEY || '').trim();
  const serperApiKey = (input.serperApiKey || process.env.SERPER_API_KEY || '').trim();
  const googlePlacesApiKey = (input.googlePlacesApiKey || process.env.GOOGLE_PLACES_API_KEY || '').trim();
  const dataForSeoLogin = (input.dataForSeoLogin || process.env.DATAFORSEO_LOGIN || '').trim();
  const dataForSeoPassword = (input.dataForSeoPassword || process.env.DATAFORSEO_PASSWORD || '').trim();
  const geminiApiKey = (input.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();

  // 2. Run parallel enrichment: robots/sitemap/llms, broken links, PageSpeed, Serper, Google Places, logo/hero
  const [
    hasRobots,
    hasSitemap,
    hasLlmsTxt,
    brokenLinks,
    psiMobile,
    psiDesktop,
    serperData,
    placesGbp,
    fetchedLogo,
    heroImageDataUrl,
  ] = await Promise.all([
    checkEndpointExists(origin, '/robots.txt'),
    checkEndpointExists(origin, '/sitemap.xml'),
    checkEndpointExists(origin, '/llms.txt'),
    htmlInfo.linksForScan.length ? scanBrokenLinks(url, htmlInfo.linksForScan, 35) : Promise.resolve({ totalChecked: 0, okCount: 0, failedCount: 0, items: [] }),
    fetchPageSpeed(url, 'mobile', psiApiKey),
    fetchPageSpeed(url, 'desktop', psiApiKey),
    fetchSerperCompetitorsAndGbp({
      clientName: inferredName,
      clientDomain,
      industry: inferredIndustry,
      location: inferredLocation,
      gl,
      serperApiKey,
    }),
    fetchGooglePlacesGbp({
      clientName: inferredName,
      location: inferredLocation,
      googlePlacesApiKey,
    }),
    imageUrlToDataUrl(resolveAbs(htmlInfo.rawLogo)),
    imageUrlToDataUrl(resolveAbs(htmlInfo.rawHero)),
  ]);

  // 3. Competitors: Serper -> OpenStreetMap / Web Discovery -> DataForSEO enrichment
  let competitors = serperData?.competitors || [];
  let competitorSource = serperData?.competitors?.length ? 'Google Search (Serper)' : '';

  if (competitors.length === 0) {
    competitors = await discoverLocalCompetitorsFallback({
      clientDomain,
      clientName: inferredName,
      industry: inferredIndustry,
      location: inferredLocation,
      gl,
    });
    if (competitors.length) competitorSource = 'OpenStreetMap / Web Discovery';
  }

  const dfsData = await fetchDataForSeoMetrics({
    clientDomain,
    competitorDomains: competitors,
    locationCode,
    dataForSeoLogin,
    dataForSeoPassword,
  });

  if (dfsData?.competitors?.length) {
    competitors = dfsData.competitors;
    competitorSource = 'DataForSEO';
  }

  if (competitors.length === 0) {
    warnings.push('No local competitors could be auto-detected; add a Serper.dev or DataForSEO key in API Settings or enter competitors manually.');
  }

  // Speed fallback from real Chrome timings if PSI rate-limited
  const estimatePerf = (timing, penalty = 0) => {
    if (!timing || !timing.fcpMs) return undefined;
    const fcpSec = timing.fcpMs / 1000;
    const loadSec = (timing.loadMs || timing.fcpMs * 1.8) / 1000;
    return {
      score: Math.max(25, Math.min(98, Math.round(100 - fcpSec * 9 - loadSec * 4 - penalty))),
      fcp: `${fcpSec.toFixed(1)} s`,
      lcp: `${Math.max(fcpSec + 0.5, loadSec * 0.85).toFixed(1)} s`,
      speedIndex: `${Math.max(fcpSec + 0.4, loadSec * 0.95).toFixed(1)} s`,
    };
  };
  const mobEst = estimatePerf(browserRes.mobileTiming, 14);
  const deskEst = estimatePerf(browserRes.desktopTiming, 0);

  if (!psiMobile.ok) warnings.push(`PageSpeed Mobile API unavailable (${psiMobile.error}); using live Chrome timings (add a free PSI API key for official Lighthouse scores).`);
  if (!psiDesktop.ok) warnings.push(`PageSpeed Desktop API unavailable (${psiDesktop.error}); using live Chrome timings.`);
  if (browserRes.error) warnings.push(`Browser screenshot skipped (${browserRes.error}).`);

  const geo = computeGeoAudit({
    htmlInfo,
    hasRobots,
    hasSitemap,
    hasLlmsTxt,
    mobilePerf: psiMobile.ok ? psiMobile.performance : mobEst?.score || 60,
  });

  const inferredTagline =
    htmlInfo.metaDesc ||
    htmlInfo.headings[0] ||
    `Trusted ${inferredIndustry.toLowerCase()} specialists in ${inferredLocation || 'your local area'}.`;

  const ads = await generateTailoredCopy({
    clientName: inferredName,
    industry: inferredIndustry,
    location: inferredLocation,
    tagline: inferredTagline,
    services: htmlInfo.services,
    website: url,
    geminiApiKey,
  });

  const topTechIssues = [];
  if (htmlInfo.imgMissingAlt > 0) topTechIssues.push({ issue: 'Images missing alt attributes', count: String(htmlInfo.imgMissingAlt) });
  if (!htmlInfo.metaDesc) topTechIssues.push({ issue: 'Missing meta description on homepage', count: '1' });
  if (!htmlInfo.canonical) topTechIssues.push({ issue: 'Missing rel=canonical tag', count: '1' });
  if (!hasLlmsTxt) topTechIssues.push({ issue: 'Missing /llms.txt for AI crawlers', count: '1' });
  if (htmlInfo.schemaTypes.length === 0) topTechIssues.push({ issue: 'Missing Schema.org JSON-LD markup', count: '1' });
  if (brokenLinks.failedCount > 0) topTechIssues.push({ issue: 'Broken or blocked outbound/internal links', count: String(brokenLinks.failedCount) });
  if (!hasSitemap) topTechIssues.push({ issue: 'XML Sitemap not detected at /sitemap.xml', count: '1' });
  if (topTechIssues.length === 0) topTechIssues.push({ issue: 'Baseline technical checks passed', count: '0' });

  const gbp = serperData?.gbp || placesGbp;

  // Social competitors from Serper Places or Search competitors
  const socialComp1 = serperData?.socialCompetitors?.[0] || (competitors[0] ? { name: competitors[0].name || competitors[0].domain, handle: `@${(competitors[0].domain || '').split('.')[0]}` } : { name: `${inferredIndustry} Competitor 1`, handle: '@competitor1' });
  const socialComp2 = serperData?.socialCompetitors?.[1] || (competitors[1] ? { name: competitors[1].name || competitors[1].domain, handle: `@${(competitors[1].domain || '').split('.')[0]}` } : { name: `${inferredIndustry} Competitor 2`, handle: '@competitor2' });

  return {
    warnings,
    sources: {
      competitors: competitorSource || 'None (enter manually or add Serper/DataForSEO key)',
      gbp: serperData?.gbp ? 'Google Places (Serper)' : placesGbp ? 'Google Places API' : htmlInfo.schemaRating ? 'On-site Schema' : 'On-site Contact Info',
      seoMetrics: dfsData?.domainMetrics?.organicKeywords ? 'DataForSEO API' : 'On-site Crawl + Manual/Ahrefs',
      speed: psiMobile.ok ? 'Google PageSpeed Insights API' : 'Live Chrome Performance Timing',
    },
    extracted: {
      client: {
        name: inferredName,
        website: url,
        industry: inferredIndustry,
        location: inferredLocation || htmlInfo.schemaAddress || 'Local Area',
        phone: input.phone?.trim() || gbp?.phone || htmlInfo.phone || '',
        email: input.email?.trim() || htmlInfo.email || '',
        tagline: inferredTagline.slice(0, 150),
        services: htmlInfo.services,
        socials: htmlInfo.socials,
        logoDataUrl: fetchedLogo || browserRes.domLogoDataUrl || '',
        heroImageDataUrl: heroImageDataUrl || browserRes.desktopScreenshot,
        desktopScreenshot: browserRes.desktopScreenshot,
        mobileScreenshot: browserRes.mobileScreenshot,
      },
      seoAudit: {
        domainRating: dfsData?.domainMetrics?.domainRating || '—',
        urlRating: dfsData?.domainMetrics?.domainRating || '—',
        organicKeywords: dfsData?.domainMetrics?.organicKeywords || '—',
        organicTraffic: dfsData?.domainMetrics?.organicTraffic || '—',
        backlinksCount: dfsData?.domainMetrics?.backlinksCount || '—',
        referringDomains: dfsData?.domainMetrics?.referringDomains || '—',
        healthScore: String(Math.max(45, 100 - brokenLinks.failedCount * 5 - (htmlInfo.schemaTypes.length ? 0 : 8) - (htmlInfo.metaDesc ? 0 : 6))),
        crawledUrls: String(brokenLinks.totalChecked || 1),
        issuesErrors: String(brokenLinks.failedCount),
        issuesWarnings: String(htmlInfo.imgMissingAlt),

        competitors,
        topTechIssues,

        mobileScore: psiMobile.ok ? psiMobile.performance : mobEst?.score ?? 60,
        mobileAccessibility: psiMobile.ok ? psiMobile.accessibility : 90,
        mobileBestPractices: psiMobile.ok ? psiMobile.bestPractices : 90,
        mobileSeo: psiMobile.ok ? psiMobile.seo : htmlInfo.metaDesc ? 90 : 75,
        mobileFcp: psiMobile.ok ? psiMobile.fcp : mobEst?.fcp || '—',
        mobileLcp: psiMobile.ok ? psiMobile.lcp : mobEst?.lcp || '—',
        mobileTbt: psiMobile.ok ? psiMobile.tbt : '—',
        mobileCls: psiMobile.ok ? psiMobile.cls : '—',
        mobileSpeedIndex: psiMobile.ok ? psiMobile.speedIndex : mobEst?.speedIndex || '—',

        desktopScore: psiDesktop.ok ? psiDesktop.performance : deskEst?.score ?? 78,
        desktopAccessibility: psiDesktop.ok ? psiDesktop.accessibility : 92,
        desktopBestPractices: psiDesktop.ok ? psiDesktop.bestPractices : 92,
        desktopSeo: psiDesktop.ok ? psiDesktop.seo : htmlInfo.metaDesc ? 90 : 75,
        desktopFcp: psiDesktop.ok ? psiDesktop.fcp : deskEst?.fcp || '—',
        desktopLcp: psiDesktop.ok ? psiDesktop.lcp : deskEst?.lcp || '—',
        desktopTbt: psiDesktop.ok ? psiDesktop.tbt : '—',
        desktopCls: psiDesktop.ok ? psiDesktop.cls : '—',
        desktopSpeedIndex: psiDesktop.ok ? psiDesktop.speedIndex : deskEst?.speedIndex || '—',

        brokenLinksScanned: brokenLinks.totalChecked,
        brokenLinksOk: brokenLinks.okCount,
        brokenLinksFailed: brokenLinks.failedCount,
        brokenLinksList: brokenLinks.items.slice(0, 12),

        geoScore: geo.geoScore,
        geoBreakdown: geo.geoBreakdown,

        gmbName: gbp?.gmbName || inferredName,
        gmbRating: gbp?.gmbRating || htmlInfo.schemaRating || '—',
        gmbReviewCount: gbp?.gmbReviewCount || htmlInfo.schemaReviewCount || '—',
        gmbCategory: gbp?.gmbCategory || inferredIndustry,
        gmbAddress: gbp?.gmbAddress || htmlInfo.schemaAddress || inferredLocation || '—',
      },
      ads,
      smo: {
        competitor1Name: socialComp1.name,
        competitor1Handle: socialComp1.handle,
        competitor2Name: socialComp2.name,
        competitor2Handle: socialComp2.handle,
      },
    },
  };
}

module.exports = { analyzeWebsite };
