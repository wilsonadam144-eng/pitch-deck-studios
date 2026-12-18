const PptxGenJS = require('pptxgenjs');
const path = require('node:path');
const fs = require('node:fs');
const { getActiveSlides, getTheme } = require('./deck-schema');

const ASSETS_DIR = path.resolve(__dirname, '../public/assets');

function assetPath(filename) {
  const full = path.join(ASSETS_DIR, filename);
  return fs.existsSync(full) ? full : null;
}

function isDataImage(str) {
  return typeof str === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(str);
}

function addImageSafe(slide, imgSource, opts) {
  if (!imgSource) return false;
  try {
    if (isDataImage(imgSource)) {
      slide.addImage({ data: imgSource, ...opts });
      return true;
    }
    if (fs.existsSync(imgSource)) {
      slide.addImage({ path: imgSource, ...opts });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function cleanDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return (url || 'client-website.com').replace(/^https?:\/\//i, '').split('/')[0] || 'client-website.com';
  }
}

function scoreColor(val) {
  const n = Number(val) || 0;
  if (n >= 85) return '16A34A';
  if (n >= 55) return 'D97706';
  return 'DC2626';
}

function parseMoney(str) {
  const num = parseFloat(String(str || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

function addModernHeader(slide, eyebrow, title, deck, T) {
  slide.background = { color: T.surface };
  // Top thin accent bar
  slide.addShape('rect', { x: 0, y: 0, w: 13.333, h: 0.06, fill: { color: T.secondary }, line: { width: 0 } });
  slide.addShape('rect', { x: 0, y: 0, w: 3.6, h: 0.06, fill: { color: T.accent }, line: { width: 0 } });

  slide.addText(eyebrow.toUpperCase(), {
    x: 0.55,
    y: 0.22,
    w: 7.0,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: T.secondary,
    charSpacing: 1.5,
    fontFace: 'Calibri',
  });
  slide.addText(title, {
    x: 0.55,
    y: 0.44,
    w: 10.2,
    h: 0.52,
    fontSize: 25,
    bold: true,
    color: T.primary,
    fontFace: 'Calibri',
  });

  // Footer
  slide.addShape('rect', { x: 0.55, y: 7.08, w: 12.233, h: 0.015, fill: { color: T.border }, line: { width: 0 } });
  slide.addText(`${deck.client.name || cleanDomain(deck.client.website)}  ·  Prepared by ${deck.agency.agencyName}`, {
    x: 0.55,
    y: 7.14,
    w: 7.5,
    h: 0.25,
    fontSize: 9,
    color: T.muted,
  });
  slide.addText(`© ${deck.agency.copyrightYear || '2026'} ${deck.agency.shortName}`, {
    x: 10.0,
    y: 7.14,
    w: 2.78,
    h: 0.25,
    fontSize: 9,
    color: T.muted,
    align: 'right',
  });
}

function addBrowserCard(slide, { x, y, w, h, url, screenshot, title, T }) {
  slide.addShape('roundRect', { x, y, w, h, rectRadius: 0.08, fill: { color: T.card }, line: { color: T.border, width: 1 } });
  slide.addShape('rect', { x, y, w, h: 0.32, fill: { color: T.primary }, line: { width: 0 } });
  slide.addText(url || 'https://client-website.com', {
    x: x + 0.16,
    y: y + 0.04,
    w: w - 0.32,
    h: 0.24,
    fontSize: 8.5,
    color: 'E2E8F0',
    valign: 'middle',
  });
  if (!addImageSafe(slide, screenshot, { x: x + 0.04, y: y + 0.34, w: w - 0.08, h: h - 0.38 })) {
    slide.addText(title || 'Live Website Preview', {
      x: x + 0.2,
      y: y + h * 0.42,
      w: w - 0.4,
      h: 0.6,
      fontSize: 12,
      bold: true,
      color: T.muted,
      align: 'center',
    });
  }
}

async function buildPitchDeckPptx(deck) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  const T = getTheme(deck.themeId);
  const { client, agency, seoAudit, ads, smo, budget } = deck;
  const clientName = client.name || cleanDomain(client.website);
  const domain = cleanDomain(client.website);

  pptx.author = agency.agencyName;
  pptx.title = `${clientName} — Digital Growth Proposal`;

  const slides = getActiveSlides(deck);

  for (const meta of slides) {
    const slide = pptx.addSlide();

    switch (meta.id) {
      case 'cover': {
        slide.background = { color: T.primary };
        // Right accent panel
        slide.addShape('rect', { x: 7.45, y: 0, w: 5.883, h: 7.5, fill: { color: T.surface }, line: { width: 0 } });
        slide.addShape('rect', { x: 0, y: 0, w: 0.16, h: 7.5, fill: { color: T.accent }, line: { width: 0 } });

        // Pill tag
        slide.addShape('roundRect', { x: 0.65, y: 0.75, w: 3.1, h: 0.38, rectRadius: 0.19, fill: { color: T.secondary }, line: { width: 0 } });
        slide.addText('GROWTH STRATEGY PROPOSAL', { x: 0.65, y: 0.75, w: 3.1, h: 0.38, fontSize: 9.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });

        slide.addText(clientName, { x: 0.65, y: 1.45, w: 6.4, h: 1.3, fontSize: 38, bold: true, color: 'FFFFFF', valign: 'top' });
        slide.addText(
          `${client.industry || 'Digital Marketing'}  ·  ${client.location || domain}\n\nTailored SEO, AI Search (GEO), Paid Acquisition & Social Growth Roadmap`,
          { x: 0.65, y: 2.85, w: 6.3, h: 1.8, fontSize: 15, color: 'CBD5E1', lineSpacingMultiple: 1.35 }
        );

        // Agency badge bottom left
        const badge = assetPath('womm-logo-badge.png');
        if (badge) {
          slide.addShape('roundRect', { x: 0.65, y: 5.85, w: 0.85, h: 0.82, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { width: 0 } });
          addImageSafe(slide, badge, { x: 0.69, y: 5.88, w: 0.77, h: 0.76 });
        }
        slide.addText(`Prepared by ${agency.agencyName}\n${agency.contactWebsite}  ·  ${agency.contactPhone}`, {
          x: 1.68,
          y: 5.92,
          w: 5.2,
          h: 0.75,
          fontSize: 11.5,
          color: 'E2E8F0',
        });

        // Right side: client logo + live desktop mockup
        if (isDataImage(client.logoDataUrl)) {
          slide.addShape('roundRect', { x: 7.95, y: 0.65, w: 2.3, h: 0.95, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: T.border, width: 1 } });
          addImageSafe(slide, client.logoDataUrl, { x: 8.1, y: 0.75, w: 2.0, h: 0.75, sizing: { type: 'contain', w: 2.0, h: 0.75 } });
        }
        addBrowserCard(slide, {
          x: 7.95,
          y: 1.9,
          w: 4.9,
          h: 3.45,
          url: client.website,
          screenshot: client.desktopScreenshot || client.heroImageDataUrl,
          title: clientName,
          T,
        });
        slide.addText(`Prepared exclusively for ${clientName}`, {
          x: 7.95,
          y: 5.65,
          w: 4.9,
          h: 0.45,
          fontSize: 12.5,
          bold: true,
          color: T.primary,
          align: 'center',
        });
        break;
      }

      case 'agency-track-record': {
        addModernHeader(slide, 'About Us', `${agency.shortName} At a Glance & Proven Results`, deck, T);
        slide.addText(
          `${agency.agencyName} is a specialist digital growth team partnering with ambitious businesses across search, paid media, and social.\n\nWe combine data from 100+ campaigns with certified platform partnerships to deliver measurable leads and revenue.`,
          { x: 0.55, y: 1.25, w: 6.2, h: 2.0, fontSize: 14.5, color: T.text, lineSpacingMultiple: 1.35 }
        );
        const kpis = [
          ['100+', 'Unique Campaigns', T.secondary],
          ['88M', 'Ad Impressions', T.accent],
          ['786K', 'Targeted Clicks', T.primary],
          ['7.3K+', 'Qualified Leads', T.secondary],
        ];
        kpis.forEach(([num, lbl, col], idx) => {
          const x = 0.55 + (idx % 2) * 3.15;
          const y = 3.55 + Math.floor(idx / 2) * 1.6;
          slide.addShape('roundRect', { x, y, w: 2.95, h: 1.38, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addShape('rect', { x, y, w: 0.1, h: 1.38, fill: { color: col }, line: { width: 0 } });
          slide.addText(num, { x: x + 0.25, y: y + 0.18, w: 2.5, h: 0.62, fontSize: 28, bold: true, color: col });
          slide.addText(lbl, { x: x + 0.25, y: y + 0.85, w: 2.5, h: 0.35, fontSize: 12, bold: true, color: T.muted });
        });

        const partners = assetPath('industry-partners.png');
        if (partners) {
          slide.addShape('roundRect', { x: 7.1, y: 1.25, w: 2.65, h: 5.3, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          addImageSafe(slide, partners, { x: 7.22, y: 1.45, w: 2.4, h: 3.1, sizing: { type: 'contain', w: 2.4, h: 3.1 } });
          slide.addText('Certified Google, Microsoft & Meta Business Partner', { x: 7.25, y: 4.95, w: 2.35, h: 1.1, fontSize: 11.5, bold: true, color: T.primary, align: 'center' });
        }
        const reviews = assetPath('google-reviews.png');
        if (reviews) {
          slide.addShape('roundRect', { x: 9.95, y: 1.25, w: 2.85, h: 5.3, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          addImageSafe(slide, reviews, { x: 10.05, y: 1.4, w: 2.65, h: 4.95, sizing: { type: 'contain', w: 2.65, h: 4.95 } });
        }
        break;
      }

      case 'why-us': {
        addModernHeader(slide, 'Our Approach', `Why ${clientName} + ${agency.shortName}`, deck, T);
        const pillars = [
          ['01', 'Bespoke Strategy', `Built around ${clientName}'s exact services, margins, and ${client.location || 'local'} competition—never cookie-cutter templates.`, T.secondary],
          ['02', 'Dedicated Specialists', 'Cross-functional SEO analysts, paid media buyers, content writers, and conversion engineers on your account.', T.accent],
          ['03', 'Full Ad Production', 'We design high-converting Search, Display, Meta, and LinkedIn creatives ready for your 5-day approval.', T.primary],
          ['04', 'Live Attribution', 'Real-time Looker Studio reporting, call recording, and live chat tracking tied directly to leads and ROI.', T.secondary],
        ];
        pillars.forEach(([num, title, desc, col], idx) => {
          const x = 0.55 + idx * 3.1;
          slide.addShape('roundRect', { x, y: 1.55, w: 2.9, h: 4.85, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addShape('rect', { x, y: 1.55, w: 2.9, h: 0.1, fill: { color: col }, line: { width: 0 } });
          slide.addText(num, { x: x + 0.25, y: 1.85, w: 1.0, h: 0.55, fontSize: 28, bold: true, color: col });
          slide.addText(title, { x: x + 0.25, y: 2.55, w: 2.4, h: 0.65, fontSize: 18, bold: true, color: T.primary });
          slide.addText(desc, { x: x + 0.25, y: 3.35, w: 2.4, h: 2.7, fontSize: 13, color: T.muted, lineSpacingMultiple: 1.4 });
        });
        break;
      }

      case 'partnership': {
        slide.background = { color: T.primary };
        slide.addText('STRATEGIC PARTNERSHIP', { x: 1.0, y: 0.85, w: 11.333, h: 0.6, fontSize: 26, bold: true, color: 'FFFFFF', align: 'center' });
        const wommSq = assetPath('womm-logo-square.png');
        if (wommSq) addImageSafe(slide, wommSq, { x: 2.6, y: 2.4, w: 2.1, h: 2.0 });
        slide.addText('+', { x: 5.8, y: 2.65, w: 1.4, h: 1.4, fontSize: 72, bold: true, color: T.accent, align: 'center' });
        if (isDataImage(agency.partnerLogoDataUrl)) {
          addImageSafe(slide, agency.partnerLogoDataUrl, { x: 7.7, y: 2.5, w: 3.6, h: 1.8, sizing: { type: 'contain', w: 3.6, h: 1.8 } });
        } else {
          slide.addShape('roundRect', { x: 7.7, y: 2.65, w: 3.6, h: 1.5, rectRadius: 0.1, fill: { color: T.card }, line: { width: 0 } });
          slide.addText(agency.partnerName, { x: 7.8, y: 2.8, w: 3.4, h: 1.2, fontSize: 24, bold: true, color: T.primary, align: 'center', valign: 'middle' });
        }
        slide.addText(agency.partnerDescription, { x: 1.4, y: 5.35, w: 10.5, h: 1.0, fontSize: 17, color: 'CBD5E1', align: 'center' });
        break;
      }

      case 'audit-section': {
        slide.background = { color: T.primary };
        slide.addShape('rect', { x: 0, y: 0, w: 0.22, h: 7.5, fill: { color: T.accent }, line: { width: 0 } });
        slide.addText('DIGITAL AUDIT & GROWTH OPPORTUNITY', { x: 1.1, y: 2.25, w: 11.1, h: 0.45, fontSize: 13, bold: true, color: T.accent, charSpacing: 2 });
        slide.addText(`How ${clientName} Performs Today`, { x: 1.1, y: 2.8, w: 11.1, h: 1.2, fontSize: 42, bold: true, color: 'FFFFFF' });
        slide.addText(`Live technical crawl, Core Web Vitals, AI Search (GEO) readiness & competitor benchmarking for ${domain}`, {
          x: 1.1,
          y: 4.15,
          w: 10.5,
          h: 0.9,
          fontSize: 18,
          color: 'CBD5E1',
        });
        break;
      }

      case 'audit-snapshot': {
        addModernHeader(slide, 'Digital Audit', `Organic Footprint & Technical Health — ${domain}`, deck, T);
        if (isDataImage(seoAudit.ahrefsOverviewImg)) {
          addImageSafe(slide, seoAudit.ahrefsOverviewImg, { x: 0.55, y: 1.18, w: 6.4, h: 5.65, sizing: { type: 'contain', w: 6.4, h: 5.65 } });
        } else {
          const cards = [
            ['Domain Rating', seoAudit.domainRating, T.secondary],
            ['Organic Keywords', seoAudit.organicKeywords, T.primary],
            ['Monthly Traffic', seoAudit.organicTraffic, T.accent],
            ['Backlinks', seoAudit.backlinksCount, T.secondary],
            ['Site Health', `${seoAudit.healthScore}%`, scoreColor(seoAudit.healthScore)],
            ['Broken Links', String(seoAudit.brokenLinksFailed ?? 0), Number(seoAudit.brokenLinksFailed) > 0 ? 'DC2626' : '16A34A'],
          ];
          cards.forEach(([l, v, col], idx) => {
            const x = 0.55 + (idx % 2) * 3.1;
            const y = 1.22 + Math.floor(idx / 2) * 1.85;
            slide.addShape('roundRect', { x, y, w: 2.9, h: 1.65, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
            slide.addText(String(v || '—'), { x: x + 0.2, y: y + 0.25, w: 2.5, h: 0.72, fontSize: 30, bold: true, color: col });
            slide.addText(l, { x: x + 0.2, y: y + 1.05, w: 2.5, h: 0.38, fontSize: 12.5, bold: true, color: T.muted });
          });
        }

        // Right: Priority Technical Fixes & Broken Links
        slide.addShape('roundRect', { x: 7.05, y: 1.22, w: 5.73, h: 5.55, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        slide.addText('Priority Technical & Crawl Findings', { x: 7.3, y: 1.38, w: 5.2, h: 0.42, fontSize: 15, bold: true, color: T.primary });
        const issues = (seoAudit.topTechIssues || []).slice(0, 6);
        const tblRows = [
          [
            { text: 'Issue Found', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF' } },
            { text: 'Count', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF', align: 'center' } },
          ],
          ...(issues.length
            ? issues.map((it, i) => [
                { text: it.issue, options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, color: T.text } },
                { text: String(it.count), options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, color: T.accent, bold: true, align: 'center' } },
              ])
            : [[{ text: 'No critical homepage issues detected', options: {} }, { text: '0', options: { align: 'center' } }]]),
        ];
        slide.addTable(tblRows, { x: 7.28, y: 1.9, w: 5.28, colW: [4.28, 1.0], border: { pt: 0.5, color: T.border }, fontSize: 11, rowH: 0.45 });

        slide.addText(
          `Link Scan Summary: ${seoAudit.brokenLinksScanned || 0} URLs checked · ${seoAudit.brokenLinksOk || 0} OK · ${seoAudit.brokenLinksFailed || 0} failed`,
          { x: 7.28, y: 6.2, w: 5.28, h: 0.4, fontSize: 11, bold: true, color: T.secondary }
        );
        break;
      }

      case 'competitors-landscape': {
        addModernHeader(slide, 'Competitive Benchmark', `How ${clientName} Compares Locally`, deck, T);
        if (isDataImage(seoAudit.ahrefsCompetitorsImg)) {
          addImageSafe(slide, seoAudit.ahrefsCompetitorsImg, { x: 0.55, y: 1.22, w: 12.23, h: 5.55, sizing: { type: 'contain', w: 12.23, h: 5.55 } });
        } else {
          const comps = seoAudit.competitors || [];
          const rows = [
            [
              { text: 'Business / Domain', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF' } },
              { text: 'Authority (DR)', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF', align: 'center' } },
              { text: 'Organic Keywords', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF', align: 'center' } },
              { text: 'Est. Monthly Traffic', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF', align: 'center' } },
            ],
            [
              { text: `${clientName} (${domain}) — Current`, options: { bold: true, fill: { color: 'EEF2FF' }, color: T.secondary } },
              { text: String(seoAudit.domainRating || '—'), options: { bold: true, fill: { color: 'EEF2FF' }, color: T.secondary, align: 'center' } },
              { text: String(seoAudit.organicKeywords || '—'), options: { bold: true, fill: { color: 'EEF2FF' }, color: T.secondary, align: 'center' } },
              { text: String(seoAudit.organicTraffic || '—'), options: { bold: true, fill: { color: 'EEF2FF' }, color: T.secondary, align: 'center' } },
            ],
            ...(comps.length
              ? comps.map((cp, i) => [
                  { text: cp.name ? `${cp.name} (${cp.domain})` : cp.domain, options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, color: T.text } },
                  { text: String(cp.dr || '—'), options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, align: 'center' } },
                  { text: String(cp.keywords || '—'), options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, align: 'center' } },
                  { text: String(cp.traffic || '—'), options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, align: 'center' } },
                ])
              : [[{ text: 'No competitors entered yet — run Auto-Analyze or add competitors in SEO tab', options: { color: T.muted } }, { text: '—' }, { text: '—' }, { text: '—' }]]),
          ];
          slide.addTable(rows, { x: 0.55, y: 1.35, w: 12.23, colW: [5.43, 2.1, 2.35, 2.35], border: { pt: 0.75, color: T.border }, fontSize: 13, rowH: 0.68 });

          slide.addShape('roundRect', { x: 0.55, y: 5.25, w: 12.23, h: 1.4, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.secondary, width: 1.2 } });
          slide.addText(
            `Strategic Takeaway: By closing keyword gaps against top local competitors in ${client.location || 'your market'} and strengthening authority links, ${clientName} can capture high-intent organic demand currently going to rivals.`,
            { x: 0.85, y: 5.42, w: 11.6, h: 1.05, fontSize: 14, color: T.text, valign: 'middle' }
          );
        }
        break;
      }

      case 'speed-ux': {
        addModernHeader(slide, 'Core Web Vitals & UX', 'Mobile & Desktop Speed Audit', deck, T);
        const panels = [
          {
            x: 0.55,
            label: 'Mobile Experience',
            perf: seoAudit.mobileScore,
            acc: seoAudit.mobileAccessibility,
            seo: seoAudit.mobileSeo,
            vitals: [
              ['FCP', seoAudit.mobileFcp],
              ['LCP', seoAudit.mobileLcp],
              ['CLS', seoAudit.mobileCls],
              ['Speed Index', seoAudit.mobileSpeedIndex],
            ],
            shot: client.mobileScreenshot,
            isMob: true,
          },
          {
            x: 6.8,
            label: 'Desktop Experience',
            perf: seoAudit.desktopScore,
            acc: seoAudit.desktopAccessibility,
            seo: seoAudit.desktopSeo,
            vitals: [
              ['FCP', seoAudit.desktopFcp],
              ['LCP', seoAudit.desktopLcp],
              ['CLS', seoAudit.desktopCls],
              ['Speed Index', seoAudit.desktopSpeedIndex],
            ],
            shot: client.desktopScreenshot,
            isMob: false,
          },
        ];

        panels.forEach((p) => {
          slide.addShape('roundRect', { x: p.x, y: 1.22, w: 5.98, h: 5.58, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addText(p.label, { x: p.x + 0.25, y: 1.38, w: 3.4, h: 0.4, fontSize: 16, bold: true, color: T.primary });
          // Big score ring
          slide.addShape('ellipse', { x: p.x + 0.3, y: 1.95, w: 1.35, h: 1.35, fill: { color: 'FFFFFF' }, line: { color: scoreColor(p.perf), width: 8 } });
          slide.addText(`${p.perf}`, { x: p.x + 0.3, y: 1.95, w: 1.35, h: 1.35, fontSize: 26, bold: true, color: scoreColor(p.perf), align: 'center', valign: 'middle' });
          slide.addText(`Accessibility: ${p.acc}  ·  SEO: ${p.seo}`, { x: p.x + 0.25, y: 3.42, w: 2.8, h: 0.35, fontSize: 11, bold: true, color: T.muted });

          // Screenshot preview
          if (p.isMob) {
            if (isDataImage(p.shot)) {
              slide.addShape('roundRect', { x: p.x + 3.9, y: 1.4, w: 1.55, h: 2.75, rectRadius: 0.12, fill: { color: '1F2937' }, line: { width: 0 } });
              addImageSafe(slide, p.shot, { x: p.x + 3.98, y: 1.54, w: 1.39, h: 2.47 });
            }
          } else if (isDataImage(p.shot)) {
            addBrowserCard(slide, { x: p.x + 2.75, y: 1.48, w: 2.95, h: 2.1, url: client.website, screenshot: p.shot, title: clientName, T });
          }

          // Vitals grid
          p.vitals.forEach(([vn, vv], idx) => {
            const vx = p.x + 0.25 + (idx % 2) * 2.78;
            const vy = 4.25 + Math.floor(idx / 2) * 1.1;
            slide.addShape('roundRect', { x: vx, y: vy, w: 2.6, h: 0.92, rectRadius: 0.08, fill: { color: T.surface }, line: { color: T.border, width: 0.75 } });
            slide.addText(vn, { x: vx + 0.15, y: vy + 0.1, w: 2.3, h: 0.28, fontSize: 10.5, color: T.muted });
            slide.addText(String(vv || '—'), { x: vx + 0.15, y: vy + 0.4, w: 2.3, h: 0.4, fontSize: 16, bold: true, color: T.primary });
          });
        });
        break;
      }

      case 'geo-readiness': {
        addModernHeader(slide, 'Future-Proof Visibility', 'AI Search Readiness (GEO / AEO) & Action Plan', deck, T);
        // Left score card + 6 factors
        slide.addShape('roundRect', { x: 0.55, y: 1.22, w: 7.45, h: 5.58, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        slide.addText(`${seoAudit.geoScore}%`, { x: 0.85, y: 1.38, w: 1.7, h: 0.75, fontSize: 36, bold: true, color: scoreColor(seoAudit.geoScore) });
        slide.addText(
          `AI Answer Readiness Score for ${domain}\n${seoAudit.geoScore >= 75 ? 'Well-positioned for AI Citations' : 'Opportunity to capture ChatGPT, Perplexity & Google AI Overviews'}`,
          { x: 2.65, y: 1.42, w: 5.1, h: 0.7, fontSize: 12.5, bold: true, color: T.primary }
        );

        (seoAudit.geoBreakdown || []).slice(0, 6).forEach((g, idx) => {
          const gx = 0.8 + (idx % 2) * 3.55;
          const gy = 2.35 + Math.floor(idx / 2) * 1.42;
          slide.addShape('roundRect', { x: gx, y: gy, w: 3.38, h: 1.25, rectRadius: 0.08, fill: { color: T.surface }, line: { color: T.border, width: 0.75 } });
          slide.addText(g.label, { x: gx + 0.14, y: gy + 0.1, w: 2.3, h: 0.3, fontSize: 10.5, bold: true, color: T.primary });
          slide.addText(`${g.score}%`, { x: gx + 2.5, y: gy + 0.1, w: 0.75, h: 0.3, fontSize: 11.5, bold: true, color: scoreColor(g.score), align: 'right' });
          slide.addText(g.note, { x: gx + 0.14, y: gy + 0.44, w: 3.1, h: 0.72, fontSize: 9, color: T.muted, valign: 'top' });
        });

        // Right 4 action cards
        const actions = [
          ['Rich Schema.org', 'Deploy LocalBusiness, Service, Review & FAQ JSON-LD markup.'],
          ['LLMs.txt Standard', 'Add /llms.txt so AI crawlers index your core services cleanly.'],
          ['Conversational Q&A', 'Structure service pages & blogs around buyer intent questions.'],
          ['Authority & Citations', 'Build trusted reviews, directories & industry backlinks.'],
        ];
        actions.forEach(([t, d], idx) => {
          const y = 1.22 + idx * 1.42;
          slide.addShape('roundRect', { x: 8.25, y, w: 4.53, h: 1.26, rectRadius: 0.1, fill: { color: T.primary }, line: { width: 0 } });
          slide.addText(t, { x: 8.5, y: y + 0.14, w: 4.0, h: 0.35, fontSize: 13.5, bold: true, color: T.accent });
          slide.addText(d, { x: 8.5, y: y + 0.52, w: 4.0, h: 0.62, fontSize: 11, color: 'E2E8F0' });
        });
        break;
      }

      case 'local-gbp': {
        addModernHeader(slide, 'Local Presence', 'Google Business Profile & Local Citations', deck, T);
        if (isDataImage(seoAudit.gmbProfileImg)) {
          addImageSafe(slide, seoAudit.gmbProfileImg, { x: 0.55, y: 1.25, w: 5.5, h: 5.45, sizing: { type: 'contain', w: 5.5, h: 5.45 } });
        } else {
          slide.addShape('roundRect', { x: 0.55, y: 1.3, w: 5.6, h: 5.35, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addShape('rect', { x: 0.55, y: 1.3, w: 5.6, h: 0.12, fill: { color: T.secondary }, line: { width: 0 } });
          slide.addText(seoAudit.gmbName || clientName, { x: 0.85, y: 1.65, w: 5.0, h: 0.6, fontSize: 22, bold: true, color: T.primary });
          slide.addText(`${seoAudit.gmbRating || '—'} ★   (${seoAudit.gmbReviewCount || '—'} Google reviews)`, { x: 0.85, y: 2.3, w: 5.0, h: 0.45, fontSize: 15, bold: true, color: 'D97706' });
          slide.addText(seoAudit.gmbCategory || client.industry || 'Local Business', { x: 0.85, y: 2.8, w: 5.0, h: 0.4, fontSize: 13, color: T.muted });
          slide.addText(
            `Address: ${seoAudit.gmbAddress || client.location || '—'}\nPhone: ${client.phone || '—'}\nWebsite: ${client.website || '—'}`,
            { x: 0.85, y: 3.55, w: 5.0, h: 2.1, fontSize: 13.5, color: T.text, lineSpacingMultiple: 1.5 }
          );
        }

        slide.addShape('roundRect', { x: 6.45, y: 1.3, w: 6.33, h: 5.35, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        slide.addText('Local Growth Action Plan', { x: 6.75, y: 1.6, w: 5.7, h: 0.5, fontSize: 19, bold: true, color: T.primary });
        slide.addText(
          '• Submit & verify consistent NAP across top 50+ local directories\n• Weekly Google Business Profile posts, offers & photo updates\n• Automated post-service review generation & ORM responses\n• Location-specific service pages with LocalBusiness Schema',
          { x: 6.75, y: 2.2, w: 5.7, h: 2.2, fontSize: 13.5, color: T.text, lineSpacingMultiple: 1.45 }
        );
        slide.addText('Priority Improvements:', { x: 6.75, y: 4.55, w: 5.7, h: 0.4, fontSize: 14, bold: true, color: T.secondary });
        slide.addText(
          (seoAudit.gmbImprovements || []).map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
          { x: 6.75, y: 5.0, w: 5.7, h: 1.45, fontSize: 12.5, color: T.muted, paraSpaceAfter: 5 }
        );
        break;
      }

      case 'seo-roadmap-pricing': {
        addModernHeader(slide, 'Execution & Tiers', 'SEO Roadmap & Program Options', deck, T);
        const phases = [
          ['Month 1: Foundation', 'Full technical fixes, Schema.org, GA4/GSC, GBP & 50+ directory citations.', T.secondary],
          ['Months 2–3: Momentum', 'Focus service pages, blog content, internal linking & authority backlinks.', T.primary],
          ['Months 4–6: Scale', 'Competitor keyword capture, GEO/AI visibility & conversion optimisation.', T.accent],
        ];
        phases.forEach(([t, d, col], i) => {
          const x = 0.55 + i * 4.15;
          slide.addShape('roundRect', { x, y: 1.2, w: 3.92, h: 1.38, rectRadius: 0.1, fill: { color: col }, line: { width: 0 } });
          slide.addText(t, { x: x + 0.18, y: 1.32, w: 3.55, h: 0.35, fontSize: 14, bold: true, color: 'FFFFFF' });
          slide.addText(d, { x: x + 0.18, y: 1.72, w: 3.55, h: 0.72, fontSize: 10.5, color: 'F1F5F9' });
        });

        const tier = seoAudit.recommendedSeoTier || 'Advanced';
        const tbl = [
          [
            { text: 'Deliverable', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF' } },
            ...['Foundation', 'Advanced', 'Premium', 'Custom'].map((n) => ({
              text: n === tier ? `${n} (Recommended)` : n,
              options: { bold: true, fill: { color: n === tier ? T.accent : T.surface }, color: n === tier ? 'FFFFFF' : T.primary, align: 'center' },
            })),
          ],
          [
            { text: 'Authority & Links', options: { bold: true, fill: { color: T.surface } } },
            { text: '26 Backlinks/wk\n3 Q&A · 1 Outreach', options: { align: 'center' } },
            { text: '35 Backlinks/wk\n5 Q&A · 1 Outreach', options: { align: 'center' } },
            { text: '55 Backlinks/wk\n10 Q&A · 3 Outreach', options: { align: 'center' } },
            { text: seoAudit.customSeoPrice || 'Custom Scope', options: { align: 'center', bold: true } },
          ],
          [
            { text: 'Content & Blogs', options: { bold: true, fill: { color: T.surface } } },
            { text: '4 Articles / mo', options: { align: 'center' } },
            { text: '4 Articles / mo + Pages', options: { align: 'center' } },
            { text: 'Weekly Content + PR', options: { align: 'center' } },
            { text: 'Tailored Editorial', options: { align: 'center' } },
          ],
          [
            { text: 'GBP & ORM', options: { bold: true, fill: { color: T.surface } } },
            { text: '3 Posts + 3 Reviews/wk', options: { align: 'center' } },
            { text: '5 Posts + 5 Reviews/wk', options: { align: 'center' } },
            { text: '10 Posts + 10 Reviews/wk', options: { align: 'center' } },
            { text: 'Multi-location ORM', options: { align: 'center' } },
          ],
        ];
        slide.addTable(tbl, { x: 0.55, y: 2.85, w: 12.23, colW: [2.23, 2.5, 2.5, 2.5, 2.5], border: { pt: 0.75, color: T.border }, fontSize: 11.5, rowH: 0.95 });
        break;
      }

      case 'google-search-display': {
        addModernHeader(slide, 'Paid Search', `Google Search & Display Strategy for ${clientName}`, deck, T);
        // Desktop Search SERP
        slide.addShape('roundRect', { x: 0.55, y: 1.3, w: 7.4, h: 3.15, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        slide.addText(`Google  |  ${ads.searchQuery || `${client.industry || 'services'} ${client.location || ''}`}`, {
          x: 0.85,
          y: 1.52,
          w: 6.8,
          h: 0.42,
          fontSize: 13,
          color: T.text,
          fill: { color: T.surface },
        });
        slide.addText(`Sponsored · www.${domain}  ·  ${client.phone || ''}`, { x: 0.85, y: 2.1, w: 6.8, h: 0.3, fontSize: 10.5, bold: true, color: '16A34A' });
        slide.addText(ads.searchHeadline || `Trusted ${client.industry || 'Services'} | ${clientName}`, { x: 0.85, y: 2.42, w: 6.8, h: 0.52, fontSize: 15.5, bold: true, color: '1A0DAB' });
        slide.addText(ads.searchDescription || client.tagline || `Speak with ${clientName} today for tailored solutions.`, { x: 0.85, y: 3.0, w: 6.8, h: 1.1, fontSize: 12, color: T.muted });

        // Display strategy card below
        slide.addShape('roundRect', { x: 0.55, y: 4.7, w: 7.4, h: 2.05, rectRadius: 0.1, fill: { color: T.primary }, line: { width: 0 } });
        slide.addText('Google Display & Competitor Intent Targeting', { x: 0.85, y: 4.88, w: 6.8, h: 0.38, fontSize: 15, bold: true, color: T.accent });
        slide.addText(
          ads.displayAudienceText || `Targeting competitors' website visitors and custom in-market audiences across YouTube, Gmail, and major news portals.`,
          { x: 0.85, y: 5.32, w: 6.8, h: 1.2, fontSize: 13, color: 'E2E8F0' }
        );

        // Mobile SERP preview right
        slide.addShape('roundRect', { x: 8.5, y: 1.3, w: 4.1, h: 5.45, rectRadius: 0.22, fill: { color: '1E293B' }, line: { width: 0 } });
        slide.addShape('rect', { x: 8.72, y: 1.65, w: 3.66, h: 4.75, fill: { color: 'FFFFFF' }, line: { width: 0 } });
        slide.addText('Google', { x: 8.85, y: 1.8, w: 3.4, h: 0.45, fontSize: 19, bold: true, color: '4285F4', align: 'center' });
        slide.addText(ads.searchQuery || `${client.industry || 'services'} ${client.location || ''}`, { x: 8.92, y: 2.35, w: 3.26, h: 0.38, fontSize: 10.5, color: 'FFFFFF', fill: { color: T.secondary }, align: 'center' });
        slide.addText(`Sponsored · www.${domain}`, { x: 8.92, y: 2.95, w: 3.26, h: 0.28, fontSize: 9.5, bold: true, color: T.text });
        slide.addText(ads.searchHeadline || `Trusted ${client.industry || 'Services'} | ${clientName}`, { x: 8.92, y: 3.25, w: 3.26, h: 0.72, fontSize: 12, bold: true, color: '1A0DAB' });
        slide.addText(ads.searchDescription || client.tagline || '', { x: 8.92, y: 4.02, w: 3.26, h: 1.25, fontSize: 10.5, color: T.muted });
        break;
      }

      case 'google-display-synergy': {
        addModernHeader(slide, 'Display & Synergy', 'Display Placements, Remarketing & SEO + SEM Lift', deck, T);
        // News portal preview
        slide.addShape('roundRect', { x: 0.55, y: 1.25, w: 7.75, h: 5.5, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        // Leaderboard ad
        slide.addShape('rect', { x: 0.75, y: 1.4, w: 7.35, h: 0.9, fill: { color: T.primary }, line: { width: 0 } });
        addImageSafe(slide, client.logoDataUrl, { x: 0.9, y: 1.5, w: 1.1, h: 0.68, sizing: { type: 'contain', w: 1.1, h: 0.68 } });
        slide.addText(`${clientName}\n${ads.displayBannerHeadline || client.industry || 'Book Today'}`, { x: 2.15, y: 1.46, w: 4.2, h: 0.76, fontSize: 12, bold: true, color: 'FFFFFF' });
        slide.addText('CONTACT US', { x: 6.55, y: 1.62, w: 1.35, h: 0.44, fontSize: 10, bold: true, color: 'FFFFFF', fill: { color: T.accent }, align: 'center' });

        slide.addShape('rect', { x: 0.75, y: 2.42, w: 7.35, h: 0.45, fill: { color: T.surface }, line: { color: T.border, width: 0.5 } });
        slide.addText('News & Publisher Placement Simulation', { x: 0.95, y: 2.46, w: 6.9, h: 0.36, fontSize: 11.5, bold: true, color: T.primary });

        // Sidebar MPU ad inside news frame
        slide.addShape('rect', { x: 5.15, y: 3.05, w: 2.95, h: 3.5, fill: { color: T.primary }, line: { width: 0 } });
        addImageSafe(slide, client.heroImageDataUrl || client.desktopScreenshot, { x: 5.25, y: 3.15, w: 2.75, h: 1.65 });
        slide.addText(ads.displayBannerHeadline || clientName, { x: 5.25, y: 4.92, w: 2.75, h: 0.48, fontSize: 12.5, bold: true, color: 'FFFFFF', align: 'center' });
        slide.addText('GET IN TOUCH', { x: 5.75, y: 5.55, w: 1.75, h: 0.4, fontSize: 10, bold: true, color: 'FFFFFF', fill: { color: T.accent }, align: 'center' });

        // Left editorial placeholder
        slide.addText('Remarketing brings back high-intent visitors who browsed your website—keeping your brand visible across news portals, YouTube, and Gmail until they convert.', {
          x: 0.85,
          y: 3.15,
          w: 4.0,
          h: 3.2,
          fontSize: 13.5,
          color: T.muted,
          lineSpacingMultiple: 1.45,
        });

        // Right SEO + SEM lift card
        slide.addShape('roundRect', { x: 8.6, y: 1.25, w: 4.18, h: 5.5, rectRadius: 0.12, fill: { color: T.secondary }, line: { width: 0 } });
        slide.addText('SEO + SEM\nBetter Together', { x: 8.85, y: 1.55, w: 3.68, h: 1.0, fontSize: 22, bold: true, color: 'FFFFFF' });
        slide.addText('89%', { x: 8.85, y: 2.85, w: 3.68, h: 1.1, fontSize: 54, bold: true, color: 'FFFFFF' });
        slide.addText('Incremental lift in clicks when both Organic SEO and Paid Search Ads appear on Page 1 for the same buyer-intent terms.', {
          x: 8.85,
          y: 4.1,
          w: 3.68,
          h: 2.1,
          fontSize: 14,
          color: 'E0E7FF',
          lineSpacingMultiple: 1.4,
        });
        break;
      }

      case 'meta-ads-strategy': {
        addModernHeader(slide, 'Paid Social', 'Meta (Facebook & Instagram) Full-Funnel Strategy', deck, T);
        const stages = [
          ['1. Reach & Awareness', 'Showcase your brand across Instagram Reels, Facebook Feeds & Audience Network.', T.secondary],
          ['2. Instant Lead Ads', 'Two-tap pre-filled Meta Lead Forms sent straight to your inbox & CRM.', T.accent],
          ['3. Website Conversions', 'Drive high-intent bookings, quote requests & calls tracked via Meta Pixel.', T.primary],
          ['4. Dynamic Retargeting', `Re-engage visitors to ${domain} & scale with Lookalike audiences.`, T.secondary],
        ];
        stages.forEach(([t, d, col], idx) => {
          const x = 0.55 + (idx % 2) * 6.25;
          const y = 1.35 + Math.floor(idx / 2) * 2.7;
          slide.addShape('roundRect', { x, y, w: 5.95, h: 2.4, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addShape('rect', { x, y, w: 0.14, h: 2.4, fill: { color: col }, line: { width: 0 } });
          slide.addText(t, { x: x + 0.35, y: y + 0.3, w: 5.3, h: 0.5, fontSize: 18, bold: true, color: col });
          slide.addText(d, { x: x + 0.35, y: y + 0.95, w: 5.3, h: 1.15, fontSize: 13.5, color: T.text });
        });
        break;
      }

      case 'meta-ads-preview': {
        addModernHeader(slide, 'Creative Mockups', `Live Facebook & Instagram Ad Preview — ${clientName}`, deck, T);
        [0, 1].forEach((idx) => {
          const x = 0.9 + idx * 6.0;
          slide.addShape('roundRect', { x, y: 1.25, w: 5.5, h: 5.55, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addText(`${clientName}  ·  Sponsored`, { x: x + 0.25, y: 1.45, w: 5.0, h: 0.38, fontSize: 13, bold: true, color: T.primary });
          slide.addText(ads.fbPrimaryText || `Trusted ${client.industry || 'services'} in ${client.location || 'your area'}.`, {
            x: x + 0.25,
            y: 1.88,
            w: 5.0,
            h: 0.72,
            fontSize: 11.5,
            color: T.text,
          });
          addImageSafe(slide, client.heroImageDataUrl || client.desktopScreenshot, { x: x + 0.25, y: 2.7, w: 5.0, h: 2.7 });
          slide.addText(ads.fbHeadline || clientName, { x: x + 0.25, y: 5.55, w: 3.4, h: 0.42, fontSize: 13, bold: true, color: T.primary });
          slide.addText(ads.fbDescription || client.tagline || '', { x: x + 0.25, y: 5.98, w: 3.4, h: 0.55, fontSize: 10, color: T.muted });
          slide.addText(ads.fbCta || 'Contact Us', { x: x + 3.8, y: 5.72, w: 1.45, h: 0.45, fontSize: 11, bold: true, color: 'FFFFFF', fill: { color: '1877F2' }, align: 'center' });
        });
        break;
      }

      case 'linkedin-ads': {
        addModernHeader(slide, 'B2B Acquisition', 'LinkedIn Decision-Maker Ads & Outreach', deck, T);
        slide.addShape('roundRect', { x: 0.55, y: 1.3, w: 4.5, h: 5.4, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
        slide.addText('Campaign Formats & Outreach', { x: 0.8, y: 1.55, w: 4.0, h: 0.45, fontSize: 17, bold: true, color: T.primary });
        slide.addText(
          '• Sponsored Image & Video Feeds\n• Lead Gen Forms (1-click auto-fill)\n• Conversation & Message Ads\n• Thought Leader & Document Ads\n• Executive Profile Optimisation\n• Sales Navigator Outreach Templates',
          { x: 0.8, y: 2.2, w: 4.0, h: 3.8, fontSize: 13.5, color: T.text, lineSpacingMultiple: 1.6 }
        );
        [
          { x: 5.35, label: 'Image Ad', txt: ads.linkedinImageText },
          { x: 9.15, label: 'Video Ad', txt: ads.linkedinVideoText },
        ].forEach((m) => {
          slide.addShape('roundRect', { x: m.x, y: 1.3, w: 3.6, h: 5.4, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addText(`${m.label} · ${clientName}`, { x: m.x + 0.2, y: 1.48, w: 3.2, h: 0.35, fontSize: 11.5, bold: true, color: T.secondary });
          slide.addText(m.txt || `Partner with ${clientName}.`, { x: m.x + 0.2, y: 1.9, w: 3.2, h: 0.85, fontSize: 10.5, color: T.text });
          addImageSafe(slide, client.heroImageDataUrl || client.desktopScreenshot, { x: m.x + 0.2, y: 2.85, w: 3.2, h: 2.5 });
          slide.addText(ads.linkedinHeadline || clientName, { x: m.x + 0.2, y: 5.5, w: 2.1, h: 0.4, fontSize: 11, bold: true, color: T.primary });
          slide.addText('Learn More', { x: m.x + 2.35, y: 5.52, w: 1.05, h: 0.38, fontSize: 9.5, bold: true, color: '0A66C2', line: { color: '0A66C2', width: 1 }, align: 'center' });
        });
        break;
      }

      case 'smo-competitors': {
        addModernHeader(slide, 'Organic Social', `Social Media Strategy & Competitor Audit`, deck, T);
        const comps = [
          { x: 0.55, name: smo.competitor1Name || 'Local Competitor 1', handle: smo.competitor1Handle || '@competitor1', img: smo.competitor1Img, notes: smo.competitor1Notes },
          { x: 6.8, name: smo.competitor2Name || 'Local Competitor 2', handle: smo.competitor2Handle || '@competitor2', img: smo.competitor2Img, notes: smo.competitor2Notes },
        ];
        comps.forEach((cp) => {
          slide.addShape('roundRect', { x: cp.x, y: 1.25, w: 5.98, h: 5.5, rectRadius: 0.12, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addText(`${cp.name}  ${cp.handle}`, { x: cp.x + 0.25, y: 1.45, w: 5.45, h: 0.45, fontSize: 16, bold: true, color: T.primary });
          if (isDataImage(cp.img)) {
            addImageSafe(slide, cp.img, { x: cp.x + 0.25, y: 2.05, w: 2.5, h: 4.35, sizing: { type: 'contain', w: 2.5, h: 4.35 } });
            slide.addText((cp.notes || []).map((n) => ({ text: n, options: { bullet: true, breakLine: true } })), {
              x: cp.x + 2.95,
              y: 2.2,
              w: 2.8,
              h: 3.8,
              fontSize: 12.5,
              color: T.text,
              paraSpaceAfter: 10,
            });
          } else {
            slide.addText((cp.notes || []).map((n) => ({ text: n, options: { bullet: true, breakLine: true } })), {
              x: cp.x + 0.3,
              y: 2.15,
              w: 5.3,
              h: 4.0,
              fontSize: 14,
              color: T.text,
              paraSpaceAfter: 12,
            });
          }
        });
        break;
      }

      case 'smo-packages': {
        addModernHeader(slide, 'Social Retainers', 'Social Media Management Packages', deck, T);
        const pkgs = [
          ['Package 1', smo.packagePrices.pkg1, '• Reel-focused video editing\n• 1 monthly shoot (5–6 videos)\n• Paid Ads management\n• 1v1 monthly strategy'],
          ['Package 2', smo.packagePrices.pkg2, '• Everything in Package 1 +\n• 3–4 weekly FB/IG posts\n• Graphic & carousel design\n• Management portal & reports'],
          ['Package 3', smo.packagePrices.pkg3, '• Everything in Package 2 +\n• Influencer & UGC collabs\n• Ad hoc shoots\n• TikTok / LinkedIn expansion'],
          ['E-commerce', smo.packagePrices.ecom, '• Everything in Package 3 +\n• 4–5 posts/wk + product shoots\n• IG Shop & catalogue ads\n• 1–2 monthly shoots'],
        ];
        pkgs.forEach(([title, price, body], idx) => {
          const x = 0.55 + idx * 3.1;
          const chosen = smo.chosenPackage === title;
          slide.addShape('roundRect', {
            x,
            y: 1.25,
            w: 2.9,
            h: 4.65,
            rectRadius: 0.12,
            fill: { color: chosen ? T.primary : T.card },
            line: { color: chosen ? T.accent : T.border, width: chosen ? 2.5 : 1 },
          });
          slide.addText(chosen ? `${title} ★` : title, { x, y: 1.42, w: 2.9, h: 0.48, fontSize: 17, bold: true, color: chosen ? T.accent : T.primary, align: 'center' });
          slide.addText(body, { x: x + 0.2, y: 2.05, w: 2.5, h: 2.6, fontSize: 11.5, color: chosen ? 'E2E8F0' : T.text, lineSpacingMultiple: 1.35 });
          slide.addShape('roundRect', { x: x + 0.25, y: 5.1, w: 2.4, h: 0.55, rectRadius: 0.27, fill: { color: chosen ? T.accent : T.secondary }, line: { width: 0 } });
          slide.addText(price, { x: x + 0.25, y: 5.1, w: 2.4, h: 0.55, fontSize: 12.5, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
        });
        slide.addText(`One-off Account & Strategy Setup Fee: ${smo.setupFee}   ·   Chosen Package: ${smo.chosenPackage}`, {
          x: 0.55,
          y: 6.2,
          w: 12.23,
          h: 0.45,
          fontSize: 13.5,
          bold: true,
          color: T.primary,
          align: 'center',
        });
        break;
      }

      case 'reporting-attribution': {
        addModernHeader(slide, 'Analytics & Attribution', 'Live Reporting, Call Tracking & Lead Capture', deck, T);
        const sample = assetPath('sample-report.png');
        if (sample) {
          slide.addShape('roundRect', { x: 0.55, y: 1.25, w: 7.75, h: 5.45, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          addImageSafe(slide, sample, { x: 0.7, y: 1.4, w: 7.45, h: 5.15, sizing: { type: 'contain', w: 7.45, h: 5.15 } });
        }
        const tools = [
          ['Looker Studio + GA4', '24/7 live access to traffic, rankings, CPL, and conversion rate.'],
          ['Call Recording Attribution', 'Pinpoint which exact keyword or ad generated each inbound phone lead.'],
          ['24/7 Live Chat Capture', 'Convert website visitors around the clock with instant lead alerts.'],
        ];
        tools.forEach(([t, d], idx) => {
          const y = 1.25 + idx * 1.88;
          slide.addShape('roundRect', { x: 8.55, y, w: 4.23, h: 1.65, rectRadius: 0.1, fill: { color: T.card }, line: { color: T.border, width: 1 } });
          slide.addShape('rect', { x: 8.55, y, w: 0.12, h: 1.65, fill: { color: idx === 1 ? T.accent : T.secondary }, line: { width: 0 } });
          slide.addText(t, { x: 8.85, y: y + 0.2, w: 3.7, h: 0.4, fontSize: 15, bold: true, color: T.primary });
          slide.addText(d, { x: 8.85, y: y + 0.68, w: 3.7, h: 0.85, fontSize: 12, color: T.muted });
        });
        break;
      }

      case 'investment-budget': {
        addModernHeader(slide, 'Investment Summary', `Recommended Monthly Budget (${budget.currency || 'AUD'})`, deck, T);
        const total = (budget.rows || []).reduce((sum, r) => sum + parseMoney(r.investment), 0);
        const rows = [
          [
            { text: 'Service / Campaign', options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF' } },
            { text: `Monthly Investment (${budget.currency || 'AUD'})`, options: { bold: true, fill: { color: T.primary }, color: 'FFFFFF', align: 'right' } },
          ],
          ...(budget.rows || []).map((r, i) => [
            { text: r.campaign, options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, color: T.text } },
            { text: r.investment, options: { fill: { color: i % 2 ? T.surface : 'FFFFFF' }, color: T.primary, bold: true, align: 'right' } },
          ]),
          [
            { text: 'Estimated Monthly Total (excl. GST)', options: { bold: true, fill: { color: T.secondary }, color: 'FFFFFF' } },
            { text: `$${total.toLocaleString()} / mo`, options: { bold: true, fill: { color: T.secondary }, color: 'FFFFFF', align: 'right' } },
          ],
        ];
        slide.addTable(rows, { x: 1.0, y: 1.35, w: 11.33, colW: [7.83, 3.5], border: { pt: 0.75, color: T.border }, fontSize: 13.5, rowH: 0.56 });

        if (budget.oneOffSetup) {
          slide.addText(`One-Off Setup: ${budget.oneOffSetup}`, { x: 1.0, y: 5.9, w: 11.33, h: 0.4, fontSize: 13, bold: true, color: T.accent, align: 'center' });
        }
        slide.addText(budget.footnote || '', { x: 1.0, y: 6.35, w: 11.33, h: 0.5, fontSize: 10.5, color: T.muted, align: 'center' });
        break;
      }

      case 'launch-contact': {
        slide.background = { color: T.primary };
        slide.addShape('rect', { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: T.accent }, line: { width: 0 } });
        slide.addText('Next Steps & Launch Timeline', { x: 0.75, y: 0.65, w: 7.0, h: 0.65, fontSize: 28, bold: true, color: 'FFFFFF' });

        const steps = [
          ['01  Approve Scope', 'Confirm your recommended channels and monthly investment.'],
          ['02  5-Day Creative Review', 'We share keywords, ad mockups & content for your sign-off within 5 business days.'],
          ['03  Go Live & Track ROI', 'Campaigns launch with full call, chat & GA4 attribution live.'],
        ];
        steps.forEach(([t, d], idx) => {
          const y = 1.65 + idx * 1.65;
          slide.addShape('roundRect', { x: 0.75, y, w: 6.5, h: 1.38, rectRadius: 0.1, fill: { color: '1E293B' }, line: { color: T.secondary, width: 1 } });
          slide.addText(t, { x: 1.0, y: y + 0.18, w: 6.0, h: 0.4, fontSize: 16, bold: true, color: T.accent });
          slide.addText(d, { x: 1.0, y: y + 0.62, w: 6.0, h: 0.6, fontSize: 12.5, color: 'E2E8F0' });
        });

        slide.addShape('roundRect', { x: 7.85, y: 1.65, w: 4.7, h: 4.68, rectRadius: 0.14, fill: { color: T.card }, line: { width: 0 } });
        const badge = assetPath('womm-logo-badge.png');
        if (badge) addImageSafe(slide, badge, { x: 8.15, y: 1.9, w: 1.05, h: 1.0 });
        slide.addText("Let's Grow Together", { x: 8.15, y: 3.1, w: 4.1, h: 0.5, fontSize: 22, bold: true, color: T.primary });
        slide.addText(
          `Email: ${agency.contactEmail}\nWeb: ${agency.contactWebsite}\nPhone: ${agency.contactPhone}`,
          { x: 8.15, y: 3.85, w: 4.1, h: 2.0, fontSize: 14, color: T.text, lineSpacingMultiple: 1.6 }
        );
        break;
      }

      default:
        addModernHeader(slide, meta.section, meta.title, deck, T);
        break;
    }
  }

  return pptx.write({ outputType: 'nodebuffer' });
}

module.exports = { buildPitchDeckPptx };
