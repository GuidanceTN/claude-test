import { useState, useEffect, useCallback, useRef } from "react";

const CATEGORIES = [
  { id: "investment", label: "Foreign Investment", icon: "💰", color: "#F59E0B" },
  { id: "factory", label: "Factory / Expansion", icon: "🏭", color: "#10B981" },
  { id: "tech", label: "Tech Breakthrough", icon: "⚡", color: "#3B82F6" },
  { id: "leak", label: "Leak / Exposé", icon: "🔓", color: "#EF4444" },
  { id: "policy", label: "Policy / Regulation", icon: "📜", color: "#8B5CF6" },
  { id: "trade", label: "Trade / Tariff", icon: "🚢", color: "#06B6D4" },
];

const TN_RELEVANCE = {
  HIGH: { label: "HIGH", color: "#EF4444", bg: "rgba(239,68,68,0.15)" },
  MEDIUM: { label: "MEDIUM", color: "#F59E0B", bg: "rgba(245,158,11,0.15)" },
  LOW: { label: "LOW", color: "#6B7280", bg: "rgba(107,114,128,0.15)" },
};

const SEARCH_QUERIES = [
  "China foreign investment 2025 2026 new factory",
  "China technology breakthrough semiconductor AI 2025 2026",
  "China India investment opportunity manufacturing",
  "China Panama Papers leaks scandal corporate 2025 2026",
  "China industrial expansion EV battery solar 2025 2026",
  "China trade policy regulation foreign companies 2025 2026",
  "China factory establishment automotive chip 2025 2026",
  "Tamil Nadu India China investment manufacturing opportunity",
];

const SYSTEM_PROMPT = `You are a China investment intelligence analyst. Given web search results about China, extract and classify news items into a structured JSON array.
For EACH distinct news item found, create an entry with these fields:
- "title": concise headline (max 15 words)
- "summary": 2-3 sentence summary of the news
- "category": one of: "investment", "factory", "tech", "leak", "policy", "trade"
- "source": the publication/source name
- "date": approximate date (YYYY-MM-DD format, use best guess)
- "countries": array of countries involved
- "sector": industry sector (e.g., "Semiconductor", "EV/Battery", "Solar", "AI", "Manufacturing", "Finance", "Real Estate", etc.)
- "value_usd": estimated deal value in USD if mentioned (string like "$2.5B"), or null
- "tn_relevance": "HIGH" if directly relevant to Tamil Nadu industries (auto, electronics, textile, IT, pharma, renewable energy, EV, semiconductor, manufacturing), "MEDIUM" if indirectly relevant or applicable to Indian manufacturing states, "LOW" if minimal relevance
- "tn_relevance_reason": brief explanation of why this matters for Tamil Nadu / Guidance Tamil Nadu
- "impact_score": 1-10 rating of significance
Return ONLY a valid JSON array. No markdown, no backticks, no preamble. If no relevant items found, return [].`;

function Spinner() {
  return (
    <div style={{ display: "inline-block", width: 18, height: 18, border: "2px solid rgba(255,255,255,0.2)", borderTop: "2px solid #F59E0B", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: 10,
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      gap: 14,
      minWidth: 180,
      backdropFilter: "blur(10px)",
    }}>
      <div style={{ fontSize: 28 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color, fontFamily: "'DM Mono', monospace" }}>{value}</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 600 }}>{label}</div>
      </div>
    </div>
  );
}

function NewsCard({ item, index }) {
  const cat = CATEGORIES.find(c => c.id === item.category) || CATEGORIES[0];
  const rel = TN_RELEVANCE[item.tn_relevance] || TN_RELEVANCE.LOW;

  return (
    <div style={{
      background: "rgba(255,255,255,0.025)",
      border: "1px solid rgba(255,255,255,0.07)",
      borderLeft: `3px solid ${cat.color}`,
      borderRadius: 8,
      padding: "18px 22px",
      animation: `fadeSlideIn 0.4s ease ${index * 0.05}s both`,
      transition: "all 0.2s ease",
      cursor: "default",
    }}
      onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.025)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          <span style={{ fontSize: 16 }}>{cat.icon}</span>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#F0F0F0", lineHeight: 1.4, fontFamily: "'Instrument Serif', Georgia, serif" }}>{item.title}</h3>
        </div>
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          {item.value_usd && (
            <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: "rgba(245,158,11,0.15)", color: "#F59E0B", fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>{item.value_usd}</span>
          )}
          <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: `${cat.color}22`, color: cat.color, fontWeight: 600 }}>{cat.label}</span>
        </div>
      </div>

      <p style={{ margin: "0 0 12px", fontSize: 13, color: "rgba(255,255,255,0.55)", lineHeight: 1.6, fontFamily: "'IBM Plex Sans', sans-serif" }}>{item.summary}</p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginBottom: 10 }}>
        {item.countries?.map((c, i) => (
          <span key={i} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 3, background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{c}</span>
        ))}
        <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 3, background: "rgba(59,130,246,0.1)", color: "#60A5FA", fontWeight: 600 }}>{item.sector}</span>
        {item.date && <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>{item.date}</span>}
      </div>

      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "10px 12px", borderRadius: 6,
        background: rel.bg, border: `1px solid ${rel.color}22`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 9, fontWeight: 800, padding: "2px 6px", borderRadius: 3, background: rel.color, color: "#0A0A0F", letterSpacing: 1.2, textTransform: "uppercase" }}>TN: {rel.label}</span>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", fontFamily: "'IBM Plex Sans', sans-serif" }}>{item.tn_relevance_reason}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: 1 }}>Impact</span>
          <div style={{ display: "flex", gap: 2 }}>
            {[...Array(10)].map((_, i) => (
              <div key={i} style={{ width: 6, height: 14, borderRadius: 1.5, background: i < item.impact_score ? (item.impact_score >= 8 ? "#EF4444" : item.impact_score >= 5 ? "#F59E0B" : "#6B7280") : "rgba(255,255,255,0.06)" }} />
            ))}
          </div>
        </div>
      </div>

      {item.source && <div style={{ marginTop: 8, fontSize: 10, color: "rgba(255,255,255,0.25)", fontStyle: "italic" }}>Source: {item.source}</div>}
    </div>
  );
}

