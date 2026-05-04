import { useEffect, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@400;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f4f3f8; }
  .app { min-height: 100vh; background: #f4f3f8; color: #1a1a2e; font-family: 'Syne', sans-serif; display: grid; grid-template-columns: 240px 1fr; }
  .sidebar { background: #fff; border-right: 1px solid #e8e6f0; padding: 24px 0; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; }
  .sidebar-logo { padding: 0 24px 32px; font-size: 18px; font-weight: 700; letter-spacing: -0.5px; color: #1a1a2e; border-bottom: 1px solid #e8e6f0; }
  .sidebar-logo span { color: #7c6af7; }
  .sidebar-nav { padding: 24px 12px; flex: 1; }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; color: #888; transition: all 0.2s; margin-bottom: 4px; border: none; background: none; width: 100%; text-align: left; }
  .nav-item:hover { background: #f0effe; color: #1a1a2e; }
  .nav-item.active { background: #f0effe; color: #7c6af7; }
  .nav-item.active .nav-dot { background: #7c6af7; }
  .nav-dot { width: 6px; height: 6px; border-radius: 50%; background: #ccc; transition: all 0.2s; }
  .sidebar-status { padding: 16px 24px; border-top: 1px solid #e8e6f0; }
  .status-pill { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; }
  .status-dot { width: 8px; height: 8px; border-radius: 50%; }
  .status-dot.online { background: #22c55e; box-shadow: 0 0 8px #22c55e55; }
  .status-dot.offline { background: #ef4444; }
  .status-time { font-family: 'DM Mono', monospace; font-size: 11px; color: #aaa; margin-top: 4px; }
  .main { padding: 32px; overflow-y: auto; }
  .topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
  .page-title { font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #1a1a2e; }
  .page-subtitle { font-size: 13px; color: #aaa; margin-top: 2px; font-family: 'DM Mono', monospace; }
  .metrics-grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(2, 1fr); gap: 16px; margin-bottom: 32px; }
  .metric-card { background: #fff; border: 1px solid #e8e6f0; border-radius: 12px; padding: 20px; position: relative; overflow: hidden; transition: border-color 0.2s;  }
  .metric-card:hover { border-color: #c4bff5; }
  .metric-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; }
  .metric-card.verbruik::before { background: #f87171; }
  .metric-card.injectie::before { background: #22c55e; }
  .metric-card.neutraal::before { background: #7c6af7; }
  .metric-label { font-size: 11px; font-weight: 600; color: #aaa; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
  .metric-value { font-size: 28px; font-weight: 700; letter-spacing: -1px; font-family: 'DM Mono', monospace; }
  .metric-unit { font-size: 13px; color: #aaa; margin-left: 4px; font-weight: 400; }
  .metric-value.verbruik { color: #ef4444; }
  .metric-value.injectie { color: #22c55e; }
  .metric-value.neutraal { color: #7c6af7; }
  .section-grid { display: grid; grid-template-columns: 1fr; margin-bottom: 32px; }
  .card { background: #fff; border: 1px solid #e8e6f0; border-radius: 12px; padding: 24px; }
  .card-title { font-size: 11px; font-weight: 600; color: #aaa; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 20px; }
  .fase-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
  .fase-item { background: #f9f8ff; border: 1px solid #e8e6f0; border-radius: 8px; padding: 14px; }
  .fase-name { font-size: 12px; font-weight: 700; color: #7c6af7; margin-bottom: 12px; font-family: 'DM Mono', monospace; }
  .fase-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  .fase-key { font-size: 11px; color: #aaa; }
  .fase-val { font-size: 13px; font-weight: 600; font-family: 'DM Mono', monospace; color: #1a1a2e; }
  .meter-info { display: grid; gap: 12px; }
  .info-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0effe; }
  .info-row:last-child { border-bottom: none; }
  .info-key { font-size: 12px; color: #aaa; }
  .info-val { font-family: 'DM Mono', monospace; font-size: 12px; color: #1a1a2e; }
  .tarief-badge { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; }
  .chart-container { background: #fff; border: 1px solid #e8e6f0; border-radius: 12px; padding: 24px; margin-bottom: 32px; }
  .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  .chart-title { font-size: 11px; font-weight: 600; color: #aaa; text-transform: uppercase; letter-spacing: 1px; }
  .chart-tabs { display: flex; gap: 6px; }
  .chart-tab { padding: 6px 14px; border-radius: 6px; border: 1px solid #e8e6f0; background: none; color: #aaa; font-size: 12px; font-weight: 600; cursor: pointer; font-family: 'Syne', sans-serif; transition: all 0.2s; }
  .chart-tab.active { background: #f0effe; color: #7c6af7; border-color: #c4bff5; }
  .periode-tabs { display: flex; gap: 6px; }
  .periode-tab { padding: 6px 14px; border-radius: 6px; border: 1px solid #e8e6f0; background: none; color: #aaa; font-size: 12px; font-weight: 600; cursor: pointer; font-family: 'Syne', sans-serif; transition: all 0.2s; }
  .periode-tab.active { background: #7c6af7; color: #fff; border-color: #7c6af7; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .summary-card { background: #fff; border: 1px solid #e8e6f0; border-radius: 10px; padding: 16px; }
  .summary-label { font-size: 11px; color: #aaa; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
  .summary-value { font-size: 20px; font-weight: 700; font-family: 'DM Mono', monospace; }
  .waiting { display: flex; align-items: center; justify-content: center; height: 300px; color: #ccc; font-size: 14px; flex-direction: column; gap: 12px; }
  .pulse { width: 8px; height: 8px; border-radius: 50%; background: #7c6af7; animation: pulse 1.5s infinite; }
  @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.8); } }
  @media (max-width: 768px) {
    .app { grid-template-columns: 1fr; }
    .sidebar { position: static; height: auto; flex-direction: row; flex-wrap: wrap; padding: 12px; border-right: none; border-bottom: 1px solid #e8e6f0; }
    .sidebar-logo { padding: 0 12px 0 0; border-bottom: none; border-right: 1px solid #e8e6f0; margin-right: 12px; font-size: 15px; }
    .sidebar-nav { padding: 0; flex: 1; display: flex; gap: 4px; }
    .nav-item { padding: 8px 12px; margin-bottom: 0; font-size: 12px; }
    .nav-dot { display: none; }
    .sidebar-status { padding: 0 0 0 12px; border-top: none; border-left: 1px solid #e8e6f0; display: flex; flex-direction: column; justify-content: center; }
    .main { padding: 16px; }
    .metrics-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .section-grid { grid-template-columns: 2fr; }
    .fase-grid { grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .fase-item { padding: 10px; }
    .summary-grid { grid-template-columns: repeat(2, 1fr); }
    .topbar { flex-direction: column; align-items: flex-start; gap: 12px; margin-bottom: 20px; }
    .periode-tabs { flex-wrap: wrap; }
    .chart-header { flex-direction: column; align-items: flex-start; gap: 10px; }
    .metric-value { font-size: 22px; }
    .page-title { font-size: 18px; }
    .card { background: #fff; border: 1px solid #e8e6f0; border-radius: 12px; padding: 12px; }
  }
`;
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #e8e6f0", borderRadius: 8, padding: "10px 14px" }}>
      <p style={{ fontSize: 11, color: "#aaa", marginBottom: 8, fontFamily: "DM Mono, monospace" }}>{label}</p>
      {payload.map(p => (
        <p key={p.key} style={{ fontSize: 13, color: p.color, fontFamily: "DM Mono, monospace", fontWeight: 600 }}>
          {p.name}: {p.value?.toFixed(3)}
        </p>
      ))}
    </div>
  );
};
export default function App() {
  const [data, setData] = useState(null);
  const [geschiedenis, setGeschiedenis] = useState([]);
  const [verbonden, setVerbonden] = useState(false);
  const [actieveTab, setActieveTab] = useState("live");
  const [periode, setPeriode] = useState("dag");
  const [grafiek, setGrafiek] = useState("vermogen");
  const [piStatus, setPiStatus] = useState(null);
  const [esp32Online, setEsp32Online] = useState(false);

  useEffect(() => {
    const laad = () => {
      const base = `${window.location.protocol}//${window.location.host}`;
      fetch(`${base}/api/geschiedenis/?periode=${periode}`)
        .then(r => r.json()).then(setGeschiedenis).catch(console.error);
    };
    laad();
    const iv = setInterval(laad, 60000);
    return () => clearInterval(iv);
  }, [periode]);

  useEffect(() => {
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${window.location.host}/ws/p1/`);
    ws.onopen = () => setVerbonden(true);
    ws.onclose = () => setVerbonden(false);
    ws.onerror = () => setVerbonden(false);
    ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (!d.message && !d.error) setData(d);
    };
    return () => ws.close();
  }, []);

useEffect(() => {
  const laadStatus = () => {
    const base = `${window.location.protocol}//${window.location.host}`;

    fetch(`${base}/api/status/`)
      .then(r => r.json())
      .then(setPiStatus)
      .catch(console.error);

    fetch(`${base}/api/apparaten/`)
      .then(r => r.json())
      .then(d => setEsp32Online(d.esp32_online))
      .catch(console.error);
  };

  laadStatus();

  const iv = setInterval(laadStatus, 15000);

  return () => clearInterval(iv);
}, []);
  const tijdFormaat = ts => {
    const d = new Date(ts);
    if (periode === "dag") return d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
    if (periode === "week") return d.toLocaleDateString("nl-BE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString("nl-BE", { day: "2-digit", month: "2-digit" });
  };
  const formatP1Timestamp = (ts) => {
  if (!ts || ts.length < 12) return ts;
  const jaar = "20" + ts.slice(0, 2);
  const maand = ts.slice(2, 4);
  const dag = ts.slice(4, 6);
  const uur = ts.slice(6, 8);
  const minuut = ts.slice(8, 10);
  const seconde = ts.slice(10, 12);
  return `${dag}/${maand}/${jaar} ${uur}:${minuut}:${seconde}`;
  };
  const chartData = geschiedenis.map(m => ({ ...m, tijd: tijdFormaat(m.timestamp) }));

  const grafieken = {
    vermogen: {
      label: "Vermogen",
      areas: [
        { key: "vermogen_actueel", naam: "Verbruik", kleur: "#f87171" },
        { key: "injectie_actueel", naam: "Injectie", kleur: "#4ade80" },
      ]
    },
    totalen: {
      label: "Totalen kWh",
      areas: [
        { key: "verbruik_dag", naam: "Verbruik dag", kleur: "#f87171" },
        { key: "verbruik_nacht", naam: "Verbruik nacht", kleur: "#fb923c" },
        { key: "injectie_dag", naam: "Injectie dag", kleur: "#4ade80" },
        { key: "injectie_nacht", naam: "Injectie nacht", kleur: "#34d399" },
      ]
    },
  };

  const eerste = geschiedenis[0];
  const laatste = geschiedenis[geschiedenis.length - 1];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-logo">Digitale<span>Meter</span></div>
          <nav className="sidebar-nav">
            {[["live", "Live data"], ["geschiedenis", "Geschiedenis"]].map(([key, label]) => (
              <button key={key} className={`nav-item ${actieveTab === key ? "active" : ""}`} onClick={() => setActieveTab(key)}>
                <span className="nav-dot" />
                {label}
              </button>
            ))}
          </nav>
          <div className="sidebar-status">
            <div className="status-pill">
              <span className={`status-dot ${verbonden ? "online" : "offline"}`} />
              <span style={{ fontSize: 12, color: verbonden ? "#4ade80" : "#f87171" }}>
                {verbonden ? "Verbonden" : "Verbroken"}
              </span>
            </div>
            {data?.timestamp && <div className="status-time">{formatP1Timestamp(data.timestamp)}</div>}
            {piStatus && (
              <div style={{ marginTop: 8 }}>
                <div className="status-time">Pi: {piStatus.temperatuur ? `${piStatus.temperatuur}°C` : "—"}</div>
                <div className="status-time" style={{ color: esp32Online ? "#22c55e" : "#ef4444" }}>
                  ESP32: {esp32Online ? "online" : "offline"}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main content */}
        <main className="main">
          {actieveTab === "live" ? (
            <>
              <div className="topbar">
                <div>
                  <div className="page-title">Live overzicht</div>
                  <div className="page-subtitle">Realtime P1 meter data</div>
                </div>
                {data && (
                  <span className="tarief-badge" style={data.tariefcode === "0001" ? { background: "#fef3c7", color: "#92400e" } : { background: "#1e1b4b", color: "#a5b4fc" }}>
                    {data.tariefcode === "0001" ? "Dagtarief" : "Nachttarief"}
                  </span>
                )}
              </div>

              {!data ? (
                <div className="waiting">
                  <div className="pulse" />
                  <span>Wachten op data...</span>
                </div>
              ) : (
                <>
                  <div className="metrics-grid">
                    <div className="metric-card verbruik">
                      <div className="metric-label">Verbruik actueel</div>
                      <div><span className="metric-value verbruik">{data.vermogen_actueel ?? "—"}</span><span className="metric-unit">kW</span></div>
                    </div>
                    <div className="metric-card verbruik">
                      <div className="metric-label">Verbruik dag</div>
                      <div><span className="metric-value verbruik" style={{ fontSize: 22 }}>{data.verbruik_dag ?? "—"}</span><span className="metric-unit">kWh</span></div>
                    </div>
                    <div className="metric-card verbruik">
                      <div className="metric-label">Verbruik nacht</div>
                      <div><span className="metric-value verbruik" style={{ fontSize: 22 }}>{data.verbruik_nacht ?? "—"}</span><span className="metric-unit">kWh</span></div>
                    </div>
                    <div className="metric-card injectie">
                      <div className="metric-label">Injectie actueel</div>
                      <div><span className="metric-value injectie">{data.injectie_actueel ?? "—"}</span><span className="metric-unit">kW</span></div>
                    </div>
                    <div className="metric-card injectie">
                      <div className="metric-label">Injectie dag</div>
                      <div><span className="metric-value injectie" style={{ fontSize: 22 }}>{data.injectie_dag ?? "—"}</span><span className="metric-unit">kWh</span></div>
                    </div>
                    <div className="metric-card injectie">
                      <div className="metric-label">Injectie nacht</div>
                      <div><span className="metric-value injectie" style={{ fontSize: 22 }}>{data.injectie_nacht ?? "—"}</span><span className="metric-unit">kWh</span></div>
                    </div>
                  </div>

                  <div className="section-grid">
                    <div className="card">
                      <div className="card-title">Per fase</div>
                      <div className="fase-grid">
                        {[1, 2, 3].map(i => (
                          <div className="fase-item" key={i}>
                            <div className="fase-name">L{i}</div>
                            <div className="fase-row"><span className="fase-key">Spanning</span><span className="fase-val">{data[`spanning_l${i}`] ?? "—"} V</span></div>
                            <div className="fase-row"><span className="fase-key">Stroom</span><span className="fase-val">{data[`stroom_l${i}`] ?? "—"} A</span></div>
                            <div className="fase-row"><span className="fase-key">Vermogen</span><span className="fase-val" style={{ color: "#f87171" }}>{data[`vermogen_l${i}`] ?? "—"} kW</span></div>
                            <div className="fase-row"><span className="fase-key">Injectie</span><span className="fase-val" style={{ color: "#4ade80" }}>{data[`injectie_l${i}`] ?? "—"} kW</span></div>
                          </div>
                        ))}
                      </div>
                    </div>

                   
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="topbar">
                <div>
                  <div className="page-title">Geschiedenis</div>
                  <div className="page-subtitle">Historische P1 meter data</div>
                </div>
                <div className="periode-tabs">
                  {[["dag", "24u"], ["week", "7d"], ["maand", "30d"], ["jaar", "1j"]].map(([key, label]) => (
                    <button key={key} className={`periode-tab ${periode === key ? "active" : ""}`} onClick={() => setPeriode(key)}>{label}</button>
                  ))}
                </div>
              </div>

              <div className="chart-container">
                <div className="chart-header">
                  <div className="chart-title">Grafiek</div>
                  <div className="chart-tabs">
                    {Object.entries(grafieken).map(([key, val]) => (
                      <button key={key} className={`chart-tab ${grafiek === key ? "active" : ""}`} onClick={() => setGrafiek(key)}>{val.label}</button>
                    ))}
                  </div>
                </div>

                {chartData.length === 0 ? (
                  <div className="waiting"><div className="pulse" /><span>Geen data beschikbaar</span></div>
                ) : (
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={chartData}>
                      <defs>
                        {grafieken[grafiek].areas.map(a => (
                          <linearGradient key={a.key} id={`grad-${a.key}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={a.kleur} stopOpacity={0.15} />
                            <stop offset="95%" stopColor={a.kleur} stopOpacity={0} />
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0effe" />                      <XAxis dataKey="tijd" stroke="#333" tick={{ fontSize: 11, fill: "#555", fontFamily: "DM Mono, monospace" }} interval="preserveStartEnd" />
                      <YAxis stroke="#333" tick={{ fontSize: 11, fill: "#555", fontFamily: "DM Mono, monospace" }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 12, color: "#666" }} />
                      {grafieken[grafiek].areas.map(a => (
                        <Area key={a.key} type="monotone" dataKey={a.key} name={a.naam} stroke={a.kleur} strokeWidth={2} fill={`url(#grad-${a.key})`} dot={false} />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              {eerste && laatste && (
                <>
                  <div className="card-title" style={{ color: "#555", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>Samenvatting</div>
                  <div className="summary-grid">
                    {[
                      { label: "Verbruik dag", key: "verbruik_dag", kleur: "#f87171", unit: "kWh" },
                      { label: "Verbruik nacht", key: "verbruik_nacht", kleur: "#fb923c", unit: "kWh" },
                      { label: "Injectie dag", key: "injectie_dag", kleur: "#4ade80", unit: "kWh" },
                      { label: "Injectie nacht", key: "injectie_nacht", kleur: "#34d399", unit: "kWh" },
                    ].map(({ label, key, kleur, unit }) => (
                      <div className="summary-card" key={key}>
                        <div className="summary-label">{label}</div>
                        <div className="summary-value" style={{ color: kleur }}>
                          {(laatste[key] - eerste[key]).toFixed(3)}
                          <span style={{ fontSize: 12, color: "#555", marginLeft: 4, fontWeight: 400 }}>{unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}