export const THEMES = {
  'indigo-coral': {
    id: 'indigo-coral',
    name: 'Midnight Indigo & Coral',
    primary: '#0F172A',
    secondary: '#4F46E5',
    accent: '#F43F5E',
    surface: '#F8FAFC',
    card: '#FFFFFF',
    border: '#E2E8F0',
    text: '#0F172A',
    muted: '#64748B',
  },
  'teal-amber': {
    id: 'teal-amber',
    name: 'Deep Petrol & Amber',
    primary: '#0B2533',
    secondary: '#0D9488',
    accent: '#F59E0B',
    surface: '#F8FAFC',
    card: '#FFFFFF',
    border: '#CBD5E1',
    text: '#0F172A',
    muted: '#475569',
  },
  'obsidian-cyan': {
    id: 'obsidian-cyan',
    name: 'Obsidian & Electric Cyan',
    primary: '#09090B',
    secondary: '#0284C7',
    accent: '#06B6D4',
    surface: '#F1F5F9',
    card: '#FFFFFF',
    border: '#CBD5E1',
    text: '#111827',
    muted: '#64748B',
  },
  'emerald-gold': {
    id: 'emerald-gold',
    name: 'Executive Emerald & Gold',
    primary: '#064E3B',
    secondary: '#059669',
    accent: '#D97706',
    surface: '#F9FAFB',
    card: '#FFFFFF',
    border: '#D1D5DB',
    text: '#111827',
    muted: '#4B5563',
  },
};

export function getTheme(themeId) {
  return THEMES[themeId] || THEMES['indigo-coral'];
}

export function createDefaultDeckState() {
  return {
    id: '',
    updatedAt: new Date().toISOString(),
    themeId: 'indigo-coral',
    hiddenSlides: [],
    client: {
      name: '',
      website: '',
      industry: '',
      location: '',
      phone: '',
      email: '',
      tagline: '',
      services: [],
      socials: { facebook: '', instagram: '', linkedin: '', youtube: '' },
      logoDataUrl: '',
      heroImageDataUrl: '',
      desktopScreenshot: '',
      mobileScreenshot: '',
    },
    agency: {
      agencyName: 'Word of Mouse Marketing',
      shortName: 'WoMM',
      copyrightYear: '2026',
      contactEmail: 'info@wommarketing.com.au',
      contactWebsite: 'www.wordofmousemarketing.com.au',
      contactPhone: '1800 510 704',
      includePartnership: false,
      partnerName: 'Strategic Partner',
      partnerDescription:
        'Working together to help clients attract high-intent customers across search, social, and AI-driven discovery.',
      partnerLogoDataUrl: '',
    },
    modules: {
      intro: true,
      seo: true,
      googleAds: true,
      facebookAds: true,
      linkedinAds: false,
      smo: true,
      reportingAndTools: true,
      closing: true,
    },
    seoAudit: {
      ahrefsOverviewImg: '',
      ahrefsSiteAuditImg: '',
      ahrefsTechIssuesImg: '',
      ahrefsCompetitorsImg: '',
      gmbProfileImg: '',

      domainRating: '—',
      urlRating: '—',
      organicKeywords: '—',
      organicTraffic: '—',
      referringDomains: '—',
      backlinksCount: '—',
      healthScore: '85',
      crawledUrls: '35',
      issuesErrors: '0',
      issuesWarnings: '0',
      competitors: [],
      topTechIssues: [],

      mobileScore: 65,
      mobileAccessibility: 92,
      mobileBestPractices: 92,
      mobileSeo: 88,
      mobileFcp: '—',
      mobileLcp: '—',
      mobileTbt: '—',
      mobileCls: '—',
      mobileSpeedIndex: '—',

      desktopScore: 84,
      desktopAccessibility: 94,
      desktopBestPractices: 92,
      desktopSeo: 90,
      desktopFcp: '—',
      desktopLcp: '—',
      desktopTbt: '—',
      desktopCls: '—',
      desktopSpeedIndex: '—',

      brokenLinksScanned: 0,
      brokenLinksOk: 0,
      brokenLinksFailed: 0,
      brokenLinksList: [],

      geoScore: 45,
      geoBreakdown: [
        { label: 'Citation Readiness', score: 35, note: 'Run website scan to audit verifiable claims & citations.' },
        { label: 'Answer Alignment', score: 40, note: 'Add Q&A and FAQ content tailored to customer questions.' },
        { label: 'Knowledge Graph Optimization', score: 45, note: 'Implement LocalBusiness, Service & FAQ Schema.org markup.' },
        { label: 'Content Authority', score: 50, note: 'Expand topical depth across core service pages.' },
        { label: 'Technical Optimization', score: 55, note: 'Ensure robots.txt, sitemap.xml, and llms.txt are active.' },
        { label: 'Competitive Positioning', score: 45, note: 'Highlight local proof points and differentiators.' },
      ],

      gmbName: '',
      gmbRating: '—',
      gmbReviewCount: '—',
      gmbCategory: '',
      gmbAddress: '',
      gmbImprovements: [
        'Consistent 5-star Google reviews & responses',
        'Higher visibility for non-branded local searches',
        'Complete service catalogue & business attributes',
        'Weekly Google Business Profile updates & posts',
      ],

      recommendedSeoTier: 'Advanced',
      customSeoPrice: '$1,500 / mo',
    },
    ads: {
      searchQuery: '',
      searchHeadline: '',
      searchDescription: '',
      displayAudienceText: '',
      displayBannerHeadline: '',
      fbPrimaryText: '',
      fbHeadline: '',
      fbDescription: '',
      fbCta: 'Contact Us',
      linkedinImageText: '',
      linkedinVideoText: '',
      linkedinHeadline: '',
    },
    smo: {
      competitor1Name: '',
      competitor1Handle: '',
      competitor1Img: '',
      competitor1Notes: [
        'Consistent visual brand identity & story highlights',
        'Local market insights and educational carousel posts',
      ],
      competitor2Name: '',
      competitor2Handle: '',
      competitor2Img: '',
      competitor2Notes: [
        'Short-form Reels & video storytelling for higher organic reach',
        'Active community engagement & customer proof',
      ],
      chosenPackage: 'Package 2',
      packagePrices: {
        pkg1: '$300 / wk',
        pkg2: '$380 / wk',
        pkg3: '$480 / wk',
        ecom: '$750 / wk',
      },
      setupFee: '$500 exc GST',
    },
    budget: {
      currency: 'AUD',
      rows: [
        { campaign: 'SEO & GEO Growth Campaign', investment: '$1,500' },
        { campaign: 'Google Ads Management', investment: '$750' },
        { campaign: 'Google Ads Media Spend (Paid to Google)', investment: '$1,500' },
        { campaign: 'Meta Ads Management & Creative', investment: '$750' },
        { campaign: 'Meta Ads Media Spend (Paid to Meta)', investment: '$1,000' },
        { campaign: 'Organic Social Media Management', investment: '$650' },
      ],
      oneOffSetup: '$500 (One-off account, tracking & strategy setup)',
      footnote:
        'All prices exclude GST. Media spend budgets are paid directly to ad platforms and remain 100% under client ownership.',
    },
  };
}

