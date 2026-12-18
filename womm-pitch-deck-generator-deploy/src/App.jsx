import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  KeyRound,
  Layers,
  Palette,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createDefaultDeckState,
  fileToDataUrl,
  getActiveSlides,
  getAllCatalogSlides,
  THEMES,
} from './deckDefaults';
import SlidePreview from './components/SlidePreview';

function ImageUploader({ label, value, onChange }) {
  return (
    <div className="upload-box">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
        {value ? (
          <img src={value} alt={label} style={{ width: 42, height: 28, objectFit: 'cover', borderRadius: 4, border: '1px solid #cbd5e1' }} />
        ) : (
          <div style={{ width: 42, height: 28, background: '#e2e8f0', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#64748b' }}>
            None
          </div>
        )}
        <span style={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        <label className="btn btn-outline" style={{ padding: '4px 8px', fontSize: 11 }}>
          <Upload size={12} /> Upload
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) onChange(await fileToDataUrl(file));
              e.target.value = '';
            }}
          />
        </label>
        {value && (
          <button type="button" className="btn btn-outline" style={{ padding: '4px 8px', fontSize: 11, color: '#dc2626' }} onClick={() => onChange('')}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [deck, setDeck] = useState(() => createDefaultDeckState());
  const [savedClients, setSavedClients] = useState([]);
  const [tab, setTab] = useState('client');
  const [slideIdx, setSlideIdx] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [sourcesInfo, setSourcesInfo] = useState(null);
  const [warnings, setWarnings] = useState([]);

  // Stored locally in browser so user only enters API keys once
  const [apiKeys, setApiKeys] = useState(() => ({
    serperApiKey: localStorage.getItem('womm_serper_key') || '',
    dataForSeoLogin: localStorage.getItem('womm_dfs_login') || '',
    dataForSeoPassword: localStorage.getItem('womm_dfs_pass') || '',
    psiApiKey: localStorage.getItem('womm_psi_key') || '',
    googlePlacesApiKey: localStorage.getItem('womm_places_key') || '',
    geminiApiKey: localStorage.getItem('womm_gemini_key') || '',
  }));

  const catalogSlides = useMemo(() => getAllCatalogSlides(deck), [deck]);
  const activeSlides = useMemo(() => getActiveSlides(deck), [deck]);
  const currentSlide = activeSlides[Math.min(slideIdx, Math.max(0, activeSlides.length - 1))];

  useEffect(() => {
    if (slideIdx >= activeSlides.length && activeSlides.length > 0) {
      setSlideIdx(activeSlides.length - 1);
    }
  }, [activeSlides.length, slideIdx]);

  async function refreshClients() {
    try {
      const res = await fetch('/api/clients');
      if (res.ok) setSavedClients(await res.json());
    } catch {}
  }

  useEffect(() => {
    refreshClients();
  }, []);

  const updateSection = (section, patch) => {
    setDeck((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...patch },
    }));
  };

  const updateApiKey = (k, val) => {
    setApiKeys((prev) => ({ ...prev, [k]: val }));
    const storageMap = {
      serperApiKey: 'womm_serper_key',
      dataForSeoLogin: 'womm_dfs_login',
      dataForSeoPassword: 'womm_dfs_pass',
      psiApiKey: 'womm_psi_key',
      googlePlacesApiKey: 'womm_places_key',
      geminiApiKey: 'womm_gemini_key',
    };
    localStorage.setItem(storageMap[k], val);
  };

  async function handleAnalyze() {
    if (!deck.client.website.trim()) {
      setWarnings(['Please enter a Client Website URL first.']);
      return;
    }
    setAnalyzing(true);
    setStatusMsg('Rendering website, discovering real competitors, scanning links & measuring speed...');
    setWarnings([]);
    setSourcesInfo(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          website: deck.client.website,
          clientName: deck.client.name,
          industry: deck.client.industry,
          location: deck.client.location,
          phone: deck.client.phone,
          email: deck.client.email,
          ...apiKeys,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');

      const ex = data.extracted;
      setDeck((prev) => ({
        ...prev,
        client: {
          ...prev.client,
          ...ex.client,
          logoDataUrl: ex.client.logoDataUrl || prev.client.logoDataUrl,
          heroImageDataUrl: ex.client.heroImageDataUrl || prev.client.heroImageDataUrl,
        },
        seoAudit: {
          ...prev.seoAudit,
          ...ex.seoAudit,
        },
        ads: {
          ...prev.ads,
          ...ex.ads,
        },
        smo: {
          ...prev.smo,
          ...ex.smo,
        },
      }));
      setSourcesInfo(data.sources || null);
      setWarnings(data.warnings || []);
      setStatusMsg(`Fetched live data & personalised deck for ${ex.client.name}!`);
    } catch (err) {
      setWarnings([err.message]);
      setStatusMsg('');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveClient() {
    setSaving(true);
    try {
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deck),
      });
      const saved = await res.json();
      if (!res.ok) throw new Error(saved.error || 'Save failed');
      setDeck(saved);
      await refreshClients();
      setStatusMsg(`Saved client preset: ${saved.client.name || saved.client.website}`);
    } catch (err) {
      setWarnings([err.message]);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClient() {
    if (!deck.id) return;
    await fetch(`/api/clients/${deck.id}`, { method: 'DELETE' });
    setDeck(createDefaultDeckState());
    await refreshClients();
    setStatusMsg('Deleted saved client.');
  }

  async function downloadEndpoint(endpoint, filenameSuffix, setBusy) {
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deck),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (deck.client.name || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '_');
      a.href = url;
      a.download = `${safeName}${filenameSuffix}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMsg(`Exported ${safeName}${filenameSuffix} (${activeSlides.length} slides)!`);
    } catch (err) {
      setWarnings([err.message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <img src="/assets/womm-logo-badge.png" alt="WoMM" />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>WoMM Pitch Deck Studio</div>
            <div style={{ fontSize: 11, color: '#cbd5e1' }}>
              Modern Executive Builder · {activeSlides.length} curated slides · Live APIs + Interactive Deck
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <select
            value={deck.themeId || 'indigo-coral'}
            onChange={(e) => setDeck((p) => ({ ...p, themeId: e.target.value }))}
            title="Deck Color Theme"
            style={{
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.25)',
              background: '#0f2e3d',
              color: '#fff',
              fontSize: 12.5,
            }}
          >
            {Object.values(THEMES).map((t) => (
              <option key={t.id} value={t.id}>
                Theme: {t.name}
              </option>
            ))}
          </select>

          <select
            value={deck.id || ''}
            onChange={(e) => {
              const id = e.target.value;
              if (!id) {
                setDeck(createDefaultDeckState());
                return;
              }
              const found = savedClients.find((c) => c.id === id);
              if (found) {
                setDeck({ ...createDefaultDeckState(), ...found.deck });
                setSlideIdx(0);
              }
            }}
            style={{
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.25)',
              background: '#0f2e3d',
              color: '#fff',
              fontSize: 12.5,
            }}
          >
            <option value="">Saved Clients ({savedClients.length})</option>
            {savedClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setDeck(createDefaultDeckState());
              setSourcesInfo(null);
              setWarnings([]);
              setStatusMsg('Started fresh client deck.');
            }}
          >
            <Plus size={14} /> New
          </button>

          <button type="button" className="btn btn-ghost" onClick={handleSaveClient} disabled={saving}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save'}
          </button>

          {deck.id && (
            <button type="button" className="btn btn-ghost" onClick={handleDeleteClient} title="Delete">
              <Trash2 size={14} />
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => downloadEndpoint('/api/export-html', '_Interactive_Pitch_Deck.html', setExportingHtml)}
            disabled={exportingHtml}
          >
            <Play size={14} /> {exportingHtml ? 'Building...' : 'Interactive .HTML'}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadEndpoint('/api/export-pptx', '_Pitch_Deck.pptx', setExportingPptx)}
            disabled={exportingPptx}
          >
            <Download size={15} /> {exportingPptx ? 'Exporting...' : 'Export .PPTX'}
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar-pane">
          <div className="tabs">
            {[
              ['client', '1. Client & APIs'],
              ['modules', '2. Theme & Slides'],
              ['seo', '3. SEO & Competitors'],
              ['ads', '4. Ads & Social'],
              ['budget', '5. Budget'],
            ].map(([id, label]) => (
              <button key={id} type="button" className={`tab-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          <div className="form-scroll">
            {statusMsg && (
              <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', padding: '8px 12px', borderRadius: 8, fontSize: 12, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={15} /> {statusMsg}
              </div>
            )}

            {sourcesInfo && (
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '8px 12px', borderRadius: 8, fontSize: 11.5, marginBottom: 10 }}>
                <strong>Data Sources Used:</strong>
                <div>• Competitors: {sourcesInfo.competitors}</div>
                <div>• Google Business Profile: {sourcesInfo.gbp}</div>
                <div>• SEO Metrics: {sourcesInfo.seoMetrics}</div>
                <div>• Speed Audit: {sourcesInfo.speed}</div>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="alert-warn">
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <AlertTriangle size={14} /> Notes
                </div>
                {warnings.map((w, i) => <div key={i}>• {w}</div>)}
              </div>
            )}

            {/* TAB 1: CLIENT & API INTEGRATIONS */}
            {tab === 'client' && (
              <>
                <div className="card">
                  <div className="card-title">
                    <span><Globe size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Client Website &amp; Auto-Analyze</span>
                  </div>
                  <div className="field">
                    <label>Client Website URL *</label>
                    <input
                      value={deck.client.website}
                      placeholder="https://www.clientwebsite.com.au"
                      onChange={(e) => updateSection('client', { website: e.target.value })}
                    />
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label>Business Name (auto if blank)</label>
                      <input value={deck.client.name} placeholder="Auto-detected from site" onChange={(e) => updateSection('client', { name: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Industry / Niche (auto if blank)</label>
                      <input value={deck.client.industry} placeholder="e.g. Dental Clinic, Plumbing" onChange={(e) => updateSection('client', { industry: e.target.value })} />
                    </div>
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label>City / Suburb (for local competitors)</label>
                      <input value={deck.client.location} placeholder="e.g. Parramatta, NSW" onChange={(e) => updateSection('client', { location: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Phone (auto if blank)</label>
                      <input value={deck.client.phone} placeholder="Auto-detected" onChange={(e) => updateSection('client', { phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Value Proposition / Tagline (auto if blank)</label>
                    <textarea rows={2} value={deck.client.tagline} placeholder="Auto-extracted from site metadata" onChange={(e) => updateSection('client', { tagline: e.target.value })} />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={handleAnalyze}
                    disabled={analyzing}
                  >
                    <Sparkles size={15} />
                    {analyzing ? 'Fetching Real Site Data, Competitors & Screenshots...' : 'Auto-Analyze Website & Fetch Competitors'}
                  </button>
                </div>

                <div className="card">
                  <div className="card-title">
                    <span><KeyRound size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Pro Data APIs (Saved Locally in Browser)</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 10 }}>
                    Connect these APIs for 100% live Google Search competitors, Google Maps GBP reviews, DataForSEO rankings/DR, and official Lighthouse speeds:
                  </div>
                  <div className="field-grid">
                    <div className="field">
                      <label>Serper.dev API Key (Google SERP + Maps)</label>
                      <input type="password" value={apiKeys.serperApiKey} placeholder="serper.dev (2,500 free queries)" onChange={(e) => updateApiKey('serperApiKey', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Google PageSpeed API Key</label>
                      <input type="password" value={apiKeys.psiApiKey} placeholder="Free Google Cloud PSI key" onChange={(e) => updateApiKey('psiApiKey', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>DataForSEO Login</label>
                      <input value={apiKeys.dataForSeoLogin} placeholder="DataForSEO email" onChange={(e) => updateApiKey('dataForSeoLogin', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>DataForSEO API Password</label>
                      <input type="password" value={apiKeys.dataForSeoPassword} placeholder="API password" onChange={(e) => updateApiKey('dataForSeoPassword', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Google Places API Key (optional)</label>
                      <input type="password" value={apiKeys.googlePlacesApiKey} placeholder="Fallback GBP lookup" onChange={(e) => updateApiKey('googlePlacesApiKey', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Gemini API Key (AI Copywriter)</label>
                      <input type="password" value={apiKeys.geminiApiKey} placeholder="Tailored ad & GEO copy" onChange={(e) => updateApiKey('geminiApiKey', e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="card-title">Brand Assets &amp; Screenshots</div>
                  <ImageUploader label="Client Logo" value={deck.client.logoDataUrl} onChange={(v) => updateSection('client', { logoDataUrl: v })} />
                  <ImageUploader label="Ad Creative / Hero Image" value={deck.client.heroImageDataUrl} onChange={(v) => updateSection('client', { heroImageDataUrl: v })} />
                  <ImageUploader label="Desktop Website Screenshot" value={deck.client.desktopScreenshot} onChange={(v) => updateSection('client', { desktopScreenshot: v })} />
                  <ImageUploader label="Mobile Website Screenshot" value={deck.client.mobileScreenshot} onChange={(v) => updateSection('client', { mobileScreenshot: v })} />
                </div>
              </>
            )}

            {/* TAB 2: THEME, MODULES & SLIDE PRUNING */}
            {tab === 'modules' && (
              <>
                <div className="card">
                  <div className="card-title">
                    <span><Palette size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Color Palette</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {Object.values(THEMES).map((t) => {
                      const active = deck.themeId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDeck((p) => ({ ...p, themeId: t.id }))}
                          style={{
                            padding: 10,
                            borderRadius: 8,
                            border: active ? `2px solid ${t.accent}` : '1px solid #cbd5e1',
                            background: active ? '#f8fafc' : '#fff',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                            <span style={{ width: 16, height: 16, borderRadius: 4, background: t.primary }} />
                            <span style={{ width: 16, height: 16, borderRadius: 4, background: t.secondary }} />
                            <span style={{ width: 16, height: 16, borderRadius: 4, background: t.accent }} />
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{t.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="card">
                  <div className="card-title">
                    <span><Layers size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Service Modules</span>
                    <span className="badge" style={{ background: '#e0f2fe', color: '#0369a1' }}>{activeSlides.length} Slides</span>
                  </div>
                  {[
                    ['intro', 'Executive Intro & Track Record'],
                    ['seo', 'Digital Audit, Speed, GEO, GBP & SEO'],
                    ['googleAds', 'Google Search & Display Strategy'],
                    ['facebookAds', 'Meta (Facebook & Instagram) Ads'],
                    ['linkedinAds', 'LinkedIn B2B Ads'],
                    ['smo', 'Social Media Strategy & Packages'],
                    ['reportingAndTools', 'Live Reporting & Call/Chat Attribution'],
                    ['closing', 'Investment Summary & Launch Plan'],
                  ].map(([k, title]) => (
                    <label key={k} className="toggle-row">
                      <span style={{ fontWeight: 600, fontSize: 12.5 }}>{title}</span>
                      <input type="checkbox" checked={deck.modules[k]} onChange={(e) => updateSection('modules', { [k]: e.target.checked })} />
                    </label>
                  ))}
                  <label className="toggle-row">
                    <span style={{ fontWeight: 600, fontSize: 12.5 }}>Include Partnership Slide</span>
                    <input type="checkbox" checked={deck.agency.includePartnership} onChange={(e) => updateSection('agency', { includePartnership: e.target.checked })} />
                  </label>
                </div>

                <div className="card">
                  <div className="card-title">Include / Hide Individual Slides</div>
                  {catalogSlides.map((s) => {
                    const isHidden = (deck.hiddenSlides || []).includes(s.id);
                    return (
                      <label key={s.id} className="toggle-row" style={{ padding: '6px 10px' }}>
                        <span style={{ fontSize: 12 }}><strong>{s.section}:</strong> {s.title}</span>
                        <input
                          type="checkbox"
                          checked={!isHidden}
                          onChange={(e) => {
                            const show = e.target.checked;
                            setDeck((prev) => ({
                              ...prev,
                              hiddenSlides: show
                                ? (prev.hiddenSlides || []).filter((id) => id !== s.id)
                                : [...new Set([...(prev.hiddenSlides || []), s.id])],
                            }));
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB 3: SEO, COMPETITORS & GBP */}
            {tab === 'seo' && (
              <>
                <div className="card">
                  <div className="card-title">
                    <span>Competitors ({deck.seoAudit.competitors.length})</span>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '4px 8px', fontSize: 11 }}
                      onClick={() => updateSection('seoAudit', { competitors: [...deck.seoAudit.competitors, { domain: '', name: '', dr: '—', keywords: '—', traffic: '—' }] })}
                    >
                      <Plus size={12} /> Add Competitor
                    </button>
                  </div>
                  {deck.seoAudit.competitors.map((cp, idx) => (
                    <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 8, marginBottom: 8 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginBottom: 6 }}>
                        <input
                          placeholder="Competitor Name"
                          value={cp.name || ''}
                          onChange={(e) => {
                            const next = [...deck.seoAudit.competitors];
                            next[idx] = { ...next[idx], name: e.target.value };
                            updateSection('seoAudit', { competitors: next });
                          }}
                          style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12 }}
                        />
                        <input
                          placeholder="competitor.com.au"
                          value={cp.domain || ''}
                          onChange={(e) => {
                            const next = [...deck.seoAudit.competitors];
                            next[idx] = { ...next[idx], domain: e.target.value };
                            updateSection('seoAudit', { competitors: next });
                          }}
                          style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12 }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '4px 8px', color: '#dc2626' }}
                          onClick={() => updateSection('seoAudit', { competitors: deck.seoAudit.competitors.filter((_, j) => j !== idx) })}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                        {['dr', 'keywords', 'traffic'].map((f) => (
                          <input
                            key={f}
                            placeholder={f.toUpperCase()}
                            value={cp[f] || ''}
                            onChange={(e) => {
                              const next = [...deck.seoAudit.competitors];
                              next[idx] = { ...next[idx], [f]: e.target.value };
                              updateSection('seoAudit', { competitors: next });
                            }}
                            style={{ padding: 5, border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 11.5 }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="card">
                  <div className="card-title">Domain Authority, Speed &amp; GEO Scores</div>
                  <div className="field-grid">
                    <div className="field"><label>Domain Rating (DR)</label><input value={deck.seoAudit.domainRating} onChange={(e) => updateSection('seoAudit', { domainRating: e.target.value })} /></div>
                    <div className="field"><label>Organic Keywords</label><input value={deck.seoAudit.organicKeywords} onChange={(e) => updateSection('seoAudit', { organicKeywords: e.target.value })} /></div>
                    <div className="field"><label>Est. Monthly Traffic</label><input value={deck.seoAudit.organicTraffic} onChange={(e) => updateSection('seoAudit', { organicTraffic: e.target.value })} /></div>
                    <div className="field"><label>Backlinks</label><input value={deck.seoAudit.backlinksCount} onChange={(e) => updateSection('seoAudit', { backlinksCount: e.target.value })} /></div>
                    <div className="field"><label>Mobile Speed Score</label><input type="number" value={deck.seoAudit.mobileScore} onChange={(e) => updateSection('seoAudit', { mobileScore: Number(e.target.value) })} /></div>
                    <div className="field"><label>Desktop Speed Score</label><input type="number" value={deck.seoAudit.desktopScore} onChange={(e) => updateSection('seoAudit', { desktopScore: Number(e.target.value) })} /></div>
                    <div className="field"><label>GEO / AI Score (%)</label><input type="number" value={deck.seoAudit.geoScore} onChange={(e) => updateSection('seoAudit', { geoScore: Number(e.target.value) })} /></div>
                    <div className="field"><label>Site Health (%)</label><input value={deck.seoAudit.healthScore} onChange={(e) => updateSection('seoAudit', { healthScore: e.target.value })} /></div>
                  </div>
                </div>

                <div className="card">
                  <div className="card-title">Google Business Profile &amp; Optional Screenshots</div>
                  <div className="field-grid">
                    <div className="field"><label>GBP Name</label><input value={deck.seoAudit.gmbName} onChange={(e) => updateSection('seoAudit', { gmbName: e.target.value })} /></div>
                    <div className="field"><label>Rating / Reviews</label><input value={deck.seoAudit.gmbRating} onChange={(e) => updateSection('seoAudit', { gmbRating: e.target.value })} /></div>
                    <div className="field"><label>Review Count</label><input value={deck.seoAudit.gmbReviewCount} onChange={(e) => updateSection('seoAudit', { gmbReviewCount: e.target.value })} /></div>
                    <div className="field"><label>GBP Address</label><input value={deck.seoAudit.gmbAddress} onChange={(e) => updateSection('seoAudit', { gmbAddress: e.target.value })} /></div>
                  </div>
                  <ImageUploader label="Ahrefs Overview Screenshot (optional)" value={deck.seoAudit.ahrefsOverviewImg} onChange={(v) => updateSection('seoAudit', { ahrefsOverviewImg: v })} />
                  <ImageUploader label="Competitors Screenshot (optional)" value={deck.seoAudit.ahrefsCompetitorsImg} onChange={(v) => updateSection('seoAudit', { ahrefsCompetitorsImg: v })} />
                  <ImageUploader label="GBP Profile Screenshot (optional)" value={deck.seoAudit.gmbProfileImg} onChange={(v) => updateSection('seoAudit', { gmbProfileImg: v })} />
                </div>
              </>
            )}

            {/* TAB 4: ADS & SOCIAL */}
            {tab === 'ads' && (
              <>
                <div className="card">
                  <div className="card-title">Google Search &amp; Display Mockups</div>
                  <div className="field"><label>Search Keyword Query</label><input value={deck.ads.searchQuery} onChange={(e) => updateSection('ads', { searchQuery: e.target.value })} /></div>
                  <div className="field"><label>Search Ad Headline</label><input value={deck.ads.searchHeadline} onChange={(e) => updateSection('ads', { searchHeadline: e.target.value })} /></div>
                  <div className="field"><label>Search Ad Description</label><textarea rows={2} value={deck.ads.searchDescription} onChange={(e) => updateSection('ads', { searchDescription: e.target.value })} /></div>
                  <div className="field"><label>Display Banner Headline</label><input value={deck.ads.displayBannerHeadline} onChange={(e) => updateSection('ads', { displayBannerHeadline: e.target.value })} /></div>
                  <div className="field"><label>Display Audience Copy</label><textarea rows={2} value={deck.ads.displayAudienceText} onChange={(e) => updateSection('ads', { displayAudienceText: e.target.value })} /></div>
                </div>

                <div className="card">
                  <div className="card-title">Meta &amp; LinkedIn Ad Copy</div>
                  <div className="field"><label>FB/IG Primary Text</label><textarea rows={2} value={deck.ads.fbPrimaryText} onChange={(e) => updateSection('ads', { fbPrimaryText: e.target.value })} /></div>
                  <div className="field-grid">
                    <div className="field"><label>FB Headline</label><input value={deck.ads.fbHeadline} onChange={(e) => updateSection('ads', { fbHeadline: e.target.value })} /></div>
                    <div className="field"><label>CTA Button</label><input value={deck.ads.fbCta} onChange={(e) => updateSection('ads', { fbCta: e.target.value })} /></div>
                  </div>
                  <div className="field"><label>LinkedIn Image Ad Copy</label><textarea rows={2} value={deck.ads.linkedinImageText} onChange={(e) => updateSection('ads', { linkedinImageText: e.target.value })} /></div>
                </div>

                <div className="card">
                  <div className="card-title">Social Competitors &amp; Package</div>
                  <div className="field-grid">
                    <div className="field"><label>Social Competitor 1</label><input value={deck.smo.competitor1Name} onChange={(e) => updateSection('smo', { competitor1Name: e.target.value })} /></div>
                    <div className="field"><label>Social Competitor 2</label><input value={deck.smo.competitor2Name} onChange={(e) => updateSection('smo', { competitor2Name: e.target.value })} /></div>
                  </div>
                  <ImageUploader label="Competitor 1 IG Screenshot" value={deck.smo.competitor1Img} onChange={(v) => updateSection('smo', { competitor1Img: v })} />
                  <ImageUploader label="Competitor 2 IG Screenshot" value={deck.smo.competitor2Img} onChange={(v) => updateSection('smo', { competitor2Img: v })} />
                  <div className="field-grid">
                    <div className="field">
                      <label>Chosen Social Package</label>
                      <select value={deck.smo.chosenPackage} onChange={(e) => updateSection('smo', { chosenPackage: e.target.value })}>
                        <option>Package 1</option>
                        <option>Package 2</option>
                        <option>Package 3</option>
                        <option>E-commerce</option>
                      </select>
                    </div>
                    <div className="field"><label>Setup Fee</label><input value={deck.smo.setupFee} onChange={(e) => updateSection('smo', { setupFee: e.target.value })} /></div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 5: BUDGET */}
            {tab === 'budget' && (
              <div className="card">
                <div className="card-title">
                  <span>Monthly Investment Table</span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 8px', fontSize: 11 }}
                    onClick={() => updateSection('budget', { rows: [...deck.budget.rows, { campaign: 'New Service Item', investment: '$500' }] })}
                  >
                    <Plus size={12} /> Add Row
                  </button>
                </div>
                <div className="field-grid">
                  <div className="field"><label>Currency</label><input value={deck.budget.currency} onChange={(e) => updateSection('budget', { currency: e.target.value })} /></div>
                  <div className="field"><label>One-off Setup Note</label><input value={deck.budget.oneOffSetup} onChange={(e) => updateSection('budget', { oneOffSetup: e.target.value })} /></div>
                </div>
                {deck.budget.rows.map((row, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.9fr auto', gap: 6, marginBottom: 8, alignItems: 'center' }}>
                    <input
                      value={row.campaign}
                      onChange={(e) => {
                        const next = [...deck.budget.rows];
                        next[idx] = { ...next[idx], campaign: e.target.value };
                        updateSection('budget', { rows: next });
                      }}
                      style={{ padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12 }}
                    />
                    <input
                      value={row.investment}
                      onChange={(e) => {
                        const next = [...deck.budget.rows];
                        next[idx] = { ...next[idx], investment: e.target.value };
                        updateSection('budget', { rows: next });
                      }}
                      style={{ padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12 }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '6px 8px', color: '#dc2626' }}
                      onClick={() => updateSection('budget', { rows: deck.budget.rows.filter((_, j) => j !== idx) })}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <div className="field">
                  <label>Footnote</label>
                  <textarea rows={2} value={deck.budget.footnote} onChange={(e) => updateSection('budget', { footnote: e.target.value })} />
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="preview-pane">
          <div className="preview-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="badge" style={{ background: THEMES[deck.themeId]?.primary || '#0F172A', color: '#fff' }}>{currentSlide?.section}</span>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{currentSlide?.title}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" className="btn btn-outline" disabled={slideIdx <= 0} onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}>
                <ChevronLeft size={15} /> Prev
              </button>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                Slide {slideIdx + 1} / {activeSlides.length}
              </span>
              <button type="button" className="btn btn-outline" disabled={slideIdx >= activeSlides.length - 1} onClick={() => setSlideIdx((i) => Math.min(activeSlides.length - 1, i + 1))}>
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="preview-stage">
            <div className="slide-canvas">
              <SlidePreview slideMeta={currentSlide} deck={deck} />
            </div>
          </div>

          <div className="thumb-strip">
            {activeSlides.map((s, idx) => (
              <button key={s.id} type="button" className={`thumb-item ${idx === slideIdx ? 'active' : ''}`} onClick={() => setSlideIdx(idx)}>
                <div style={{ fontSize: 10, fontWeight: 700, color: THEMES[deck.themeId]?.accent || '#F43F5E' }}>
                  {idx + 1}. {s.section}
                </div>
                <div style={{ fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 120 }}>
                  {s.title}
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
