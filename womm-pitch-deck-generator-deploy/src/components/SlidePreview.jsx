import React from 'react';
import { getTheme } from '../deckDefaults';

function scoreColor(val) {
  const n = Number(val) || 0;
  if (n >= 85) return '#16a34a';
  if (n >= 55) return '#d97706';
  return '#dc2626';
}

function cleanDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return (url || 'client-website.com').replace(/^https?:\/\//i, '').split('/')[0] || 'client-website.com';
  }
}

function parseMoney(str) {
  const num = parseFloat(String(str || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

function ModernChrome({ eyebrow, title, deck, T, children }) {
  const clientName = deck.client.name || cleanDomain(deck.client.website);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: T.surface, position: 'relative' }}>
      <div style={{ height: 5, background: `linear-gradient(90deg, ${T.accent} 0 28%, ${T.secondary} 28% 100%)` }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 26px 8px' }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.4, textTransform: 'uppercase', color: T.secondary }}>{eyebrow}</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: T.primary }}>{title}</div>
        </div>
        {deck.client.logoDataUrl && (
          <img src={deck.client.logoDataUrl} alt={clientName} style={{ maxHeight: 34, maxWidth: 110, objectFit: 'contain' }} />
        )}
      </div>
      <div style={{ flex: 1, padding: '4px 26px 10px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
      <div style={{ borderTop: `1px solid ${T.border}`, padding: '5px 26px', fontSize: 10, color: T.muted, display: 'flex', justifyContent: 'space-between' }}>
        <span>{clientName} · Prepared by {deck.agency.agencyName}</span>
        <span>© {deck.agency.copyrightYear || '2026'} {deck.agency.shortName}</span>
      </div>
    </div>
  );
}

export default function SlidePreview({ slideMeta, deck }) {
  if (!slideMeta) return null;
  const T = getTheme(deck.themeId);
  const { client, agency, seoAudit, ads, smo, budget } = deck;
  const clientName = client.name || cleanDomain(client.website);
  const domain = cleanDomain(client.website);

  switch (slideMeta.id) {
    case 'cover':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.95fr', height: '100%' }}>
          <div
            style={{
              background: T.primary,
              color: '#fff',
              padding: '28px 30px',
              borderLeft: `10px solid ${T.accent}`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  background: T.secondary,
                  padding: '4px 12px',
                  borderRadius: 999,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 1,
                }}
              >
                GROWTH STRATEGY PROPOSAL
              </span>
              <div style={{ fontSize: 30, fontWeight: 900, marginTop: 14, lineHeight: 1.15 }}>{clientName}</div>
              <div style={{ fontSize: 13, color: '#cbd5e1', marginTop: 8, fontWeight: 600 }}>
                {client.industry || 'Digital Marketing'} · {client.location || domain}
              </div>
              <div style={{ fontSize: 12.5, color: '#94a3b8', marginTop: 14, lineHeight: 1.5 }}>
                Tailored SEO, AI Search (GEO), Paid Acquisition &amp; Social Growth Roadmap
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: '#e2e8f0' }}>
              <img src="/assets/womm-logo-badge.png" alt="WoMM" style={{ width: 38, height: 38, background: '#fff', borderRadius: 6, padding: 2 }} />
              <div>
                <strong>{agency.agencyName}</strong>
                <div style={{ color: '#94a3b8' }}>{agency.contactWebsite} · {agency.contactPhone}</div>
              </div>
            </div>
          </div>
          <div style={{ background: T.surface, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
            {client.logoDataUrl && (
              <div style={{ background: '#fff', padding: '6px 14px', borderRadius: 8, border: `1px solid ${T.border}` }}>
                <img src={client.logoDataUrl} alt={clientName} style={{ maxHeight: 38, maxWidth: 160, objectFit: 'contain' }} />
              </div>
            )}
            <div style={{ width: '100%', background: '#fff', border: `1px solid ${T.border}`, borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ background: T.primary, color: '#e2e8f0', padding: '5px 10px', fontSize: 10 }}>
                {client.website || 'https://client-website.com'}
              </div>
              {client.desktopScreenshot || client.heroImageDataUrl ? (
                <img src={client.desktopScreenshot || client.heroImageDataUrl} alt={clientName} style={{ width: '100%', height: 195, objectFit: 'cover', display: 'block' }} />
              ) : (
                <div style={{ height: 195, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted, fontSize: 12 }}>
                  Enter URL &amp; click Auto-Analyze for live screenshot
                </div>
              )}
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: T.primary }}>Prepared exclusively for {clientName}</div>
          </div>
        </div>
      );

    case 'agency-track-record':
      return (
        <ModernChrome eyebrow="About Us" title={`${agency.shortName} At a Glance & Proven Results`} deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.75fr 0.85fr', gap: 12, flex: 1, alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 12.5, color: T.text, lineHeight: 1.5 }}>
                {agency.agencyName} pairs data from 100+ campaigns with certified Google, Microsoft &amp; Meta partnerships to drive measurable leads.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  ['100+', 'Campaigns', T.secondary],
                  ['88M', 'Impressions', T.accent],
                  ['786K', 'Clicks', T.primary],
                  ['7.3K+', 'Leads', T.secondary],
                ].map(([n, l, c]) => (
                  <div key={l} style={{ background: '#fff', border: `1px solid ${T.border}`, borderLeft: `4px solid ${c}`, borderRadius: 8, padding: 10 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: c }}>{n}</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: T.muted }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <img src="/assets/industry-partners.png" alt="Partners" style={{ width: '100%', maxHeight: 210, objectFit: 'contain' }} />
            </div>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <img src="/assets/google-reviews.png" alt="Reviews" style={{ width: '100%', maxHeight: 240, objectFit: 'contain' }} />
            </div>
          </div>
        </ModernChrome>
      );

    case 'why-us':
      return (
        <ModernChrome eyebrow="Our Approach" title={`Why ${clientName} + ${agency.shortName}`} deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, flex: 1, alignItems: 'stretch', padding: '10px 0' }}>
            {[
              ['01', 'Bespoke Strategy', `Built around ${clientName}'s exact services and ${client.location || 'local'} rivals.`, T.secondary],
              ['02', 'Dedicated Specialists', 'SEO analysts, paid media buyers, writers & conversion engineers.', T.accent],
              ['03', 'Full Ad Production', 'Search, Display, Meta & LinkedIn creatives delivered for 5-day sign-off.', T.primary],
              ['04', 'Live Attribution', 'Looker Studio dashboards, call tracking & 24/7 live chat tied to ROI.', T.secondary],
            ].map(([n, t, d, col]) => (
              <div key={n} style={{ background: '#fff', border: `1px solid ${T.border}`, borderTop: `5px solid ${col}`, borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 22, fontWeight: 900, color: col }}>{n}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: T.primary, margin: '8px 0' }}>{t}</div>
                <div style={{ fontSize: 11.5, color: T.muted, lineHeight: 1.45 }}>{d}</div>
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'partnership':
      return (
        <div style={{ height: '100%', background: T.primary, color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 18, letterSpacing: 2, fontWeight: 800, color: T.accent }}>STRATEGIC PARTNERSHIP</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26, margin: '24px 0' }}>
            <img src="/assets/womm-logo-square.png" alt="WoMM" style={{ width: 96, borderRadius: 8 }} />
            <span style={{ fontSize: 44, fontWeight: 900, color: T.accent }}>+</span>
            {agency.partnerLogoDataUrl ? (
              <img src={agency.partnerLogoDataUrl} alt={agency.partnerName} style={{ maxHeight: 80, maxWidth: 200 }} />
            ) : (
              <div style={{ background: '#fff', color: T.primary, padding: '18px 26px', borderRadius: 10, fontWeight: 800, fontSize: 20 }}>{agency.partnerName}</div>
            )}
          </div>
          <div style={{ maxWidth: 620, fontSize: 14, color: '#cbd5e1' }}>{agency.partnerDescription}</div>
        </div>
      );

    case 'audit-section':
      return (
        <div style={{ height: '100%', background: T.primary, color: '#fff', borderLeft: `12px solid ${T.accent}`, padding: '0 48px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, color: T.accent }}>DIGITAL AUDIT &amp; GROWTH OPPORTUNITY</div>
          <div style={{ fontSize: 34, fontWeight: 900, margin: '10px 0' }}>How {clientName} Performs Today</div>
          <div style={{ fontSize: 15, color: '#cbd5e1', maxWidth: 640 }}>
            Live technical crawl, Core Web Vitals, AI Search (GEO) readiness &amp; competitor benchmarking for {domain}
          </div>
        </div>
      );

    case 'audit-snapshot':
      return (
        <ModernChrome eyebrow="Digital Audit" title={`Organic Footprint & Technical Health — ${domain}`} deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
            {seoAudit.ahrefsOverviewImg ? (
              <img src={seoAudit.ahrefsOverviewImg} alt="Overview" style={{ width: '100%', maxHeight: 285, objectFit: 'contain', background: '#fff', borderRadius: 8, border: `1px solid ${T.border}` }} />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  ['Domain Rating', seoAudit.domainRating, T.secondary],
                  ['Organic Keywords', seoAudit.organicKeywords, T.primary],
                  ['Monthly Traffic', seoAudit.organicTraffic, T.accent],
                  ['Backlinks', seoAudit.backlinksCount, T.secondary],
                  ['Site Health', `${seoAudit.healthScore}%`, scoreColor(seoAudit.healthScore)],
                  ['Broken Links', seoAudit.brokenLinksFailed, Number(seoAudit.brokenLinksFailed) > 0 ? '#dc2626' : '#16a34a'],
                ].map(([l, v, c]) => (
                  <div key={l} style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 8, padding: 10 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: c }}>{v ?? '—'}</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: T.muted }}>{l}</div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: T.primary, marginBottom: 8 }}>Priority Technical Findings</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: T.primary, color: '#fff' }}>
                      <th style={{ padding: 6, textAlign: 'left' }}>Issue Found</th>
                      <th style={{ padding: 6, textAlign: 'center' }}>Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(seoAudit.topTechIssues || []).slice(0, 6).map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${T.border}` }}>
                        <td style={{ padding: 6 }}>{it.issue}</td>
                        <td style={{ padding: 6, textAlign: 'center', fontWeight: 800, color: T.accent }}>{it.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.secondary }}>
                Link Scan: {seoAudit.brokenLinksScanned} URLs checked · {seoAudit.brokenLinksOk} OK · {seoAudit.brokenLinksFailed} failed
              </div>
            </div>
          </div>
        </ModernChrome>
      );

    case 'competitors-landscape':
      return (
        <ModernChrome eyebrow="Competitive Benchmark" title={`How ${clientName} Compares Locally`} deck={deck} T={T}>
          {seoAudit.ahrefsCompetitorsImg ? (
            <img src={seoAudit.ahrefsCompetitorsImg} alt="Competitors" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, background: '#fff', borderRadius: 8, overflow: 'hidden' }}>
                <thead>
                  <tr style={{ background: T.primary, color: '#fff' }}>
                    <th style={{ padding: 9, textAlign: 'left' }}>Business / Domain</th>
                    <th style={{ padding: 9 }}>DR</th>
                    <th style={{ padding: 9 }}>Organic Keywords</th>
                    <th style={{ padding: 9 }}>Est. Traffic</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ background: '#eef2ff', fontWeight: 800, color: T.secondary }}>
                    <td style={{ padding: 9 }}>{clientName} ({domain}) — Current</td>
                    <td style={{ padding: 9, textAlign: 'center' }}>{seoAudit.domainRating}</td>
                    <td style={{ padding: 9, textAlign: 'center' }}>{seoAudit.organicKeywords}</td>
                    <td style={{ padding: 9, textAlign: 'center' }}>{seoAudit.organicTraffic}</td>
                  </tr>
                  {(seoAudit.competitors || []).length ? (
                    seoAudit.competitors.map((c, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${T.border}` }}>
                        <td style={{ padding: 9 }}>{c.name ? `${c.name} (${c.domain})` : c.domain}</td>
                        <td style={{ padding: 9, textAlign: 'center' }}>{c.dr || '—'}</td>
                        <td style={{ padding: 9, textAlign: 'center' }}>{c.keywords || '—'}</td>
                        <td style={{ padding: 9, textAlign: 'center' }}>{c.traffic || '—'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ padding: 14, color: T.muted, textAlign: 'center' }}>
                        No competitors populated yet — run Auto-Analyze or add competitors in the SEO &amp; Audits tab.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div style={{ background: '#fff', border: `1.5px solid ${T.secondary}`, borderRadius: 8, padding: 12, fontSize: 12 }}>
                <strong>Strategic Takeaway:</strong> Closing keyword gaps against local rivals in {client.location || 'your area'} unlocks high-intent organic traffic without rising CPCs.
              </div>
            </div>
          )}
        </ModernChrome>
      );

    case 'speed-ux':
      return (
        <ModernChrome eyebrow="Core Web Vitals & UX" title="Mobile & Desktop Speed Audit" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
            {[
              ['Mobile Experience', seoAudit.mobileScore, seoAudit.mobileFcp, seoAudit.mobileLcp, seoAudit.mobileCls, seoAudit.mobileSpeedIndex, client.mobileScreenshot, true],
              ['Desktop Experience', seoAudit.desktopScore, seoAudit.desktopFcp, seoAudit.desktopLcp, seoAudit.desktopCls, seoAudit.desktopSpeedIndex, client.desktopScreenshot, false],
            ].map(([label, score, fcp, lcp, cls, si, shot, isMob]) => (
              <div key={label} style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: T.primary }}>{label}</div>
                    <div
                      style={{
                        width: 62,
                        height: 62,
                        marginTop: 8,
                        borderRadius: '50%',
                        border: `6px solid ${scoreColor(score)}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 900,
                        color: scoreColor(score),
                      }}
                    >
                      {score}
                    </div>
                  </div>
                  {shot && (
                    <img
                      src={shot}
                      alt={label}
                      style={{
                        maxHeight: 115,
                        maxWidth: isMob ? 68 : 180,
                        borderRadius: 6,
                        border: `2px solid ${T.primary}`,
                        objectFit: 'cover',
                      }}
                    />
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11 }}>
                  <div style={{ background: T.surface, padding: 6, borderRadius: 6 }}>FCP: <strong>{fcp}</strong></div>
                  <div style={{ background: T.surface, padding: 6, borderRadius: 6 }}>LCP: <strong>{lcp}</strong></div>
                  <div style={{ background: T.surface, padding: 6, borderRadius: 6 }}>CLS: <strong>{cls}</strong></div>
                  <div style={{ background: T.surface, padding: 6, borderRadius: 6 }}>Speed Index: <strong>{si}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'geo-readiness':
      return (
        <ModernChrome eyebrow="Future-Proof Visibility" title="AI Search Readiness (GEO / AEO) & Action Plan" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12, flex: 1 }}>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: scoreColor(seoAudit.geoScore) }}>{seoAudit.geoScore}%</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: T.primary }}>AI Answer Readiness for {domain}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(seoAudit.geoBreakdown || []).map((g) => (
                  <div key={g.label} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, padding: 7 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 700 }}>
                      <span>{g.label}</span>
                      <span style={{ color: scoreColor(g.score) }}>{g.score}%</span>
                    </div>
                    <div style={{ fontSize: 9.5, color: T.muted, marginTop: 2 }}>{g.note}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              {[
                ['Rich Schema.org', 'Deploy LocalBusiness, Service, Review & FAQ JSON-LD.'],
                ['LLMs.txt Standard', 'Guide AI engines cleanly across your services.'],
                ['Conversational Q&A', 'Structure content around buyer intent questions.'],
                ['Authority & Citations', 'Build verifiable reviews & industry backlinks.'],
              ].map(([t, d]) => (
                <div key={t} style={{ background: T.primary, color: '#fff', borderRadius: 8, padding: '9px 12px' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: T.accent }}>{t}</div>
                  <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>{d}</div>
                </div>
              ))}
            </div>
          </div>
        </ModernChrome>
      );

    case 'local-gbp':
      return (
        <ModernChrome eyebrow="Local Presence" title="Google Business Profile & Local Citations" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
            {seoAudit.gmbProfileImg ? (
              <img src={seoAudit.gmbProfileImg} alt="GBP" style={{ width: '100%', maxHeight: 280, objectFit: 'contain', background: '#fff', borderRadius: 8 }} />
            ) : (
              <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderTop: `6px solid ${T.secondary}`, borderRadius: 10, padding: 16 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: T.primary }}>{seoAudit.gmbName || clientName}</div>
                <div style={{ color: '#d97706', fontWeight: 800, margin: '6px 0' }}>{seoAudit.gmbRating} ★ ({seoAudit.gmbReviewCount} reviews)</div>
                <div style={{ fontSize: 12, color: T.muted, marginBottom: 12 }}>{seoAudit.gmbCategory || client.industry}</div>
                <div style={{ fontSize: 12, lineHeight: 1.7 }}>
                  <div><strong>Address:</strong> {seoAudit.gmbAddress || client.location || '—'}</div>
                  <div><strong>Phone:</strong> {client.phone || '—'}</div>
                  <div><strong>Website:</strong> {client.website || '—'}</div>
                </div>
              </div>
            )}
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: T.primary, marginBottom: 8 }}>Local Growth Action Plan</div>
              <ul style={{ fontSize: 12, lineHeight: 1.65, paddingLeft: 18, margin: 0 }}>
                <li>Consistent NAP across 50+ local directories</li>
                <li>Weekly Google Business Profile posts &amp; offers</li>
                {(seoAudit.gmbImprovements || []).map((i, idx) => <li key={idx}>{i}</li>)}
              </ul>
            </div>
          </div>
        </ModernChrome>
      );

    case 'seo-roadmap-pricing':
      return (
        <ModernChrome eyebrow="Execution & Tiers" title="SEO Roadmap & Program Options" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 10 }}>
            {[
              ['Month 1: Foundation', 'Technical fixes, Schema.org, GA4/GSC & 50+ directory citations.', T.secondary],
              ['Months 2–3: Momentum', 'Service pages, blog content & authority backlinks.', T.primary],
              ['Months 4–6: Scale', 'Competitor keyword capture & GEO/AI visibility.', T.accent],
            ].map(([t, d, c]) => (
              <div key={t} style={{ background: c, color: '#fff', borderRadius: 8, padding: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 12 }}>{t}</div>
                <div style={{ fontSize: 10.5, opacity: 0.9, marginTop: 4 }}>{d}</div>
              </div>
            ))}
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, background: '#fff', textAlign: 'center' }}>
            <thead>
              <tr>
                <th style={{ background: T.primary, color: '#fff', padding: 7 }}>Deliverable</th>
                {['Foundation', 'Advanced', 'Premium', 'Custom'].map((t) => {
                  const rec = seoAudit.recommendedSeoTier === t;
                  return (
                    <th key={t} style={{ background: rec ? T.accent : T.surface, color: rec ? '#fff' : T.primary, padding: 7 }}>
                      {t} {rec ? '★' : ''}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: 7, fontWeight: 700 }}>Links &amp; Authority</td>
                <td style={{ padding: 7 }}>26 Backlinks/wk</td>
                <td style={{ padding: 7 }}>35 Backlinks/wk</td>
                <td style={{ padding: 7 }}>55 Backlinks/wk</td>
                <td style={{ padding: 7, fontWeight: 700 }}>{seoAudit.customSeoPrice}</td>
              </tr>
              <tr>
                <td style={{ padding: 7, fontWeight: 700 }}>Content &amp; GBP</td>
                <td style={{ padding: 7 }}>4 Blogs · 3 GMB/wk</td>
                <td style={{ padding: 7 }}>4 Blogs + Pages · 5 GMB/wk</td>
                <td style={{ padding: 7 }}>Weekly Content · 10 GMB/wk</td>
                <td style={{ padding: 7 }}>Tailored Scope</td>
              </tr>
            </tbody>
          </table>
        </ModernChrome>
      );

    case 'google-search-display':
      return (
        <ModernChrome eyebrow="Paid Search" title={`Google Search & Display Strategy for ${clientName}`} deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr', gap: 14, flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ background: T.surface, padding: '5px 10px', borderRadius: 6, fontSize: 11.5, marginBottom: 8 }}>
                  <strong>Google</strong> | {ads.searchQuery || `${client.industry || 'services'} ${client.location || ''}`}
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#16a34a' }}>Sponsored · www.{domain} · {client.phone}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#1a0dab', margin: '3px 0' }}>{ads.searchHeadline || `Trusted ${client.industry || 'Services'} | ${clientName}`}</div>
                <div style={{ fontSize: 11, color: T.muted }}>{ads.searchDescription || client.tagline}</div>
              </div>
              <div style={{ background: T.primary, color: '#fff', borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: T.accent, marginBottom: 4 }}>Google Display &amp; Competitor Intent Targeting</div>
                <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>{ads.displayAudienceText || 'Targeting competitors’ website visitors and in-market local audiences.'}</div>
              </div>
            </div>
            <div style={{ background: '#1e293b', borderRadius: 18, padding: 10 }}>
              <div style={{ background: '#fff', borderRadius: 10, padding: 12, height: '100%' }}>
                <div style={{ textAlign: 'center', fontWeight: 900, color: '#4285f4', fontSize: 16 }}>Google</div>
                <div style={{ background: T.secondary, color: '#fff', textAlign: 'center', padding: 4, borderRadius: 6, fontSize: 10, margin: '8px 0' }}>
                  {ads.searchQuery || clientName}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700 }}>Sponsored · www.{domain}</div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#1a0dab', margin: '4px 0' }}>{ads.searchHeadline || clientName}</div>
                <div style={{ fontSize: 10, color: T.muted }}>{ads.searchDescription || client.tagline}</div>
              </div>
            </div>
          </div>
        </ModernChrome>
      );

    case 'google-display-synergy':
      return (
        <ModernChrome eyebrow="Display & Synergy" title="Display Placements, Remarketing & SEO + SEM Lift" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.9fr', gap: 14, flex: 1 }}>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ background: T.primary, color: '#fff', padding: '7px 12px', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 12 }}>{clientName} · {ads.displayBannerHeadline || client.industry || 'Book Today'}</strong>
                <span style={{ background: T.accent, padding: '3px 8px', borderRadius: 4, fontSize: 10, fontWeight: 800 }}>CONTACT US</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.9fr', gap: 10, flex: 1 }}>
                <div style={{ fontSize: 11.5, color: T.muted, padding: 8 }}>
                  Remarketing keeps {clientName} visible across news portals, YouTube, and Gmail after visitors leave {domain}.
                </div>
                <div style={{ background: T.primary, color: '#fff', borderRadius: 8, padding: 8, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {(client.heroImageDataUrl || client.desktopScreenshot) && (
                    <img src={client.heroImageDataUrl || client.desktopScreenshot} alt="" style={{ width: '100%', height: 90, objectFit: 'cover', borderRadius: 4 }} />
                  )}
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{ads.displayBannerHeadline || clientName}</div>
                  <div style={{ background: T.accent, padding: 4, borderRadius: 4, fontSize: 10, fontWeight: 800 }}>GET IN TOUCH</div>
                </div>
              </div>
            </div>
            <div style={{ background: T.secondary, color: '#fff', borderRadius: 10, padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800 }}>SEO + SEM Together</div>
              <div style={{ fontSize: 44, fontWeight: 900, margin: '8px 0' }}>89%</div>
              <div style={{ fontSize: 12, color: '#e0e7ff', lineHeight: 1.45 }}>
                Incremental lift in clicks when both Organic SEO and Paid Search appear on Page 1 together.
              </div>
            </div>
          </div>
        </ModernChrome>
      );

    case 'meta-ads-strategy':
      return (
        <ModernChrome eyebrow="Paid Social" title="Meta (Facebook & Instagram) Full-Funnel Strategy" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, flex: 1 }}>
            {[
              ['1. Reach & Awareness', 'Showcase your brand across Instagram Reels, Facebook Feeds & Audience Network.', T.secondary],
              ['2. Instant Lead Ads', 'Two-tap pre-filled Meta Lead Forms sent straight to your CRM & inbox.', T.accent],
              ['3. Website Conversions', 'Drive bookings, calls & quote requests tracked via Meta Pixel.', T.primary],
              ['4. Dynamic Retargeting', `Re-engage visitors to ${domain} and scale with Lookalike audiences.`, T.secondary],
            ].map(([t, d, c]) => (
              <div key={t} style={{ background: '#fff', border: `1px solid ${T.border}`, borderLeft: `6px solid ${c}`, borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: c }}>{t}</div>
                <div style={{ fontSize: 12, color: T.text, marginTop: 6 }}>{d}</div>
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'meta-ads-preview':
      return (
        <ModernChrome eyebrow="Creative Mockups" title={`Live Facebook & Instagram Ad Preview — ${clientName}`} deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1 }}>
            {[0, 1].map((idx) => (
              <div key={idx} style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ fontSize: 12, fontWeight: 800 }}>{clientName} · <span style={{ color: T.muted }}>Sponsored</span></div>
                <div style={{ fontSize: 11, margin: '6px 0' }}>{ads.fbPrimaryText || `Trusted ${client.industry || 'services'} in ${client.location || 'your area'}.`}</div>
                {(client.heroImageDataUrl || client.desktopScreenshot) && (
                  <img src={client.heroImageDataUrl || client.desktopScreenshot} alt="" style={{ width: '100%', height: 125, objectFit: 'cover', borderRadius: 6 }} />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>{ads.fbHeadline || clientName}</div>
                    <div style={{ fontSize: 10, color: T.muted }}>{ads.fbDescription}</div>
                  </div>
                  <span style={{ background: '#1877f2', color: '#fff', padding: '5px 10px', borderRadius: 6, fontSize: 10.5, fontWeight: 700 }}>{ads.fbCta || 'Contact Us'}</span>
                </div>
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'linkedin-ads':
      return (
        <ModernChrome eyebrow="B2B Acquisition" title="LinkedIn Decision-Maker Ads & Outreach" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, flex: 1 }}>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12 }}>
              <div style={{ fontWeight: 800, color: T.primary, marginBottom: 8 }}>Campaign Formats</div>
              <ul style={{ fontSize: 11.5, paddingLeft: 16, lineHeight: 1.7, margin: 0 }}>
                <li>Sponsored Image &amp; Video</li>
                <li>Lead Gen Forms</li>
                <li>Conversation &amp; Message Ads</li>
                <li>Executive Profile Optimisation</li>
                <li>Outreach Sequences</li>
              </ul>
            </div>
            {[
              ['Image Ad', ads.linkedinImageText],
              ['Video Ad', ads.linkedinVideoText],
            ].map(([kind, txt]) => (
              <div key={kind} style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 10 }}>
                <div style={{ fontSize: 10.5, fontWeight: 800, color: T.secondary }}>{kind} · {clientName}</div>
                <div style={{ fontSize: 10.5, margin: '6px 0' }}>{txt || `Partner with ${clientName}.`}</div>
                {(client.heroImageDataUrl || client.desktopScreenshot) && (
                  <img src={client.heroImageDataUrl || client.desktopScreenshot} alt="" style={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 6 }} />
                )}
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'smo-competitors':
      return (
        <ModernChrome eyebrow="Organic Social" title="Social Media Strategy & Competitor Audit" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
            {[
              { name: smo.competitor1Name || 'Local Competitor 1', handle: smo.competitor1Handle, img: smo.competitor1Img, notes: smo.competitor1Notes },
              { name: smo.competitor2Name || 'Local Competitor 2', handle: smo.competitor2Handle, img: smo.competitor2Img, notes: smo.competitor2Notes },
            ].map((cp, idx) => (
              <div key={idx} style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 12 }}>
                <div style={{ fontWeight: 800, color: T.primary, marginBottom: 8 }}>{cp.name} {cp.handle}</div>
                {cp.img && <img src={cp.img} alt={cp.name} style={{ maxHeight: 130, objectFit: 'contain', marginBottom: 8 }} />}
                <ul style={{ fontSize: 11.5, paddingLeft: 18, margin: 0, lineHeight: 1.55 }}>
                  {(cp.notes || []).map((n, j) => <li key={j}>{n}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </ModernChrome>
      );

    case 'smo-packages':
      return (
        <ModernChrome eyebrow="Social Retainers" title="Social Media Management Packages" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, flex: 1 }}>
            {[
              ['Package 1', smo.packagePrices.pkg1, 'Reels video editing, 1 monthly shoot, Ads Mgmt, 1v1 strategy'],
              ['Package 2', smo.packagePrices.pkg2, 'Package 1 + 3–4 weekly posts, graphics, portal & analytics'],
              ['Package 3', smo.packagePrices.pkg3, 'Package 2 + Influencers/UGC, ad-hoc shoots, TikTok/LinkedIn'],
              ['E-commerce', smo.packagePrices.ecom, 'Package 3 + 4–5 posts/wk, IG Shop, product shoots'],
            ].map(([title, price, desc]) => {
              const chosen = smo.chosenPackage === title;
              return (
                <div
                  key={title}
                  style={{
                    background: chosen ? T.primary : '#fff',
                    color: chosen ? '#fff' : T.text,
                    border: `2px solid ${chosen ? T.accent : T.border}`,
                    borderRadius: 10,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontWeight: 800, textAlign: 'center', color: chosen ? T.accent : T.primary }}>{chosen ? `${title} ★` : title}</div>
                  <div style={{ fontSize: 11, textAlign: 'center', opacity: 0.9 }}>{desc}</div>
                  <div style={{ background: chosen ? T.accent : T.secondary, color: '#fff', borderRadius: 999, padding: '6px 8px', textAlign: 'center', fontWeight: 800, fontSize: 11 }}>
                    {price}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: T.primary, marginTop: 8 }}>
            Setup Fee: {smo.setupFee} · Chosen Package: {smo.chosenPackage}
          </div>
        </ModernChrome>
      );

    case 'reporting-attribution':
      return (
        <ModernChrome eyebrow="Analytics & Attribution" title="Live Reporting, Call Tracking & Lead Capture" deck={deck} T={T}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 0.9fr', gap: 14, flex: 1 }}>
            <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 10, padding: 8, display: 'flex', alignItems: 'center' }}>
              <img src="/assets/sample-report.png" alt="Sample Report" style={{ width: '100%', maxHeight: 245, objectFit: 'contain' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              {[
                ['Looker Studio + GA4', '24/7 visibility into traffic, rankings & CPL.', T.secondary],
                ['Call Recording', 'Pinpoint which keyword or ad drove every phone call.', T.accent],
                ['24/7 Live Chat', 'Instant website lead capture & alerts.', T.secondary],
              ].map(([t, d, c]) => (
                <div key={t} style={{ background: '#fff', border: `1px solid ${T.border}`, borderLeft: `5px solid ${c}`, borderRadius: 8, padding: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 12.5, color: T.primary }}>{t}</div>
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 3 }}>{d}</div>
                </div>
              ))}
            </div>
          </div>
        </ModernChrome>
      );

    case 'investment-budget': {
      const total = (budget.rows || []).reduce((sum, r) => sum + parseMoney(r.investment), 0);
      return (
        <ModernChrome eyebrow="Investment Summary" title={`Recommended Monthly Budget (${budget.currency})`} deck={deck} T={T}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, background: '#fff' }}>
            <thead>
              <tr style={{ background: T.primary, color: '#fff' }}>
                <th style={{ padding: 8, textAlign: 'left' }}>Service / Campaign</th>
                <th style={{ padding: 8, textAlign: 'right' }}>Monthly ({budget.currency})</th>
              </tr>
            </thead>
            <tbody>
              {(budget.rows || []).map((r, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ padding: 7 }}>{r.campaign}</td>
                  <td style={{ padding: 7, textAlign: 'right', fontWeight: 700, color: T.primary }}>{r.investment}</td>
                </tr>
              ))}
              <tr style={{ background: T.secondary, color: '#fff', fontWeight: 800 }}>
                <td style={{ padding: 8 }}>Estimated Monthly Total (excl. GST)</td>
                <td style={{ padding: 8, textAlign: 'right' }}>${total.toLocaleString()} / mo</td>
              </tr>
            </tbody>
          </table>
          {budget.oneOffSetup && (
            <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: T.accent, marginTop: 8 }}>
              One-Off Setup: {budget.oneOffSetup}
            </div>
          )}
        </ModernChrome>
      );
    }

    case 'launch-contact':
      return (
        <div style={{ height: '100%', background: T.primary, color: '#fff', borderLeft: `10px solid ${T.accent}`, padding: 28, display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 20, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 14 }}>Next Steps &amp; Launch Timeline</div>
            {[
              ['01 Approve Scope', 'Confirm recommended channels & monthly budget.'],
              ['02 5-Day Creative Sign-Off', 'Review keywords, ad mockups & content within 5 business days.'],
              ['03 Go Live & Track ROI', 'Launch with full call, chat & GA4 attribution live.'],
            ].map(([t, d]) => (
              <div key={t} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                <div style={{ fontWeight: 800, color: T.accent, fontSize: 12.5 }}>{t}</div>
                <div style={{ fontSize: 11, color: '#e2e8f0' }}>{d}</div>
              </div>
            ))}
          </div>
          <div style={{ background: '#fff', color: T.primary, borderRadius: 12, padding: 22 }}>
            <img src="/assets/womm-logo-badge.png" alt="WoMM" style={{ width: 56, marginBottom: 8 }} />
            <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 10 }}>Let&apos;s Grow Together</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.7 }}>
              <div><strong>Email:</strong> {agency.contactEmail}</div>
              <div><strong>Web:</strong> {agency.contactWebsite}</div>
              <div><strong>Phone:</strong> {agency.contactPhone}</div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
