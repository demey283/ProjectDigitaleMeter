import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";

const styles = {
  container: { fontFamily: "Arial, sans-serif", padding: "20px", maxWidth: "1100px", margin: "0 auto", background: "#13131f", minHeight: "100vh" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" },
  card: { background: "#1e1e2e", borderRadius: "12px", padding: "16px", color: "white" },
  cardTitle: { color: "#aaa", fontSize: "12px", marginBottom: "4px", textTransform: "uppercase" },
  cardValue: { fontSize: "28px", fontWeight: "bold" },
  cardUnit: { fontSize: "14px", color: "#aaa", marginLeft: "4px" },
  verbruik: { color: "#f38ba8" },
  injectie: { color: "#a6e3a1" },
  neutraal: { color: "#89b4fa" },
  faseGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" },
  faseCard: { background: "#2a2a3e", borderRadius: "8px", padding: "12px", color: "white", textAlign: "center" },
  statusBadge: { display: "inline-block", padding: "4px 12px", borderRadius: "20px", fontSize: "13px", fontWeight: "bold" },
  header: { color: "white", marginBottom: "8px" },
  sectionTitle: { color: "#cdd6f4", margin: "24px 0 12px" },
  tabs: { display: "flex", gap: "8px", marginBottom: "24px", flexWrap: "wrap" },
  tab: { padding: "10px 24px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "14px" },
};

function Card({ title, value, unit, style }) {
  return (
    <div style={styles.card}>
      <div style={styles.cardTitle}>{title}</div>
      <div style={styles.cardValue}>
        <span style={style}>{value ?? "—"}</span>
        {unit && <span style={styles.cardUnit}>{unit}</span>}
      </div>
    </div>
  );
}

function FaseCard({ fase, spanning, stroom, vermogen, injectie }) {
  return (
    <div style={styles.faseCard}>
      <div style={{ color: "#89b4fa", fontWeight: "bold", marginBottom: "8px" }}>Fase {fase}</div>
      <div style={styles.cardTitle}>Spanning</div>
      <div style={{ color: "#cdd6f4" }}>{spanning ?? "—"} V</div>
      <div style={styles.cardTitle}>Stroom</div>
      <div style={{ color: "#cdd6f4" }}>{stroom ?? "—"} A</div>
      <div style={styles.cardTitle}>Vermogen</div>
      <div style={{ color: "#f38ba8" }}>{vermogen ?? "—"} kW</div>
      <div style={styles.cardTitle}>Injectie</div>
      <div style={{ color: "#a6e3a1" }}>{injectie ?? "—"} kW</div>
    </div>
  );
}

function LiveTab({ data }) {
  if (!data) return <p style={{ color: "#aaa" }}>Wachten op data...</p>;

  return (
    <>
      <h2 style={styles.sectionTitle}>⚡ Actueel</h2>
      <div style={styles.grid}>
        <Card title="Verbruik actueel" value={data.vermogen_actueel} unit="kW" style={styles.verbruik} />
        <Card title="Injectie actueel" value={data.injectie_actueel} unit="kW" style={styles.injectie} />
        <Card title="Tariefcode" value={data.tariefcode === "0001" ? "Dag" : "Nacht"} style={styles.neutraal} />
        <Card title="Vermogenslimiet" value={data.vermogenslimiet} unit="kW" style={styles.neutraal} />
      </div>

      <h2 style={styles.sectionTitle}>📊 Totalen elektriciteit</h2>
      <div style={styles.grid}>
        <Card title="Verbruik dag" value={data.verbruik_dag} unit="kWh" style={styles.verbruik} />
        <Card title="Verbruik nacht" value={data.verbruik_nacht} unit="kWh" style={styles.verbruik} />
        <Card title="Injectie dag" value={data.injectie_dag} unit="kWh" style={styles.injectie} />
        <Card title="Injectie nacht" value={data.injectie_nacht} unit="kWh" style={styles.injectie} />
      </div>

      <h2 style={styles.sectionTitle}>🔌 Per fase</h2>
      <div style={styles.faseGrid}>
        <FaseCard fase="L1" spanning={data.spanning_l1} stroom={data.stroom_l1} vermogen={data.vermogen_l1} injectie={data.injectie_l1} />
        <FaseCard fase="L2" spanning={data.spanning_l2} stroom={data.stroom_l2} vermogen={data.vermogen_l2} injectie={data.injectie_l2} />
        <FaseCard fase="L3" spanning={data.spanning_l3} stroom={data.stroom_l3} vermogen={data.vermogen_l3} injectie={data.injectie_l3} />
      </div>

      <h2 style={styles.sectionTitle}>📟 Meter info</h2>
      <div style={{ background: "#1e1e2e", borderRadius: "12px", padding: "16px", color: "#aaa", fontSize: "13px" }}>
        <div>Elektriciteit ID: <span style={{ color: "white" }}>{data.meter_id_elektriciteit ?? "—"}</span></div>
        <div style={{ marginTop: "6px" }}>Schakelaar: <span style={{ color: "white" }}>{data.schakelaar_status ?? "—"}</span></div>
      </div>
    </>
  );
}

function GrafiekTab({ geschiedenis, periode, setPeriode }) {
  const [grafiek, setGrafiek] = useState("vermogen");

  const periodeLabels = {
    dag: "24u",
    week: "7 dagen",
    maand: "30 dagen",
    jaar: "1 jaar",
  };

  const tijdFormaat = (timestamp) => {
    const d = new Date(timestamp);
    if (periode === "dag") {
      return d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
    } else if (periode === "week") {
      return d.toLocaleDateString("nl-BE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } else {
      return d.toLocaleDateString("nl-BE", { day: "2-digit", month: "2-digit" });
    }
  };

  const geformatteerdData = geschiedenis.map(m => ({
    ...m,
    tijd: tijdFormaat(m.timestamp),
  }));

  const grafieken = {
    vermogen: {
      label: "Actueel vermogen",
      lines: [
        { key: "vermogen_actueel", naam: "Verbruik", kleur: "#f38ba8" },
        { key: "injectie_actueel", naam: "Injectie", kleur: "#a6e3a1" },
      ]
    },
    totalen: {
      label: "Totalen (kWh)",
      lines: [
        { key: "verbruik_dag", naam: "Verbruik dag", kleur: "#f38ba8" },
        { key: "verbruik_nacht", naam: "Verbruik nacht", kleur: "#fab387" },
        { key: "injectie_dag", naam: "Injectie dag", kleur: "#a6e3a1" },
        { key: "injectie_nacht", naam: "Injectie nacht", kleur: "#94e2d5" },
      ]
    },
  };

  return (
    <>
      <h2 style={styles.sectionTitle}>📈 Geschiedenis</h2>

      {/* Periode kiezer */}
      <div style={{ ...styles.tabs, marginBottom: "12px" }}>
        {Object.entries(periodeLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPeriode(key)}
            style={{
              ...styles.tab,
              background: periode === key ? "#cdd6f4" : "#2a2a3e",
              color: periode === key ? "#13131f" : "white",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Grafiek kiezer */}
      <div style={styles.tabs}>
        {Object.entries(grafieken).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setGrafiek(key)}
            style={{
              ...styles.tab,
              background: grafiek === key ? "#89b4fa" : "#2a2a3e",
              color: grafiek === key ? "#13131f" : "white",
              fontSize: "12px",
              padding: "8px 16px",
            }}
          >
            {val.label}
          </button>
        ))}
      </div>

      {/* Grafiek */}
      <div style={{ background: "#1e1e2e", borderRadius: "12px", padding: "16px" }}>
        {geschiedenis.length === 0 ? (
          <p style={{ color: "#aaa", textAlign: "center" }}>Nog geen historische data beschikbaar.</p>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={geformatteerdData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
              <XAxis dataKey="tijd" stroke="#aaa" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis stroke="#aaa" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#2a2a3e", border: "none", borderRadius: "8px", color: "white" }} />
              <Legend />
              {grafieken[grafiek].lines.map(l => (
                <Line key={l.key} type="monotone" dataKey={l.key} name={l.naam} stroke={l.kleur} dot={false} strokeWidth={2} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Samenvatting */}
      {geschiedenis.length > 0 && (() => {
        const laatste = geschiedenis[geschiedenis.length - 1];
        const eerste = geschiedenis[0];
        return (
          <>
            <h2 style={styles.sectionTitle}>📋 Samenvatting — {periodeLabels[periode]}</h2>
            <div style={styles.grid}>
              <Card title="Verbruik dag (verschil)" value={(laatste.verbruik_dag - eerste.verbruik_dag).toFixed(3)} unit="kWh" style={styles.verbruik} />
              <Card title="Verbruik nacht (verschil)" value={(laatste.verbruik_nacht - eerste.verbruik_nacht).toFixed(3)} unit="kWh" style={styles.verbruik} />
              <Card title="Injectie dag (verschil)" value={(laatste.injectie_dag - eerste.injectie_dag).toFixed(3)} unit="kWh" style={styles.injectie} />
              <Card title="Injectie nacht (verschil)" value={(laatste.injectie_nacht - eerste.injectie_nacht).toFixed(3)} unit="kWh" style={styles.injectie} />
            </div>
          </>
        );
      })()}
    </>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [geschiedenis, setGeschiedenis] = useState([]);
  const [verbonden, setVerbonden] = useState(false);
  const [actieveTab, setActieveTab] = useState("live");
  const [periode, setPeriode] = useState("dag");

  // Geschiedenis ophalen op basis van periode
  useEffect(() => {
    const laadGeschiedenis = () => {
      const apiBase = `${window.location.protocol}//${window.location.host}`;
      fetch(`${apiBase}/api/geschiedenis/?periode=${periode}`)
        .then(res => res.json())
        .then(setGeschiedenis)
        .catch(console.error);
    };
    laadGeschiedenis();
    const interval = setInterval(laadGeschiedenis, 60000);
    return () => clearInterval(interval);
  }, [periode]);

  // WebSocket voor live data
  useEffect(() => {
    const host = window.location.host;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${protocol}://${host}/ws/p1/`);
    socket.onopen = () => setVerbonden(true);
    socket.onclose = () => setVerbonden(false);
    socket.onerror = () => setVerbonden(false);
    socket.onmessage = (event) => {
      const received = JSON.parse(event.data);
      if (!received.message && !received.error) setData(received);
    };
    return () => socket.close();
  }, []);

  return (
    <div style={styles.container}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
        <h1 style={styles.header}>⚡ Digitale Meter</h1>
        <span style={{ ...styles.statusBadge, background: verbonden ? "#a6e3a1" : "#f38ba8", color: "#13131f" }}>
          {verbonden ? "● Verbonden" : "● Verbroken"}
        </span>
        {data?.timestamp && (
          <span style={{ color: "#aaa", fontSize: "13px" }}>🕐 {data.timestamp}</span>
        )}
      </div>

      <div style={styles.tabs}>
        {[["live", "⚡ Live"], ["geschiedenis", "📈 Geschiedenis"]].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActieveTab(key)}
            style={{
              ...styles.tab,
              background: actieveTab === key ? "#cdd6f4" : "#2a2a3e",
              color: actieveTab === key ? "#13131f" : "white",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {actieveTab === "live"
        ? <LiveTab data={data} />
        : <GrafiekTab geschiedenis={geschiedenis} periode={periode} setPeriode={setPeriode} />
      }
    </div>
  );
}