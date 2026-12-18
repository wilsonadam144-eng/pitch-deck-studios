const fs = require('node:fs');
const path = require('node:path');
const { getActiveSlides, getTheme } = require('./deck-schema');

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function assetDataUrl(filename) {
  const full = path.resolve(__dirname, '../public/assets', filename);
  if (!fs.existsSync(full)) return '';
  const ext = path.extname(filename).toLowerCase() === '.png' ? 'png' : 'jpeg';
  return `data:image/${ext};base64,${fs.readFileSync(full).toString('base64')}`;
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
  if (n >= 85) return '#16a34a';
  if (n >= 55) return '#d97706';
  return '#dc2626';
}

function buildInteractiveHtmlDeck(deck) {
  const T = getTheme(deck.themeId);
  const slides = getActiveSlides(deck);
  const { client, agency, seoAudit, ads, smo, budget } = deck;
  const clientName = client.name || cleanDomain(client.website);
  const domain = cleanDomain(client.website);
  const badgeData = assetDataUrl('womm-logo-badge.png');
  const partnersData = assetDataUrl('industry-partners.png');
  const sampleReportData = assetDataUrl('sample-report.png');

  const renderSlide = (meta) => {
    const hdr = (eyebrow, title, body) => `
      <div class="slide-inner">
        <div class="top-bar"></div>
        <div class="slide-hdr">
          <div>
            <div class="eyebrow">${esc(eyebrow)}</div>
            <h2>${esc(title)}</h2>
          </div>
          ${client.logoDataUrl ? `<img class="mini-logo" src="${client.logoDataUrl}" alt="${esc(clientName)}"/>` : ''}
        </div>
        <div class="slide-body">${body}</div>
        <div class="slide-ftr">
          <span>${esc(clientName)} · Prepared by ${esc(agency.agencyName)}</span>
          <span>© ${esc(agency.copyrightYear)} ${esc(agency.shortName)}</span>
        </div>
      </div>`;

    switch (meta.id) {
      case 'cover':
        return `
          <div class="cover-grid">
            <div class="cover-left">
              <div class="pill">GROWTH STRATEGY PROPOSAL</div>
              <h1>${esc(clientName)}</h1>
              <p class="cover-sub">${esc(client.industry || 'Digital Marketing')} · ${esc(client.location || domain)}</p>
              <p class="cover-desc">Tailored SEO, AI Search (GEO), Paid Acquisition &amp; Social Growth Roadmap</p>
              <div class="cover-agency">
                ${badgeData ? `<img src="${badgeData}" alt="WoMM"/>` : ''}
                <div><strong>${esc(agency.agencyName)}</strong><br/><span>${esc(agency.contactWebsite)} · ${esc(agency.contactPhone)}</span></div>
              </div>
            </div>
            <div class="cover-right">
              ${client.logoDataUrl ? `<img class="cover-client-logo" src="${client.logoDataUrl}" alt="${esc(clientName)}"/>` : ''}
              <div class="browser-mock">
                <div class="browser-top"><span>● ● ●</span><span class="url-pill">${esc(client.website || domain)}</span></div>
                ${
                  client.desktopScreenshot || client.heroImageDataUrl
                    ? `<img src="${client.desktopScreenshot || client.heroImageDataUrl}" alt="${esc(clientName)}"/>`
                    : `<div class="placeholder">${esc(clientName)}</div>`
                }
              </div>
            </div>
          </div>`;

      case 'agency-track-record':
        return hdr(
          'About Us',
          `${agency.shortName} At a Glance & Proven Impact`,
          `<div class="two-col">
            <div>
              <p class="lead">${esc(agency.agencyName)} partners with growth-focused businesses across search, paid media, and social to turn traffic into measurable revenue.</p>
              <div class="kpi-grid">
                <div class="kpi-card"><strong>100+</strong><span>Unique Campaigns</span></div>
                <div class="kpi-card accent"><strong>88M</strong><span>Ad Impressions</span></div>
                <div class="kpi-card"><strong>786K</strong><span>Targeted Clicks</span></div>
                <div class="kpi-card accent"><strong>7.3K+</strong><span>Qualified Leads</span></div>
              </div>
            </div>
            <div class="card center-col">
              ${partnersData ? `<img src="${partnersData}" style="max-height:260px;object-fit:contain" alt="Partners"/>` : ''}
              <p style="font-weight:700;margin-top:12px">Certified Google, Microsoft &amp; Meta Business Partner</p>
            </div>
          </div>`
        );

      case 'why-us':
        return hdr(
          'Our Approach',
          `Why ${clientName} + ${agency.shortName}`,
          `<div class="four-col">
            ${[
              ['01', 'Bespoke Strategy', `Built around ${clientName}'s exact services and ${client.location || 'local'} rivals.`],
              ['02', 'Dedicated Specialists', 'SEO analysts, paid media buyers, content writers & conversion engineers.'],
              ['03', 'Full Ad Production', 'Search, Display, Meta & LinkedIn creatives delivered for 5-day sign-off.'],
              ['04', 'Live Attribution', 'Looker Studio dashboards, call tracking & 24/7 live chat tied to ROI.'],
            ]
              .map(([n, t, d]) => `<div class="card pillar"><div class="num">${n}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`)
              .join('')}
          </div>`
        );

      case 'audit-section':
        return `
          <div class="section-break">
            <div class="eyebrow-light">DIGITAL AUDIT &amp; GROWTH OPPORTUNITY</div>
            <h1>How ${esc(clientName)} Performs Today</h1>
            <p>Live technical crawl, Core Web Vitals, AI Search (GEO) readiness &amp; competitor benchmarking for ${esc(domain)}</p>
          </div>`;

      case 'audit-snapshot':
        return hdr(
          'Digital Audit',
          `Organic Footprint & Technical Health — ${domain}`,
          `<div class="two-col">
            <div class="kpi-grid">
              <div class="kpi-card"><strong>${esc(seoAudit.domainRating)}</strong><span>Domain Rating</span></div>
              <div class="kpi-card"><strong>${esc(seoAudit.organicKeywords)}</strong><span>Organic Keywords</span></div>
              <div class="kpi-card accent"><strong>${esc(seoAudit.organicTraffic)}</strong><span>Monthly Traffic</span></div>
              <div class="kpi-card"><strong>${esc(seoAudit.backlinksCount)}</strong><span>Backlinks</span></div>
              <div class="kpi-card"><strong>${esc(seoAudit.healthScore)}%</strong><span>Site Health</span></div>
              <div class="kpi-card accent"><strong>${esc(seoAudit.brokenLinksFailed)}</strong><span>Broken Links (${esc(seoAudit.brokenLinksScanned)} checked)</span></div>
            </div>
            <div class="card">
              <h3>Priority Technical Findings</h3>
              <table class="tbl">
                <thead><tr><th>Issue Found</th><th>Count</th></tr></thead>
                <tbody>
                  ${(seoAudit.topTechIssues || []).slice(0, 6).map((it) => `<tr><td>${esc(it.issue)}</td><td><strong>${esc(it.count)}</strong></td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`
        );

      case 'competitors-landscape':
        return hdr(
          'Competitive Benchmark',
          `How ${clientName} Compares Locally`,
          `<div class="card">
            <table class="tbl">
              <thead><tr><th>Business / Domain</th><th>Authority (DR)</th><th>Organic Keywords</th><th>Est. Monthly Traffic</th></tr></thead>
              <tbody>
                <tr class="highlight-row"><td><strong>${esc(clientName)} (${esc(domain)}) — You</strong></td><td>${esc(seoAudit.domainRating)}</td><td>${esc(seoAudit.organicKeywords)}</td><td>${esc(seoAudit.organicTraffic)}</td></tr>
                ${(seoAudit.competitors || [])
                  .map((c) => `<tr><td>${esc(c.name ? `${c.name} (${c.domain})` : c.domain)}</td><td>${esc(c.dr)}</td><td>${esc(c.keywords)}</td><td>${esc(c.traffic)}</td></tr>`)
                  .join('')}
              </tbody>
            </table>
          </div>`
        );

      case 'speed-ux':
        return hdr(
          'Core Web Vitals & UX',
          'Mobile & Desktop Speed Audit',
          `<div class="two-col">
            <div class="card">
              <h3>Mobile Experience · <span style="color:${scoreColor(seoAudit.mobileScore)}">${esc(seoAudit.mobileScore)}/100</span></h3>
              <div class="speed-row">
                <div>FCP: <strong>${esc(seoAudit.mobileFcp)}</strong></div>
                <div>LCP: <strong>${esc(seoAudit.mobileLcp)}</strong></div>
                <div>CLS: <strong>${esc(seoAudit.mobileCls)}</strong></div>
                <div>Speed Index: <strong>${esc(seoAudit.mobileSpeedIndex)}</strong></div>
              </div>
              ${client.mobileScreenshot ? `<img class="shot-mob" src="${client.mobileScreenshot}" alt="Mobile"/>` : ''}
            </div>
            <div class="card">
              <h3>Desktop Experience · <span style="color:${scoreColor(seoAudit.desktopScore)}">${esc(seoAudit.desktopScore)}/100</span></h3>
              <div class="speed-row">
                <div>FCP: <strong>${esc(seoAudit.desktopFcp)}</strong></div>
                <div>LCP: <strong>${esc(seoAudit.desktopLcp)}</strong></div>
                <div>CLS: <strong>${esc(seoAudit.desktopCls)}</strong></div>
                <div>Speed Index: <strong>${esc(seoAudit.desktopSpeedIndex)}</strong></div>
              </div>
              ${client.desktopScreenshot ? `<img class="shot-desk" src="${client.desktopScreenshot}" alt="Desktop"/>` : ''}
            </div>
          </div>`
        );

      case 'geo-readiness':
        return hdr(
          'Future-Proof Visibility',
          'AI Search Readiness (GEO / AEO)',
          `<div class="two-col">
            <div class="card">
              <div style="font-size:38px;font-weight:900;color:${scoreColor(seoAudit.geoScore)}">${esc(seoAudit.geoScore)}%</div>
              <p style="margin:4px 0 12px">AI Answer Readiness for <strong>${esc(domain)}</strong></p>
              <div class="geo-grid">
                ${(seoAudit.geoBreakdown || [])
                  .map(
                    (g) => `<div class="geo-item">
                    <div class="geo-top"><strong>${esc(g.label)}</strong><span style="color:${scoreColor(g.score)}">${esc(g.score)}%</span></div>
                    <small>${esc(g.note)}</small>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="action-stack">
              <div class="action-card"><strong>Rich Schema.org</strong><span>Deploy LocalBusiness, Service, Review &amp; FAQ JSON-LD.</span></div>
              <div class="action-card"><strong>LLMs.txt Standard</strong><span>Guide AI models cleanly on your core offerings.</span></div>
              <div class="action-card"><strong>Conversational Q&amp;A</strong><span>Answer real buyer questions directly on key pages.</span></div>
              <div class="action-card"><strong>Authority &amp; Citations</strong><span>Build verifiable reviews, directories &amp; backlinks.</span></div>
            </div>
          </div>`
        );

      case 'local-gbp':
        return hdr(
          'Local Presence',
          'Google Business Profile & Local Citations',
          `<div class="two-col">
            <div class="card">
              <h3>${esc(seoAudit.gmbName || clientName)}</h3>
              <p style="color:#d97706;font-weight:800">${esc(seoAudit.gmbRating)} ★ (${esc(seoAudit.gmbReviewCount)} reviews)</p>
              <p>${esc(seoAudit.gmbCategory || client.industry)}</p>
              <p><strong>Address:</strong> ${esc(seoAudit.gmbAddress || client.location)}<br/><strong>Phone:</strong> ${esc(client.phone)}</p>
            </div>
            <div class="card">
              <h3>Local Growth Priorities</h3>
              <ul>${(seoAudit.gmbImprovements || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
            </div>
          </div>`
        );

      case 'investment-budget':
        return hdr(
          'Interactive Investment Summary',
          `Recommended Monthly Budget (${budget.currency || 'AUD'})`,
          `<div class="card">
            <p style="margin-top:0;color:#64748b;font-size:13px">Toggle line items below during your presentation to model different monthly scopes:</p>
            <table class="tbl" id="budgetTbl">
              <thead><tr><th style="width:40px">Use</th><th>Service / Campaign</th><th style="text-align:right">Monthly (${esc(budget.currency)})</th></tr></thead>
              <tbody>
                ${(budget.rows || [])
                  .map(
                    (r, i) => `<tr>
                    <td><input type="checkbox" checked class="budget-chk" data-amt="${parseFloat(String(r.investment).replace(/[^0-9.]/g, '')) || 0}" onchange="recalcBudget()"/></td>
                    <td>${esc(r.campaign)}</td>
                    <td style="text-align:right"><strong>${esc(r.investment)}</strong></td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
              <tfoot>
                <tr class="highlight-row"><td colspan="2"><strong>Estimated Monthly Total (excl. GST)</strong></td><td style="text-align:right"><strong id="budgetTotal">$0 / mo</strong></td></tr>
              </tfoot>
            </table>
            <p style="font-size:12px;color:#64748b;margin-top:10px">${esc(budget.oneOffSetup || '')} · ${esc(budget.footnote || '')}</p>
          </div>`
        );

      case 'launch-contact':
        return `
          <div class="cover-grid">
            <div class="cover-left">
              <div class="pill">NEXT STEPS</div>
              <h1>Let's Launch &amp; Scale</h1>
              <p class="cover-desc">1. Approve scope &amp; channels<br/>2. 5-day creative &amp; keyword sign-off<br/>3. Go live with full call, chat &amp; GA4 attribution</p>
            </div>
            <div class="cover-right">
              <div class="card" style="width:100%;padding:28px">
                ${badgeData ? `<img src="${badgeData}" style="width:64px;margin-bottom:12px" alt="WoMM"/>` : ''}
                <h2>${esc(agency.agencyName)}</h2>
                <p><strong>Email:</strong> ${esc(agency.contactEmail)}<br/><strong>Web:</strong> ${esc(agency.contactWebsite)}<br/><strong>Phone:</strong> ${esc(agency.contactPhone)}</p>
              </div>
            </div>
          </div>`;

      default:
        return hdr(
          meta.section,
          meta.title,
          `<div class="card">
            ${meta.id.includes('google') ? `<p><strong>Search Query:</strong> ${esc(ads.searchQuery)}</p><p><strong>Headline:</strong> ${esc(ads.searchHeadline)}</p><p>${esc(ads.searchDescription)}</p><hr/><p>${esc(ads.displayAudienceText)}</p>` : ''}
            ${meta.id.includes('meta') ? `<p><strong>${esc(clientName)} · Sponsored</strong></p><p>${esc(ads.fbPrimaryText)}</p><p><strong>${esc(ads.fbHeadline)}</strong> — ${esc(ads.fbCta)}</p>` : ''}
            ${meta.id.includes('linkedin') ? `<p><strong>Image Ad:</strong> ${esc(ads.linkedinImageText)}</p><p><strong>Video Ad:</strong> ${esc(ads.linkedinVideoText)}</p>` : ''}
            ${meta.id === 'smo-competitors' ? `<p><strong>${esc(smo.competitor1Name)}</strong> (${esc(smo.competitor1Handle)}) vs <strong>${esc(smo.competitor2Name)}</strong> (${esc(smo.competitor2Handle)})</p>` : ''}
            ${meta.id === 'smo-packages' ? `<p><strong>Chosen Package:</strong> ${esc(smo.chosenPackage)} · Setup Fee: ${esc(smo.setupFee)}</p>` : ''}
            ${meta.id === 'seo-roadmap-pricing' ? `<p><strong>Recommended SEO Tier:</strong> ${esc(seoAudit.recommendedSeoTier)} (${esc(seoAudit.customSeoPrice)})</p>` : ''}
            ${meta.id === 'reporting-attribution' && sampleReportData ? `<img src="${sampleReportData}" style="max-height:360px;width:100%;object-fit:contain" alt="Sample Report"/>` : ''}
          </div>`
        );
    }
  };

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(clientName)} — Interactive Growth Proposal</title>
<style>
  :root {
    --primary: #${T.primary};
    --secondary: #${T.secondary};
    --accent: #${T.accent};
    --surface: #${T.surface};
    --border: #${T.border};
    --muted: #${T.muted};
  }
  * { box-sizing: border-box; }
  body { margin:0; font-family: 'Segoe UI', system-ui, sans-serif; background:#0b1120; color:var(--primary); height:100vh; display:flex; flex-direction:column; }
  .nav-top { display:flex; align-items:center; justify-content:space-between; padding:10px 20px; background:var(--primary); color:#fff; border-bottom:3px solid var(--accent); }
  .nav-btns { display:flex; align-items:center; gap:8px; }
  button { background:var(--secondary); color:#fff; border:none; padding:7px 14px; border-radius:8px; font-weight:700; cursor:pointer; }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .stage { flex:1; display:flex; align-items:center; justify-content:center; padding:20px; overflow:hidden; }
  .deck-slide { width:100%; max-width:1120px; aspect-ratio:16/9; background:var(--surface); border-radius:14px; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,.45); display:none; }
  .deck-slide.active { display:block; }
  .slide-inner { height:100%; display:flex; flex-direction:column; position:relative; }
  .top-bar { height:6px; background:linear-gradient(90deg, var(--accent) 0 28%, var(--secondary) 28% 100%); }
  .slide-hdr { display:flex; justify-content:space-between; align-items:center; padding:18px 34px 10px; }
  .eyebrow { font-size:11px; font-weight:800; letter-spacing:1.6px; text-transform:uppercase; color:var(--secondary); }
  h2 { margin:2px 0 0; font-size:26px; color:var(--primary); }
  .mini-logo { max-height:42px; max-width:140px; object-fit:contain; }
  .slide-body { flex:1; padding:8px 34px 14px; overflow:auto; }
  .slide-ftr { border-top:1px solid var(--border); padding:8px 34px; font-size:11px; color:var(--muted); display:flex; justify-content:space-between; }
  .cover-grid { height:100%; display:grid; grid-template-columns:1.15fr 0.95fr; }
  .cover-left { background:var(--primary); color:#fff; padding:42px; display:flex; flex-direction:column; justify-content:center; border-left:10px solid var(--accent); }
  .cover-left h1 { font-size:40px; margin:14px 0 8px; }
  .cover-sub { color:#cbd5e1; font-size:16px; margin:0; font-weight:600; }
  .cover-desc { color:#94a3b8; font-size:15px; line-height:1.6; margin:18px 0 28px; }
  .cover-agency { display:flex; align-items:center; gap:12px; font-size:13px; color:#e2e8f0; }
  .cover-agency img { width:44px; height:44px; background:#fff; border-radius:8px; padding:3px; object-fit:contain; }
  .cover-right { background:var(--surface); padding:32px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:16px; }
  .cover-client-logo { max-height:54px; max-width:200px; object-fit:contain; }
  .browser-mock { width:100%; border:1px solid var(--border); border-radius:10px; overflow:hidden; background:#fff; }
  .browser-top { background:var(--primary); color:#e2e8f0; padding:6px 12px; font-size:11px; display:flex; gap:10px; align-items:center; }
  .browser-mock img { width:100%; max-height:290px; object-fit:cover; display:block; }
  .pill { display:inline-block; background:var(--secondary); color:#fff; padding:5px 12px; border-radius:999px; font-size:11px; font-weight:800; letter-spacing:1px; width:fit-content; }
  .section-break { height:100%; background:var(--primary); color:#fff; border-left:12px solid var(--accent); display:flex; flex-direction:column; justify-content:center; padding:64px; }
  .section-break h1 { font-size:44px; margin:10px 0; }
  .section-break p { color:#cbd5e1; font-size:18px; max-width:680px; }
  .eyebrow-light { color:var(--accent); font-size:12px; font-weight:800; letter-spacing:2px; }
  .two-col { display:grid; grid-template-columns:1fr 1fr; gap:18px; height:100%; }
  .four-col { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; height:100%; }
  .card { background:#fff; border:1px solid var(--border); border-radius:12px; padding:16px; }
  .kpi-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .kpi-card { background:#fff; border:1px solid var(--border); border-left:5px solid var(--secondary); border-radius:10px; padding:14px; }
  .kpi-card.accent { border-left-color:var(--accent); }
  .kpi-card strong { display:block; font-size:28px; color:var(--primary); }
  .kpi-card span { font-size:12px; color:var(--muted); font-weight:600; }
  .pillar .num { font-size:26px; font-weight:900; color:var(--secondary); }
  .tbl { width:100%; border-collapse:collapse; font-size:13px; }
  .tbl th { background:var(--primary); color:#fff; text-align:left; padding:9px 10px; }
  .tbl td { padding:8px 10px; border-bottom:1px solid var(--border); }
  .highlight-row { background:#eef2ff; }
  .speed-row { display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:13px; margin:10px 0; }
  .shot-mob { max-height:220px; border-radius:10px; border:4px solid #1e293b; display:block; margin:auto; }
  .shot-desk { width:100%; max-height:220px; object-fit:cover; border-radius:8px; border:1px solid var(--border); }
  .geo-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .geo-item { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:8px; }
  .geo-top { display:flex; justify-content:space-between; font-size:11.5px; }
  .action-stack { display:flex; flex-direction:column; gap:10px; justify-content:center; }
  .action-card { background:var(--primary); color:#fff; padding:14px; border-radius:10px; }
  .action-card strong { display:block; color:var(--accent); margin-bottom:4px; }
  .action-card span { font-size:12.5px; color:#e2e8f0; }
</style>
</head>
<body>
  <div class="nav-top">
    <div><strong>${esc(clientName)}</strong> · Interactive Proposal</div>
    <div class="nav-btns">
      <button id="prevBtn" onclick="go(-1)">← Prev</button>
      <span id="counter">1 / ${slides.length}</span>
      <button id="nextBtn" onclick="go(1)">Next →</button>
    </div>
  </div>
  <div class="stage">
    ${slides.map((s, idx) => `<section class="deck-slide ${idx === 0 ? 'active' : ''}">${renderSlide(s)}</section>`).join('')}
  </div>
  <script>
    let cur = 0;
    const all = document.querySelectorAll('.deck-slide');
    function go(d) {
      all[cur].classList.remove('active');
      cur = Math.max(0, Math.min(all.length - 1, cur + d));
      all[cur].classList.add('active');
      document.getElementById('counter').textContent = (cur + 1) + ' / ' + all.length;
      document.getElementById('prevBtn').disabled = cur === 0;
      document.getElementById('nextBtn').disabled = cur === all.length - 1;
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });
    function recalcBudget() {
      let sum = 0;
      document.querySelectorAll('.budget-chk:checked').forEach(c => { sum += Number(c.dataset.amt || 0); });
      const el = document.getElementById('budgetTotal');
      if (el) el.textContent = '$' + sum.toLocaleString() + ' / mo';
    }
    recalcBudget();
    go(0);
  </script>
</body>
</html>`;
}

module.exports = { buildInteractiveHtmlDeck };