export function getAllCatalogSlides(deck) {
  const slides = [];
  const push = (id, section, title) => slides.push({ id, section, title });

  if (deck.modules.intro) {
    push('cover', 'Intro', 'Executive Cover');
    push('agency-track-record', 'Intro', 'Who We Are & Proven Impact');
    push('why-us', 'Intro', 'Why Partner With Us');
    if (deck.agency.includePartnership) push('partnership', 'Intro', 'Strategic Partnership');
  }

  if (deck.modules.seo) {
    push('audit-section', 'Audit & SEO', 'Digital Audit & Opportunity');
    push('audit-snapshot', 'Audit & SEO', 'Organic & Technical Audit');
    push('competitors-landscape', 'Audit & SEO', 'Competitor Landscape');
    push('speed-ux', 'Audit & SEO', 'Mobile & Desktop Speed + Core Web Vitals');
    push('geo-readiness', 'Audit & SEO', 'AI Search Readiness (GEO) & Action Plan');
    push('local-gbp', 'Audit & SEO', 'Local Visibility & Google Business Profile');
    push('seo-roadmap-pricing', 'Audit & SEO', 'SEO Roadmap & Program Options');
  }

  if (deck.modules.googleAds) {
    push('google-search-display', 'Google Ads', 'Google Search & Display Strategy');
    push('google-display-synergy', 'Google Ads', 'Display Placement & Search Synergy');
  }

  if (deck.modules.facebookAds) {
    push('meta-ads-strategy', 'Meta Ads', 'Meta (FB & IG) Funnel Strategy');
    push('meta-ads-preview', 'Meta Ads', 'Live Meta Ad Creative Preview');
  }

  if (deck.modules.linkedinAds) {
    push('linkedin-ads', 'LinkedIn Ads', 'LinkedIn B2B Strategy & Ad Preview');
  }

  if (deck.modules.smo) {
    push('smo-competitors', 'Social Media', 'Social Strategy & Competitor Audit');
    push('smo-packages', 'Social Media', 'Social Media Retainer Packages');
  }

  if (deck.modules.reportingAndTools) {
    push('reporting-attribution', 'Reporting', 'Live Reporting & Lead Attribution');
  }

  if (deck.modules.closing) {
    push('investment-budget', 'Investment', 'Recommended Monthly Investment');
    push('launch-contact', 'Next Steps', "90-Day Launch Plan & Let's Talk");
  }

  return slides;
}

export function getActiveSlides(deck) {
  const hidden = new Set(deck.hiddenSlides || []);
  return getAllCatalogSlides(deck).filter((s) => !hidden.has(s.id));
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