export default function ChinaDashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, query: "" });
  const [filter, setFilter] = useState("all");
  const [tnFilter, setTnFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [sortBy, setSortBy] = useState("impact");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);
  const abortRef = useRef(false);

  const fetchIntelligence = useCallback(async () => {
    setLoading(true);
    setError(null);
    setItems([]);
    abortRef.current = false;
    const allItems = [];
    const total = SEARCH_QUERIES.length;
    setProgress({ current: 0, total, query: "" });

    for (let i = 0; i < SEARCH_QUERIES.length; i++) {
      if (abortRef.current) break;
      const query = SEARCH_QUERIES[i];
      setProgress({ current: i + 1, total, query });

      try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 4000,
            system: SYSTEM_PROMPT,
            messages: [{ role: "user", content: `Search the web and find recent China-related intelligence for this query: "${query}". Extract ALL distinct news items you find. Return JSON array only.` }],
            tools: [{ type: "web_search_20250305", name: "web_search" }],
          }),
        });

        const data = await res.json();
        if (data.error) {
          console.error("API error:", data.error);
          continue;
        }

        const textBlocks = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
        const cleaned = textBlocks.replace(/```json|```/g, "").trim();

        const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          try {
            const parsed = JSON.parse(arrayMatch[0]);
            if (Array.isArray(parsed)) {
              const newItems = parsed.filter(newItem => {
                const titleLower = (newItem.title || "").toLowerCase();
                return !allItems.some(existing => {
                  const existLower = (existing.title || "").toLowerCase();
                  return existLower === titleLower || (titleLower.length > 20 && existLower.includes(titleLower.substring(0, 20)));
                });
              });
              allItems.push(...newItems);
              setItems([...allItems]);
            }
          } catch (e) {
            console.error("JSON parse error:", e);
          }
        }
      } catch (e) {
        console.error("Fetch error:", e);
      }
    }

    setLoading(false);
    setLastUpdated(new Date());
  }, []);

  const filtered = items
    .filter(item => filter === "all" || item.category === filter)
    .filter(item => tnFilter === "all" || item.tn_relevance === tnFilter)
    .filter(item => {
      if (!searchText) return true;
      const s = searchText.toLowerCase();
      return (item.title || "").toLowerCase().includes(s) ||
        (item.summary || "").toLowerCase().includes(s) ||
        (item.sector || "").toLowerCase().includes(s) ||
        (item.countries || []).some(c => c.toLowerCase().includes(s));
    })
    .sort((a, b) => {
      if (sortBy === "impact") return (b.impact_score || 0) - (a.impact_score || 0);
      if (sortBy === "date") return (b.date || "").localeCompare(a.date || "");
      if (sortBy === "value") {
        const parseVal = v => { if (!v) return 0; const m = v.match(/([\d.]+)/); return m ? parseFloat(m[1]) : 0; };
        return parseVal(b.value_usd) - parseVal(a.value_usd);
      }
      return 0;
    });

  const stats = {
    total: items.length,
    highTN: items.filter(i => i.tn_relevance === "HIGH").length,
    totalValue: items.reduce((sum, i) => {
      if (!i.value_usd) return sum;
      const m = i.value_usd.match(/([\d.]+)\s*(T|B|M|K)?/i);
      if (!m) return sum;
      const n = parseFloat(m[1]);
      const mult = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 }[m[2]?.toUpperCase()] || 1e9;
      return sum + n * mult;
    }, 0),
    categories: CATEGORIES.map(c => ({ ...c, count: items.filter(i => i.category === c.id).length })),
  };

  const formatValue = (v) => {
    if (v >= 1e12) return `$${(v / 1e12).toFixed(1)}T`;
    if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(0)}M`;
    return "$0";
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#07070D",
      color: "#E8E8EC",
      fontFamily: "'IBM Plex Sans', -apple-system, sans-serif",
      position: "relative",
      overflow: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        ::selection { background: #F59E0B33; color: #F59E0B; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
        .grid-overlay {
          position: fixed; inset: 0; pointer-events: none; z-index: 0;
          background-image:
            linear-gradient(rgba(245,158,11,0.02) 1px, transparent 1px),
            linear-gradient(90deg, rgba(245,158,11,0.02) 1px, transparent 1px);
          background-size: 60px 60px;
        }
        .header-glow {
          position: absolute; top: -200px; left: 50%; transform: translateX(-50%);
          width: 800px; height: 400px;
          background: radial-gradient(ellipse, rgba(220,38,38,0.08) 0%, transparent 70%);
          pointer-events: none;
        }
        .filter-btn {
          padding: 6px 14px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.03); color: rgba(255,255,255,0.5);
          font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s;
          font-family: 'IBM Plex Sans', sans-serif; white-space: nowrap;
        }
        .filter-btn:hover { background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.8); }
        .filter-btn.active { background: rgba(245,158,11,0.12); color: #F59E0B; border-color: rgba(245,158,11,0.3); }
      `}</style>

      <div className="grid-overlay" />

      {/* Header */}
      <header style={{ position: "relative", padding: "32px 40px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="header-glow" />
        <div style={{ position: "relative", zIndex: 1, maxWidth: 1400, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: loading ? "#F59E0B" : "#10B981", animation: loading ? "pulse 1s infinite" : "none", boxShadow: `0 0 12px ${loading ? "#F59E0B" : "#10B981"}` }} />
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>
                  China Intelligence Monitor • Classified
                </span>
              </div>
              <h1 style={{ margin: 0, fontSize: 36, fontWeight: 400, fontFamily: "'Instrument Serif', Georgia, serif", letterSpacing: -0.5 }}>
                <span style={{ color: "#DC2626" }}>中国</span> Investment & Intelligence Dashboard
              </h1>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "rgba(255,255,255,0.35)", fontFamily: "'IBM Plex Sans', sans-serif" }}>
                Real-time monitoring: Investments, Expansions, Tech Breakthroughs, Leaks & Policy — with Tamil Nadu Relevance Scoring
              </p>
            </div>
            <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
              <button
                onClick={fetchIntelligence}
                disabled={loading}
                style={{
                  padding: "12px 28px", borderRadius: 8, border: "none",
                  background: loading ? "rgba(245,158,11,0.15)" : "linear-gradient(135deg, #DC2626, #B91C1C)",
                  color: loading ? "#F59E0B" : "#FFF",
                  fontSize: 13, fontWeight: 700, cursor: loading ? "default" : "pointer",
                  fontFamily: "'IBM Plex Sans', sans-serif", letterSpacing: 0.5,
                  transition: "all 0.3s", display: "flex", alignItems: "center", gap: 8,
                  boxShadow: loading ? "none" : "0 4px 20px rgba(220,38,38,0.3)",
                }}
              >
                {loading ? <><Spinner /> Scanning ({progress.current}/{progress.total})</> : "🛰️ Launch Intelligence Scan"}
              </button>
              {lastUpdated && (
                <span style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", fontFamily: "'DM Mono', monospace" }}>
                  Last scan: {lastUpdated.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          {loading && (
            <div style={{ marginTop: 16 }}>
              <div style={{ height: 3, background: "rgba(255,255,255,0.05)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 2,
                  background: "linear-gradient(90deg, #DC2626, #F59E0B)",
                  width: `${(progress.current / progress.total) * 100}%`,
                  transition: "width 0.5s ease",
                }} />
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 6, fontFamily: "'DM Mono', monospace" }}>
                Scanning: {progress.query}
              </div>
            </div>
          )}

          {/* Stats Row */}
          {items.length > 0 && (
            <div style={{ display: "flex", gap: 14, marginTop: 20, flexWrap: "wrap" }}>
              <StatCard label="Intel Items" value={stats.total} icon="📊" color="#F59E0B" />
              <StatCard label="TN High Priority" value={stats.highTN} icon="🎯" color="#EF4444" />
              <StatCard label="Est. Value Tracked" value={formatValue(stats.totalValue)} icon="💎" color="#10B981" />
              <StatCard label="Categories" value={stats.categories.filter(c => c.count > 0).length} icon="📂" color="#8B5CF6" />
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: 1400, margin: "0 auto", padding: "24px 40px 60px" }}>
        {/* Controls Bar */}
        {items.length > 0 && (
          <div style={{
            display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center",
            padding: "16px 0", borderBottom: "1px solid rgba(255,255,255,0.06)",
            marginBottom: 24, position: "sticky", top: 0, zIndex: 10,
            background: "#07070D",
          }}>
            {/* Search */}
            <input
              type="text"
              placeholder="Search intel..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              style={{
                padding: "8px 14px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.03)", color: "#E8E8EC", fontSize: 12,
                fontFamily: "'IBM Plex Sans', sans-serif", outline: "none", width: 200,
              }}
            />
            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.08)" }} />

            {/* Category Filters */}
            <button className={`filter-btn ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>All</button>
            {CATEGORIES.map(c => (
              <button key={c.id} className={`filter-btn ${filter === c.id ? "active" : ""}`} onClick={() => setFilter(c.id)}>
                {c.icon} {c.label} ({stats.categories.find(sc => sc.id === c.id)?.count || 0})
              </button>
            ))}
            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.08)" }} />

            {/* TN Relevance Filter */}
            <button className={`filter-btn ${tnFilter === "all" ? "active" : ""}`} onClick={() => setTnFilter("all")}>TN: All</button>
            {Object.entries(TN_RELEVANCE).map(([key, val]) => (
              <button key={key} className={`filter-btn ${tnFilter === key ? "active" : ""}`} onClick={() => setTnFilter(key)}
                style={tnFilter === key ? { background: val.bg, color: val.color, borderColor: `${val.color}44` } : {}}>
                {val.label} ({items.filter(i => i.tn_relevance === key).length})
              </button>
            ))}
            <div style={{ flex: 1 }} />

            {/* Sort */}
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={{
                padding: "8px 12px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.03)", color: "#E8E8EC", fontSize: 12,
                fontFamily: "'IBM Plex Sans', sans-serif", outline: "none", cursor: "pointer",
              }}
            >
              <option value="impact">Sort: Impact ↓</option>
              <option value="date">Sort: Date ↓</option>
              <option value="value">Sort: Value ↓</option>
            </select>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>
              {filtered.length} results
            </span>
          </div>
        )}

        {/* Category Distribution Mini Bar */}
        {items.length > 0 && (
          <div style={{ display: "flex", height: 4, borderRadius: 2, overflow: "hidden", marginBottom: 20, gap: 2 }}>
            {stats.categories.filter(c => c.count > 0).map(c => (
              <div key={c.id} style={{
                flex: c.count, background: c.color, borderRadius: 1,
                transition: "flex 0.5s ease",
              }} title={`${c.label}: ${c.count}`} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && items.length === 0 && (
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            padding: "100px 40px", textAlign: "center",
          }}>
            <div style={{ fontSize: 64, marginBottom: 24, filter: "grayscale(0.5)" }}>🛰️</div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 400, fontFamily: "'Instrument Serif', Georgia, serif", color: "rgba(255,255,255,0.6)" }}>
              China Intelligence Dashboard
            </h2>
            <p style={{ margin: "12px 0 32px", fontSize: 14, color: "rgba(255,255,255,0.3)", maxWidth: 500, lineHeight: 1.7 }}>
              Launch an intelligence scan to monitor investments, factory expansions, technology breakthroughs, leaks, and policy changes — all classified by Tamil Nadu relevance for Guidance TN.
            </p>
            <button
              onClick={fetchIntelligence}
              style={{
                padding: "14px 36px", borderRadius: 8, border: "none",
                background: "linear-gradient(135deg, #DC2626, #B91C1C)",
                color: "#FFF", fontSize: 14, fontWeight: 700, cursor: "pointer",
                fontFamily: "'IBM Plex Sans', sans-serif",
                boxShadow: "0 4px 30px rgba(220,38,38,0.3)",
                transition: "transform 0.2s",
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
              onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
            >
              🛰️ Launch Intelligence Scan
            </button>
            <div style={{ marginTop: 40, display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
              {CATEGORIES.map(c => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "rgba(255,255,255,0.25)" }}>
                  <span>{c.icon}</span>
                  <span>{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* News Grid */}
        {filtered.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(480px, 1fr))", gap: 14 }}>
            {filtered.map((item, i) => (
              <NewsCard key={`${item.title}-${i}`} item={item} index={i} />
            ))}
          </div>
        )}

        {/* No Results */}
        {items.length > 0 && filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: 60, color: "rgba(255,255,255,0.3)" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <p>No items match your filters. Try adjusting your search or category filters.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: "1px solid rgba(255,255,255,0.06)", padding: "16px 40px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "'DM Mono', monospace",
      }}>
        <span>China Intelligence Monitor v2.0 • Guidance Tamil Nadu Classification Engine</span>
        <span>Powered by Claude AI Web Intelligence • {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
