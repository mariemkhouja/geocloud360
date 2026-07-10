import { useEffect, useMemo, useState } from "react";
import api, {
  getDashboard,
  getSites,
  getEquipements,
  getRectifs,
} from "../services/api";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  ScaleControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { StoredUser } from "./Dashboard";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import "leaflet.heat";
import "leaflet-minimap";
import "leaflet-easyprint";

type EtatEquip =
  | "OK"
  | "Défectueux"
  | "En maintenance"
  | "DEFECTUEUX"
  | "MAINTENANCE";

type MapMode = "standard" | "criticite" | "rectifs";
type LayerKey = "plan" | "satellite" | "relief" | "dark";

interface GeoJSONPoint {
  type: "Point";
  coordinates: [number, number];
}

interface Site {
  id: number;
  nom_site?: string;
  code?: string;
  technologie?: string;
  gouvernorat?: string;
  zone_gouvernementale?: string;
  type_installation?: string;
  statut_operationnel?: string;
  niveau_criticite?: string;
  zone_defense?: boolean;
  created_by?: number | string | null;
  created_by_name?: string;
  location_geojson?: GeoJSONPoint | null;
  criticite_score?: number;
  statut_global?: string;
  equipements_count?: number;
  structures_count?: number;
  rectifs_count?: number;
  Rectifs_count?: number;
  anomalies_count?: number;
}

interface SitePanelData extends Site {}

interface Equipement {
  id: number;
  etat: EtatEquip | string;
  type_equipement?: string;
  site?: number | string | null;
}

interface Rectif {
  id: number;
  titre?: string;
  description?: string;
  type_rectif?: string;
  statut?: "A_FAIRE" | "EN_COURS" | "TERMINE" | "ANNULE" | string;
  priorite?: "BASSE" | "MOYENNE" | "HAUTE" | "CRITIQUE" | string;
  site?: number | string | null;
  equipement?: number | string | null;
  assignee?: number | string | null;
  assignee_name?: string;
  created_by?: number | string | null;
  date_affectation?: string;
  date_prevue?: string | null;
  date_debut?: string | null;
  date_cloture?: string | null;
}

interface TechnicienLive {
  id: number;
  email: string;
  username?: string;
  nom_complet: string;
  role: string;
  last_seen: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  is_online: boolean;
  offline_since_seconds: number | null;
  sites_count: number;
}

interface DashboardStats {
  sites: number;
  equipements: number;
  rectifs: number;
  rectifs_a_faire: number;
  rectifs_en_cours: number;
  rectifs_terminees: number;
}

interface RiskSite {
  id: number;
  nom_site: string;
  code: string;
  technologie: string;
  gouvernorat: string;
  score: number;
  riskLabel: "Critique" | "Surveillance" | "Stable";
  anomalies: string;
}

interface ActivityItem {
  id: number;
  action: string;
  model: string;
  object_id: string | number | null;
  description: string;
  severity: "info" | "warning" | "critical" | "success";
  timestamp: string;
  user_name: string;
}

interface SiteDetailsResponse {
  site: SitePanelData;
  equipements: Array<{ id: number; type_equipement?: string; etat?: string }>;
  structures: Array<{ id: number; type_structure?: string; etat_physique?: string }>;
  rectifs?: Array<{ id: number; titre?: string; statut?: string; priorite?: string; type_rectif?: string }>;
  Rectifs?: Array<{ id: number; titre?: string; statut?: string; priorite?: string; type_rectif?: string }>;
  historique: ActivityItem[];
  technicien_lie?: string | null;
}

const MAP_LAYERS: Record<LayerKey, { label: string; icon: string; url: string; attribution: string }> = {
  plan: {
    label: "Plan",
    icon: "🗺️",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
  },
  satellite: {
    label: "Satellite",
    icon: "🛰️",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
  },
  relief: {
    label: "Relief",
    icon: "⛰️",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenTopoMap contributors",
  },
  dark: {
    label: "Dark",
    icon: "🌙",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; CartoDB",
  },
};

function shellCard(active = false): React.CSSProperties {
  return {
    border: active ? "1px solid rgba(59,130,246,0.40)" : "1px solid rgba(255,255,255,0.08)",
    background: active
      ? "linear-gradient(180deg, rgba(17,24,39,0.84), rgba(12,20,36,0.94))"
      : "linear-gradient(180deg, rgba(15,23,42,0.78), rgba(10,16,28,0.90))",
    borderRadius: 22,
    padding: 14,
    backdropFilter: "blur(12px)",
    boxShadow: active ? "0 20px 46px rgba(0,0,0,0.32)" : "0 10px 30px rgba(0,0,0,0.18)",
  };
}

function pill(bg: string, color = "#e5e7eb"): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
    fontWeight: 900,
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.10)",
    background: bg,
    color,
    letterSpacing: 0.2,
    whiteSpace: "nowrap",
  };
}

function CriticiteHeatmap({ sites, visible }: { sites: Site[]; visible: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (!visible) return;

    const points = sites
      .filter((s) => s.location_geojson?.coordinates)
      .map((s) => {
        const [lng, lat] = s.location_geojson!.coordinates;
        const score = s.criticite_score ?? 20;
        return [lat, lng, Math.max(0.2, score / 100)];
      });

    const heatLayer = (L as any).heatLayer(points, {
      radius: 35,
      blur: 28,
      maxZoom: 12,
      max: 1,
      gradient: {
        0.2: "#22c55e",
        0.5: "#f59e0b",
        0.8: "#ef4444",
      },
    });

    heatLayer.addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, sites, visible]);

  return null;
}

function MiniMapControl() {
  const map = useMap();

  useEffect(() => {
    const tileLayer = L.tileLayer(MAP_LAYERS.plan.url, {
      attribution: MAP_LAYERS.plan.attribution,
    });

    const miniMap = new (L.Control as any).MiniMap(tileLayer, {
      toggleDisplay: true,
      minimized: false,
      position: "bottomright",
      width: 160,
      height: 110,
      zoomLevelOffset: -5,
    });

    miniMap.addTo(map);

    return () => {
      miniMap.remove();
    };
  }, [map]);

  return null;
}

function EasyPrintControl() {
  const map = useMap();

  useEffect(() => {
    const printer = (L as any).easyPrint({
      title: "Exporter la carte",
      position: "topleft",
      sizeModes: ["Current"],
      filename: "geocloud360-carte",
      exportOnly: true,
      hideControlContainer: false,
    });

    printer.addTo(map);

    return () => {
      map.removeControl(printer);
    };
  }, [map]);

  return null;
}

function MarkerClusterLayer({
  sites,
  openSiteDetails,
}: {
  sites: Site[];
  openSiteDetails: (siteId: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const clusterGroup = (L as any).markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 48,
    });

    sites.forEach((site) => {
      if (!site.location_geojson?.coordinates) return;

      const [lng, lat] = site.location_geojson.coordinates;

      const marker = L.marker([lat, lng], {
        icon: makeSiteIcon(site),
      });

      marker.on("click", () => openSiteDetails(site.id));

      marker.bindPopup(`
        <div style="min-width:250px">
          <div style="font-weight:900;margin-bottom:8px">${site.nom_site || "Site"}</div>
          <div><strong>Code :</strong> ${site.code || "—"}</div>
          <div><strong>Technologie :</strong> ${site.technologie || "—"}</div>
          <div><strong>Gouvernorat :</strong> ${site.gouvernorat || "—"}</div>
          <div><strong>Zone :</strong> ${site.zone_gouvernementale || "—"}</div>
          <div><strong>Installation :</strong> ${site.type_installation || "—"}</div>
          <div><strong>Statut :</strong> ${site.statut_operationnel || "—"}</div>
          <div><strong>Rectifs :</strong> ${rectifCount(site)}</div>
          <div><strong>Criticité :</strong> ${site.criticite_score ?? 0}</div>
          ${site.zone_defense ? "<div><strong>Zone Défense :</strong> Oui</div>" : ""}
        </div>
      `);

      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);

    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, sites, openSiteDetails]);

  return null;
}

const inputSelectStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 14,
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.05)",
  color: "#e5e7eb",
  outline: "none",
};

const barWrap: React.CSSProperties = {
  height: 10,
  width: "100%",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "rgba(255,255,255,0.04)",
  overflow: "hidden",
};

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div style={barWrap}>
      <div style={{ height: "100%", width: `${pct}%`, background: color }} />
    </div>
  );
}

function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
      <div>
        <div style={{ fontSize: 19, fontWeight: 950, lineHeight: 1.15 }}>{title}</div>
        {subtitle ? <div style={{ marginTop: 5, fontSize: 12, color: "rgba(229,231,235,0.60)" }}>{subtitle}</div> : null}
      </div>
      {right}
    </div>
  );
}

function KpiCard({
  title,
  value,
  hint,
  accent,
  mini,
  icon,
}: {
  title: string;
  value: number | string;
  hint: string;
  accent: "blue" | "green" | "violet" | "orange" | "red";
  mini?: string;
  icon?: string;
}) {
  const accents: Record<string, string> = {
    blue: "rgba(59,130,246,0.18)",
    green: "rgba(34,197,94,0.16)",
    violet: "rgba(168,85,247,0.18)",
    orange: "rgba(245,158,11,0.16)",
    red: "rgba(239,68,68,0.16)",
  };

  return (
    <div
      style={{ ...shellCard(), position: "relative", overflow: "hidden", minHeight: 122, transition: "transform .16s ease, box-shadow .16s ease" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 18px 40px rgba(0,0,0,0.28)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 10px 30px rgba(0,0,0,0.18)";
      }}
    >
      <div style={{ position: "absolute", right: -34, top: -34, width: 130, height: 130, borderRadius: "50%", background: accents[accent], filter: "blur(2px)" }} />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, position: "relative" }}>
        <div>
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.72)", fontWeight: 800 }}>{title}</div>
          <div style={{ marginTop: 8, fontSize: 30, fontWeight: 950, letterSpacing: 0.2, lineHeight: 1 }}>{value}</div>
          <div style={{ marginTop: 8, fontSize: 12, color: "rgba(229,231,235,0.60)" }}>{hint}</div>
        </div>
        <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
          <span style={{ fontSize: 24 }}>{icon || "●"}</span>
          {mini ? <span style={{ fontSize: 11, color: "rgba(229,231,235,0.62)", fontWeight: 700 }}>{mini}</span> : null}
        </div>
      </div>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  tone?: "default" | "primary" | "success" | "warning" | "danger";
}) {
  const styles = {
    default: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" },
    primary: { background: "rgba(59,130,246,0.14)", border: "1px solid rgba(59,130,246,0.24)" },
    success: { background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.24)" },
    warning: { background: "rgba(245,158,11,0.14)", border: "1px solid rgba(245,158,11,0.24)" },
    danger: { background: "rgba(239,68,68,0.14)", border: "1px solid rgba(239,68,68,0.24)" },
  }[tone];

  return (
    <button onClick={onClick} style={{ cursor: "pointer", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900, transition: "all .16s ease", ...styles }}>
      {label}
    </button>
  );
}

function StatRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "green" | "orange" | "red" | "blue" | "violet" | "default";
}) {
  const toneColor = {
    green: "rgba(34,197,94,0.18)",
    orange: "rgba(245,158,11,0.18)",
    red: "rgba(239,68,68,0.18)",
    blue: "rgba(59,130,246,0.18)",
    violet: "rgba(168,85,247,0.18)",
    default: "rgba(255,255,255,0.06)",
  }[tone || "default"];

  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 14, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <span style={{ fontSize: 12, color: "rgba(229,231,235,0.72)" }}>{label}</span>
      <span style={pill(toneColor)}>{value}</span>
    </div>
  );
}

function siteColorByTech(tech?: string) {
  const t = (tech || "").toUpperCase();
  if (t === "2G") return "#3b82f6";
  if (t === "3G") return "#8b5cf6";
  if (t === "4G") return "#f59e0b";
  if (t === "5G") return "#22c55e";
  return "#94a3b8";
}

function makeDotIcon(color: string, size = 18, icon?: string) {
  return L.divIcon({
    className: "",
    html: icon
      ? `<div style="width:${size + 10}px;height:${size + 10}px;border-radius:999px;background:${color};border:2px solid white;display:grid;place-items:center;box-shadow:0 0 0 4px rgba(0,0,0,0.20);font-size:13px">${icon}</div>`
      : `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${color};border:2px solid white;box-shadow:0 0 0 4px rgba(0,0,0,0.18);"></div>`,
    iconSize: [size + (icon ? 10 : 0), size + (icon ? 10 : 0)],
    iconAnchor: [(size + (icon ? 10 : 0)) / 2, (size + (icon ? 10 : 0)) / 2],
    popupAnchor: [0, -10],
  });
}

function makeSiteIcon(site: Site) {
  if (site.zone_defense || site.niveau_criticite === "MILITAIRE") return makeDotIcon("#111827", 22, "🛡️");
  if (site.statut_operationnel === "PANNE" || site.statut_operationnel === "HORS_LIGNE") return makeDotIcon("#ef4444", 20, "!");
  if (site.statut_operationnel === "MAINTENANCE") return makeDotIcon("#f59e0b", 20, "⚙");
  return makeDotIcon(siteColorByTech(site.technologie), 18);
}

function makeTechnicianIcon(isOnline: boolean, hasPosition: boolean) {
  if (!hasPosition) return makeDotIcon("#9ca3af", 16);
  return makeDotIcon(isOnline ? "#22c55e" : "#ef4444", 16, "👤");
}

function formatOfflineSince(seconds: number | null) {
  if (seconds === null) return "Inconnu";
  if (seconds < 10) return "à l'instant";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h`;
  return `${Math.floor(seconds / 86400)} j`;
}

function formatLastSeen(lastSeen: string | null) {
  if (!lastSeen) return "Inconnue";
  const diff = Math.floor((Date.now() - new Date(lastSeen).getTime()) / 1000);
  return formatOfflineSince(diff);
}

function normalizeEquipState(value?: string) {
  const v = String(value || "").toUpperCase();
  if (v === "OK") return "OK";
  if (v === "MAINTENANCE" || v === "EN MAINTENANCE") return "MAINTENANCE";
  if (v === "DEFECTUEUX" || v === "DÉFECTUEUX") return "DEFECTUEUX";
  return "AUTRE";
}

function normalizeStats(raw: any, rectifs: Rectif[]): DashboardStats {
  return {
    sites: raw?.sites ?? 0,
    equipements: raw?.equipements ?? 0,
    rectifs: raw?.rectifs ?? raw?.Rectifs ?? raw?.interventions ?? rectifs.length ?? 0,
    rectifs_a_faire:
      raw?.rectifs_a_faire ??
      raw?.Rectifs_ouvertes ??
      raw?.interventions_ouvertes ??
      rectifs.filter((x) => ["A_FAIRE", "OUVERT"].includes((x.statut || "").toUpperCase())).length,
    rectifs_en_cours:
      raw?.rectifs_en_cours ??
      raw?.Rectifs_en_cours ??
      raw?.interventions_en_cours ??
      rectifs.filter((x) => (x.statut || "").toUpperCase() === "EN_COURS").length,
    rectifs_terminees:
      raw?.rectifs_terminees ??
      raw?.Rectifs_cloturees ??
      raw?.interventions_cloturees ??
      rectifs.filter((x) => ["TERMINE", "CLOTURE"].includes((x.statut || "").toUpperCase())).length,
  };
}

function initials(name?: string) {
  if (!name) return "T";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "T";
}

function rectifCount(site: Site | SitePanelData) {
  return site.rectifs_count ?? site.Rectifs_count ?? 0;
}

function TechnologyLegend() {
  const items = [
    ["#3b82f6", "2G"],
    ["#8b5cf6", "3G"],
    ["#f59e0b", "4G"],
    ["#22c55e", "5G"],
    ["#111827", "Zone Défense"],
    ["#ef4444", "Hors ligne / panne"],
    ["#f59e0b", "Maintenance"],
  ];

  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12, color: "rgba(229,231,235,0.82)" }}>
      {items.map(([color, label]) => (
        <span key={label} style={pill("rgba(255,255,255,0.04)")}>
          <span style={{ width: 10, height: 10, borderRadius: 99, background: color, display: "inline-block" }} />
          {label}
        </span>
      ))}
      <span style={pill("rgba(34,197,94,0.18)")}>👤 Technicien en ligne</span>
      <span style={pill("rgba(239,68,68,0.18)")}>👤 Technicien hors ligne</span>
    </div>
  );
}

function MapFlyTo({ center }: { center: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(center, Math.max(map.getZoom(), 7), { duration: 0.75 });
  }, [center, map]);

  return null;
}

function LayerSwitcher({
  active,
  onChange,
}: {
  active: LayerKey;
  onChange: (layer: LayerKey) => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: 14,
        right: 14,
        zIndex: 500,
        display: "grid",
        gap: 8,
        padding: 8,
        borderRadius: 18,
        background: "rgba(8,14,24,0.82)",
        border: "1px solid rgba(255,255,255,0.12)",
        backdropFilter: "blur(12px)",
        boxShadow: "0 18px 42px rgba(0,0,0,0.35)",
      }}
    >
      {(Object.keys(MAP_LAYERS) as LayerKey[]).map((key) => {
        const layer = MAP_LAYERS[key];
        const isActive = active === key;
        return (
          <button
            key={key}
            title={layer.label}
            onClick={() => onChange(key)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              fontSize: 20,
              border: isActive ? "1px solid rgba(59,130,246,0.65)" : "1px solid rgba(255,255,255,0.10)",
              background: isActive ? "rgba(59,130,246,0.28)" : "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              boxShadow: isActive ? "0 0 0 4px rgba(59,130,246,0.14)" : "none",
            }}
          >
            {layer.icon}
          </button>
        );
      })}
    </div>
  );
}

function MapModeBadge({
  mode,
  onChange,
}: {
  mode: MapMode;
  onChange: (mode: MapMode) => void;
}) {
  const modes: Array<[MapMode, string, string]> = [
    ["standard", "📡", "Tech"],
    ["criticite", "🔥", "Criticité"],
    ["rectifs", "🛠️", "Rectifs"],
  ];

  return (
    <div
      style={{
        position: "absolute",
        top: 14,
        left: 14,
        zIndex: 500,
        display: "flex",
        gap: 8,
        padding: 8,
        borderRadius: 18,
        background: "rgba(8,14,24,0.82)",
        border: "1px solid rgba(255,255,255,0.12)",
        backdropFilter: "blur(12px)",
      }}
    >
      {modes.map(([key, icon, label]) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          style={{
            cursor: "pointer",
            border: mode === key ? "1px solid rgba(34,197,94,0.55)" : "1px solid rgba(255,255,255,0.10)",
            background: mode === key ? "rgba(34,197,94,0.18)" : "rgba(255,255,255,0.06)",
            color: "#e5e7eb",
            borderRadius: 14,
            padding: "9px 10px",
            fontSize: 12,
            fontWeight: 900,
          }}
        >
          {icon} {label}
        </button>
      ))}
    </div>
  );
}

function TechnicianDrawer({
  open,
  onClose,
  techniciens,
  onFocusTechnician,
}: {
  open: boolean;
  onClose: () => void;
  techniciens: TechnicienLive[];
  onFocusTechnician: (techId: number) => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return techniciens;
    return techniciens.filter((t) => (t.nom_complet || "").toLowerCase().includes(q) || (t.username || "").toLowerCase().includes(q));
  }, [techniciens, query]);

  if (!open) return null;

  const onlineCount = techniciens.filter((t) => t.is_online).length;
  const offlineCount = techniciens.filter((t) => !t.is_online).length;

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.46)", zIndex: 999 }} />
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          width: 440,
          maxWidth: "96vw",
          height: "100vh",
          background: "linear-gradient(180deg, rgba(10,16,28,0.98), rgba(11,18,32,0.98))",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "-30px 0 60px rgba(0,0,0,0.34)",
          zIndex: 1000,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ padding: 16, borderBottom: "1px solid rgba(255,255,255,0.08)", display: "grid", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 950 }}>Centre équipe terrain</div>
              <div style={{ marginTop: 6, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={pill("rgba(34,197,94,0.18)")}>{onlineCount} connectés</span>
                <span style={pill("rgba(239,68,68,0.18)")}>{offlineCount} déconnectés</span>
              </div>
            </div>
            <ActionButton label="Fermer" onClick={onClose} />
          </div>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un technicien" style={inputSelectStyle} />
        </div>

        <div style={{ padding: 16, overflowY: "auto", display: "grid", gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucun technicien à afficher.</div>
          ) : (
            filtered.map((tech) => (
              <div key={tech.id} style={{ border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", borderRadius: 18, padding: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 900,
                      background: tech.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {initials(tech.nom_complet)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 900 }}>{tech.nom_complet}</div>
                    <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)", marginTop: 2 }}>@{tech.username}</div>
                  </div>
                  <span style={pill(tech.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)")}>{tech.is_online ? "🟢 Connecté" : "🔴 Déconnecté"}</span>
                </div>

                <div style={{ marginTop: 12, display: "grid", gap: 6, fontSize: 12, color: "rgba(229,231,235,0.78)" }}>
                  <div>Dernière activité : <strong>{tech.is_online ? "récente" : `il y a ${formatOfflineSince(tech.offline_since_seconds)}`}</strong></div>
                  <div>Sites liés : <strong>{tech.sites_count}</strong></div>
                  <div>Dernière synchronisation : <strong>{formatLastSeen(tech.last_seen)}</strong></div>
                  <div>
                    Position :{" "}
                    <strong>
                      {tech.last_latitude !== null && tech.last_longitude !== null
                        ? `${tech.last_latitude.toFixed(5)}, ${tech.last_longitude.toFixed(5)}`
                        : "Aucune position"}
                    </strong>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <ActionButton
                    label="Voir sur la carte"
                    tone="primary"
                    onClick={() => {
                      onFocusTechnician(tech.id);
                      onClose();
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function SiteDetailsDrawer({
  open,
  site,
  details,
  loading,
  onClose,
  onOpenSite,
  onCreateRectif,
  onAssignTech,
}: {
  open: boolean;
  site: SitePanelData | null;
  details: SiteDetailsResponse | null;
  loading: boolean;
  onClose: () => void;
  onOpenSite: () => void;
  onCreateRectif: () => void;
  onAssignTech: () => void;
}) {
  if (!open || !site) return null;

  const hasLocation = !!site.location_geojson && Array.isArray(site.location_geojson.coordinates) && site.location_geojson.coordinates.length === 2;
  const siteRectifs = details?.rectifs ?? details?.Rectifs ?? [];
  const severityPill = (severity?: string) => {
    if (severity === "critical") return pill("rgba(239,68,68,0.18)");
    if (severity === "warning") return pill("rgba(245,158,11,0.18)");
    if (severity === "success") return pill("rgba(34,197,94,0.18)");
    return pill("rgba(59,130,246,0.18)");
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.42)", zIndex: 1100 }} />
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          width: 540,
          maxWidth: "97vw",
          height: "100vh",
          zIndex: 1101,
          background: "linear-gradient(180deg, rgba(8,14,24,0.98), rgba(10,18,32,0.98))",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "-28px 0 60px rgba(0,0,0,0.34)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ padding: 18, borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 950 }}>Détail du site</div>
            <div style={{ marginTop: 6, fontSize: 12, color: "rgba(229,231,235,0.64)" }}>Vue opérationnelle enrichie</div>
          </div>
          <ActionButton label="Fermer" onClick={onClose} />
        </div>

        <div style={{ padding: 18, overflowY: "auto", display: "grid", gap: 14 }}>
          {loading ? <div style={{ color: "rgba(229,231,235,0.72)", fontSize: 13 }}>Chargement du détail site...</div> : null}

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
            <div style={{ fontSize: 22, fontWeight: 950, lineHeight: 1.1 }}>{site.nom_site || "Site sans nom"}</div>
            <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span style={pill(details?.site?.statut_global === "CRITICAL" ? "rgba(239,68,68,0.18)" : details?.site?.statut_global === "WARNING" ? "rgba(245,158,11,0.18)" : "rgba(34,197,94,0.18)")}>
                {details?.site?.statut_global || "Stable"}
              </span>
              <span style={pill("rgba(59,130,246,0.18)")}>{site.code || "—"}</span>
              <span style={pill("rgba(168,85,247,0.18)")}>{site.technologie || "—"}</span>
              <span style={pill("rgba(245,158,11,0.18)")}>Criticité {details?.site?.criticite_score ?? 0}</span>
              {site.zone_defense ? <span style={pill("rgba(17,24,39,0.60)")}>🛡️ Défense</span> : null}
              {site.statut_operationnel ? <span style={pill("rgba(59,130,246,0.16)")}>{site.statut_operationnel}</span> : null}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <StatRow label="Équipements" value={details?.site?.equipements_count ?? 0} tone="violet" />
            <StatRow label="Structures" value={details?.site?.structures_count ?? 0} tone="blue" />
            <StatRow label="Rectifs" value={rectifCount(details?.site || site)} tone="orange" />
            <StatRow label="Anomalies" value={details?.site?.anomalies_count ?? 0} tone="red" />
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16, display: "grid", gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 900 }}>Informations principales</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Code :</strong> {site.code || "—"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Technologie :</strong> {site.technologie || "—"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Gouvernorat :</strong> {site.gouvernorat || "—"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Zone :</strong> {site.zone_gouvernementale || "—"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Type d’installation :</strong> {site.type_installation || "—"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}><strong>Technicien lié :</strong> {details?.technicien_lie || site.created_by_name || "Non affecté"}</div>
            <div style={{ fontSize: 13, color: "rgba(229,231,235,0.78)" }}>
              <strong>Position :</strong>{" "}
              {hasLocation ? `${site.location_geojson!.coordinates[1].toFixed(5)}, ${site.location_geojson!.coordinates[0].toFixed(5)}` : "Aucune position"}
            </div>
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16, display: "grid", gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 900 }}>Actions rapides</div>
            <ActionButton label="Voir fiche complète" tone="primary" onClick={onOpenSite} />
            <ActionButton label="Créer rectif" tone="warning" onClick={onCreateRectif} />
            <ActionButton label="Affecter technicien" tone="success" onClick={onAssignTech} />
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 10 }}>Équipements liés</div>
            {details?.equipements?.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {details.equipements.slice(0, 6).map((eq) => (
                  <div key={eq.id} style={{ padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                    <div style={{ fontWeight: 800 }}>{eq.type_equipement || `Équipement #${eq.id}`}</div>
                    <div style={{ marginTop: 5, fontSize: 12, color: "rgba(229,231,235,0.68)" }}>État : {eq.etat || "—"}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucun équipement lié.</div>
            )}
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 10 }}>Structures liées</div>
            {details?.structures?.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {details.structures.slice(0, 6).map((st) => (
                  <div key={st.id} style={{ padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                    <div style={{ fontWeight: 800 }}>{st.type_structure || `Structure #${st.id}`}</div>
                    <div style={{ marginTop: 5, fontSize: 12, color: "rgba(229,231,235,0.68)" }}>État : {st.etat_physique || "—"}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucune structure liée.</div>
            )}
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 10 }}>Rectifs liés</div>
            {siteRectifs.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {siteRectifs.slice(0, 6).map((it) => (
                  <div key={it.id} style={{ padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                    <div style={{ fontWeight: 800 }}>{it.titre || `Rectif #${it.id}`}</div>
                    <div style={{ marginTop: 5, display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <span style={pill("rgba(245,158,11,0.18)")}>{it.priorite || "—"}</span>
                      <span style={pill("rgba(59,130,246,0.18)")}>{it.statut || "—"}</span>
                      {it.type_rectif ? <span style={pill("rgba(168,85,247,0.18)")}>{it.type_rectif}</span> : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucun rectif lié.</div>
            )}
          </div>

          <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 10 }}>Historique du site</div>
            {details?.historique?.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {details.historique.slice(0, 10).map((item) => (
                  <div key={item.id} style={{ padding: 12, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ fontWeight: 800 }}>{item.description || item.action}</div>
                      <span style={severityPill(item.severity)}>{item.severity}</span>
                    </div>
                    <div style={{ marginTop: 5, fontSize: 12, color: "rgba(229,231,235,0.68)" }}>
                      {item.user_name} • {new Date(item.timestamp).toLocaleString("fr-FR")}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucun historique disponible.</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function AdminDashboardView({ user }: { user: StoredUser }) {
  const navigate = useNavigate();
  const isMobile = window.innerWidth < 1024;

  const [loading, setLoading] = useState(true);
  const [techniciens, setTechniciens] = useState<TechnicienLive[]>([]);
  const [selectedTechnician, setSelectedTechnician] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedTechnology, setSelectedTechnology] = useState<string>("all");
  const [selectedOperationalStatus, setSelectedOperationalStatus] = useState<string>("all");
  const [showTechList, setShowTechList] = useState(false);
  const [selectedSite, setSelectedSite] = useState<SitePanelData | null>(null);
  const [showSitePanel, setShowSitePanel] = useState(false);

  const [sites, setSites] = useState<Site[]>([]);
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [rectifs, setRectifs] = useState<Rectif[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [siteDetails, setSiteDetails] = useState<SiteDetailsResponse | null>(null);
  const [siteDetailsLoading, setSiteDetailsLoading] = useState(false);
  const [mapMode, setMapMode] = useState<MapMode>("standard");
  const [activeLayer, setActiveLayer] = useState<LayerKey>("plan");

  const [stats, setStats] = useState<DashboardStats>({
    sites: 0,
    equipements: 0,
    rectifs: 0,
    rectifs_a_faire: 0,
    rectifs_en_cours: 0,
    rectifs_terminees: 0,
  });

  const fetchTechniciens = async () => {
    try {
      const res = await api.get("/techniciens/live/");
      setTechniciens(res.data ?? []);
    } catch (error) {
      console.error("Erreur chargement techniciens:", error);
    }
  };

  const fetchActivityFeed = async () => {
    try {
      const res = await api.get("/activity-feed/");
      setActivityFeed(res.data ?? []);
    } catch (error) {
      console.error("Erreur chargement activity feed:", error);
      setActivityFeed([]);
    }
  };

  const sendHeartbeat = () => {
    if (!navigator.geolocation) {
      api.post("/techniciens/heartbeat/", {}).catch((err) => console.error("Erreur heartbeat:", err));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await api.post("/techniciens/heartbeat/", {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        } catch (error) {
          console.error("Erreur heartbeat géolocalisé:", error);
        }
      },
      async () => {
        try {
          await api.post("/techniciens/heartbeat/", {});
        } catch (error) {
          console.error("Erreur heartbeat sans géolocalisation:", error);
        }
      }
    );
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const [dashboardRes, sRes, eRes, rRes] = await Promise.all([
        getDashboard(),
        getSites(),
        getEquipements(),
        getRectifs(),
      ]);

      const rectifData: Rectif[] = rRes.data ?? [];
      setSites(sRes.data ?? []);
      setEquipements(eRes.data ?? []);
      setStats(normalizeStats(dashboardRes.data, rectifData));
    } catch (e) {
      console.error(e);

      try {
        const [sRes, eRes, rRes] = await Promise.all([
          getSites(),
          getEquipements(),
          getRectifs(),
        ]);

        const sitesData: Site[] = sRes.data ?? [];
        const equipData: Equipement[] = eRes.data ?? [];
        const rectifData: Rectif[] = rRes.data ?? [];

        setSites(sitesData);
        setEquipements(equipData);
       
  
        setStats({
          sites: sitesData.length,
          equipements: equipData.length,
          rectifs: rectifData.length,
          rectifs_a_faire: rectifData.filter((x) => ["A_FAIRE", "OUVERT"].includes((x.statut || "").toUpperCase())).length,
          rectifs_en_cours: rectifData.filter((x) => (x.statut || "").toUpperCase() === "EN_COURS").length,
          rectifs_terminees: rectifData.filter((x) => ["TERMINE", "CLOTURE"].includes((x.statut || "").toUpperCase())).length,
        });
      } catch (fallbackError) {
        console.error(fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  const openSiteDetails = async (siteId: number) => {
    setShowSitePanel(true);
    setSiteDetailsLoading(true);

    try {
      const res = await api.get(`/sites/${siteId}/details/`);
      setSiteDetails(res.data ?? null);
      setSelectedSite(res.data?.site ?? null);
    } catch (error) {
      console.error("Erreur chargement détail site:", error);
      const fallback = sites.find((s) => s.id === siteId) || null;
      setSelectedSite(fallback);
      setSiteDetails(null);
    } finally {
      setSiteDetailsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    fetchTechniciens();
    fetchActivityFeed();

    const interval = setInterval(() => {
      fetchTechniciens();
      fetchActivityFeed();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    sendHeartbeat();
    const interval = setInterval(() => sendHeartbeat(), 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredTechniciens = useMemo(() => {
    return techniciens.filter((tech) => {
      if (selectedTechnician !== "all" && tech.id !== Number(selectedTechnician)) return false;
      if (selectedStatus === "online" && !tech.is_online) return false;
      if (selectedStatus === "offline" && tech.is_online) return false;
      return true;
    });
  }, [techniciens, selectedTechnician, selectedStatus]);

  const filteredSites = useMemo(() => {
    return sites.filter((site) => {
      if (selectedTechnology !== "all" && (site.technologie || "").toUpperCase() !== selectedTechnology.toUpperCase()) return false;

      if (selectedTechnician !== "all" && site.created_by !== null && site.created_by !== undefined && Number(site.created_by) !== Number(selectedTechnician)) return false;

      if (selectedOperationalStatus !== "all" && (site.statut_operationnel || "").toUpperCase() !== selectedOperationalStatus.toUpperCase()) return false;

      return true;
    });
  }, [sites, selectedTechnology, selectedTechnician, selectedOperationalStatus]);

  const techStats = useMemo(() => {
    const m = new Map<string, number>();
    filteredSites.forEach((s) => {
      const key = (s.technologie || "—").toUpperCase();
      m.set(key, (m.get(key) ?? 0) + 1);
    });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [filteredSites]);

  const equipStats = useMemo(() => {
    const states = equipements.map((e) => normalizeEquipState(e.etat));
    return {
      ok: states.filter((s) => s === "OK").length,
      maint: states.filter((s) => s === "MAINTENANCE").length,
      bad: states.filter((s) => s === "DEFECTUEUX").length,
      total: equipements.length,
    };
  }, [equipements]);

  const onlineCount = techniciens.filter((t) => t.is_online).length;
  const offlineCount = techniciens.filter((t) => !t.is_online).length;
  const visibleSitesCount = filteredSites.length;
  const visibleTechCount = filteredTechniciens.length;
  const defenseSites = filteredSites.filter((s) => s.zone_defense || s.niveau_criticite === "MILITAIRE").length;
  const downSites = filteredSites.filter((s) => ["HORS_LIGNE", "PANNE"].includes((s.statut_operationnel || "").toUpperCase())).length;
  const maintenanceSites = filteredSites.filter((s) => (s.statut_operationnel || "").toUpperCase() === "MAINTENANCE").length;

  const mapSites = filteredSites.filter((s) => s.location_geojson && Array.isArray(s.location_geojson.coordinates) && s.location_geojson.coordinates.length === 2);
  const mapTechs = filteredTechniciens.filter((t) => t.last_latitude !== null && t.last_longitude !== null);

  const mapCenter: [number, number] = useMemo(() => {
    if (selectedTechnician !== "all") {
      const focusedTech = techniciens.find((t) => t.id === Number(selectedTechnician));
      if (focusedTech?.last_latitude !== null && focusedTech?.last_longitude !== null && focusedTech?.last_latitude !== undefined && focusedTech?.last_longitude !== undefined) {
        return [focusedTech.last_latitude, focusedTech.last_longitude];
      }
    }

    if (mapSites.length > 0) {
      const [lng, lat] = mapSites[0].location_geojson!.coordinates;
      return [lat, lng];
    }

    if (mapTechs.length > 0) return [mapTechs[0].last_latitude!, mapTechs[0].last_longitude!];

    return [36.8065, 10.1815];
  }, [selectedTechnician, techniciens, mapSites, mapTechs]);

  const criticalSites = useMemo<RiskSite[]>(() => {
    return filteredSites
      .map((site) => {
        const missingLocation = !site.location_geojson || !Array.isArray(site.location_geojson.coordinates) || site.location_geojson.coordinates.length !== 2;
        const missingTechnologie = !site.technologie;
        const missingInstallation = !site.type_installation;
        const missingOwner = !site.created_by_name;
        const isDown = ["HORS_LIGNE", "PANNE"].includes((site.statut_operationnel || "").toUpperCase());
        const isDefense = site.zone_defense || site.niveau_criticite === "MILITAIRE";

        let score = 0;
        if (missingLocation) score += 35;
        if (missingTechnologie) score += 15;
        if (missingInstallation) score += 12;
        if (missingOwner) score += 8;
        if (isDown) score += 40;
        if (isDefense) score += 35;

        if ((site.criticite_score ?? 0) > score) score = site.criticite_score ?? score;

        let riskLabel: "Critique" | "Surveillance" | "Stable" = "Stable";
        if (score >= 70 || site.statut_global === "CRITICAL") riskLabel = "Critique";
        else if (score >= 15 || site.statut_global === "WARNING") riskLabel = "Surveillance";

        const anomalies = [
          missingLocation ? "position" : null,
          missingTechnologie ? "technologie" : null,
          missingInstallation ? "installation" : null,
          missingOwner ? "affectation" : null,
          isDown ? "hors ligne/panne" : null,
          isDefense ? "zone défense" : null,
        ].filter(Boolean).join(", ");

        return {
          id: site.id,
          nom_site: site.nom_site || "Site",
          code: site.code || "—",
          technologie: site.technologie || "—",
          gouvernorat: site.gouvernorat || "—",
          score,
          riskLabel,
          anomalies,
        };
      })
      .filter((site) => site.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7);
  }, [filteredSites]);

  const operationAlerts = useMemo(() => {
    const items: Array<{ label: string; tone: "green" | "orange" | "red" | "blue" | "default" }> = [];

    if (onlineCount === 0 && techniciens.length > 0) items.push({ label: "Aucun technicien n'est actuellement en ligne.", tone: "red" });
    if (offlineCount > 0) items.push({ label: `${offlineCount} technicien(s) sont hors ligne.`, tone: "orange" });
    if (equipStats.bad > 0) items.push({ label: `${equipStats.bad} équipement(s) défectueux à traiter.`, tone: "red" });
    if (stats.rectifs_a_faire > 0) items.push({ label: `${stats.rectifs_a_faire} rectif(s) à faire nécessitent un suivi.`, tone: "orange" });
    if (downSites > 0) items.push({ label: `${downSites} site(s) hors ligne ou en panne.`, tone: "red" });
    if (defenseSites > 0) items.push({ label: `${defenseSites} site(s) en zone Défense / militaire.`, tone: "blue" });

    const noPosition = techniciens.filter((t) => t.last_latitude === null || t.last_longitude === null).length;
    if (noPosition > 0) items.push({ label: `${noPosition} technicien(s) sans position reçue.`, tone: "blue" });
    if (filteredSites.length === 0) items.push({ label: "Aucun site ne correspond aux filtres actuels.", tone: "default" });
    if (items.length === 0) items.push({ label: "Aucune alerte critique pour le moment.", tone: "green" });

    return items;
  }, [onlineCount, offlineCount, techniciens, equipStats.bad, stats.rectifs_a_faire, filteredSites.length, downSites, defenseSites]);

  const smartInsights = useMemo(() => {
    const items: string[] = [];
    const dominantTech = techStats[0];

    if (dominantTech) items.push(`${dominantTech[0]} domine actuellement la vue avec ${dominantTech[1]} site(s).`);
    if (visibleSitesCount > 0) items.push(`${Math.round((mapSites.length / visibleSitesCount) * 100)}% des sites visibles possèdent une position cartographique exploitable.`);
    if (onlineCount > 0) items.push(`${onlineCount} technicien(s) actifs peuvent être suivis en temps réel sur la carte.`);
    else if (techniciens.length > 0) items.push("Aucun technicien actif en temps réel n'est détecté pour le moment.");
    if (criticalSites.length > 0) items.push(`${criticalSites.length} site(s) présentent des champs critiques manquants ou sensibles.`);
    if (equipStats.bad > 0) items.push(`Le parc contient ${equipStats.bad} équipement(s) en état défectueux.`);
    if (defenseSites > 0) items.push(`${defenseSites} site(s) nécessitent un traitement spécial Défense / accès sensible.`);
    if (items.length === 0) items.push("Les indicateurs sont stables. Aucun insight majeur détecté.");

    return items.slice(0, 6);
  }, [techStats, visibleSitesCount, mapSites.length, onlineCount, techniciens.length, criticalSites.length, equipStats.bad, defenseSites]);

  const rectifsAFaire = stats.rectifs_a_faire;
  const rectifsEnCours = stats.rectifs_en_cours;
  const rectifsTerminees = stats.rectifs_terminees;
  const timelineItems = activityFeed.slice(0, 12);
  const activeTile = MAP_LAYERS[activeLayer];

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        color: "#e5e7eb",
        background: "radial-gradient(1200px 600px at 15% 0%, rgba(59,130,246,0.14), transparent 60%), radial-gradient(800px 500px at 85% 0%, rgba(168,85,247,0.10), transparent 55%), #08111f",
      }}
    >
      <TechnicianDrawer open={showTechList} onClose={() => setShowTechList(false)} techniciens={techniciens} onFocusTechnician={(techId) => setSelectedTechnician(String(techId))} />

      <SiteDetailsDrawer
        open={showSitePanel}
        site={selectedSite}
        details={siteDetails}
        loading={siteDetailsLoading}
        onClose={() => {
          setShowSitePanel(false);
          setSelectedSite(null);
          setSiteDetails(null);
        }}
        onOpenSite={() => {
          if (selectedSite?.id) navigate(`/sites/${selectedSite.id}`);
        }}
        onCreateRectif={() => {
          if (selectedSite?.id) navigate(`/rectifs/new?site=${selectedSite.id}`);
        }}
        onAssignTech={() => {
          if (selectedSite?.id) navigate(`/sites/${selectedSite.id}/assign`);
        }}
      />

      <div
        style={{
          height: 72,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(8, 14, 24, 0.86)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", paddingLeft: 12, }}>
          <img
    src="/sotetel-logo.png"
    alt="SOTETEL"
    style={{
      height: 62,
      objectFit: "contain",
    }}
  />
          <div style={{ fontSize: 18, fontWeight: 950 }}>GeoCloud360 Command Center</div>
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>Pilotage géospatial et supervision terrain</div>
          <span style={pill("rgba(168,85,247,0.18)")}>{user.nom_complet || user.email || "Admin"}</span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
         <button
  onClick={() => {
    refresh();
    fetchTechniciens();
    fetchActivityFeed();
    sendHeartbeat();
  }}
  style={{
    cursor: "pointer",
    fontSize: 12,
    padding: "10px 14px",
    borderRadius: 999,
    border: loading
      ? "1px solid rgba(245,158,11,0.35)"
      : "1px solid rgba(34,197,94,0.35)",
    background: loading
      ? "rgba(245,158,11,0.14)"
      : "rgba(34,197,94,0.14)",
    color: "#e5e7eb",
    fontWeight: 800,
  }}
>
  {loading ? "⏳ Synchronisation..." : " Plateforme à jour"}
</button>
          <ActionButton label="💬 Messagerie" tone="primary" onClick={() => navigate("/messagerie")} />
          <ActionButton label="👥 Techniciens live" tone="success" onClick={() => setShowTechList(true)} />
          <ActionButton
            label="Actualiser"
            onClick={() => {
              refresh();
              fetchTechniciens();
              fetchActivityFeed();
              sendHeartbeat();
            }}
          />
          <ActionButton label="← Retour" onClick={() => navigate(-1)} />
        </div>
      </div>

      <div
  style={{
    width: "100%",
    margin: 0,
    padding: 12,
    boxSizing: "border-box",
  }}
>
        <div
          style={{
            ...shellCard(true),
            padding: 18,
            marginBottom: 14,
            background: "linear-gradient(135deg, rgba(10,16,28,0.94), rgba(14,23,40,0.92) 55%, rgba(22,35,58,0.88))",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.35fr 0.65fr", gap: 18, alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 26, fontWeight: 950, lineHeight: 1.1 }}>Console de supervision infrastructure</div>
              <div style={{ marginTop: 10, maxWidth: 800, lineHeight: 1.7, color: "rgba(229,231,235,0.74)", fontSize: 14 }}>
                Vue centralisée des sites GSM, des rectifs, des équipes terrain et des priorités opérationnelles. Les couches cartographiques permettent de basculer rapidement entre plan, satellite, relief et mode sombre.
              </div>
              <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span style={pill("rgba(59,130,246,0.18)")}>{stats.sites} sites</span>
                <span style={pill("rgba(34,197,94,0.18)")}>{onlineCount} techniciens actifs</span>
                <span style={pill("rgba(245,158,11,0.18)")}>{rectifsAFaire} rectifs à faire</span>
                <span style={pill("rgba(239,68,68,0.18)")}>{equipStats.bad} équipements défectueux</span>
                <span style={pill("rgba(17,24,39,0.65)")}>🛡️ {defenseSites} sites Défense</span>
              </div>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <StatRow label="Sites visibles" value={visibleSitesCount} tone="blue" />
              <StatRow label="Techniciens filtrés" value={visibleTechCount} tone="green" />
              <StatRow label="Sites géolocalisés" value={mapSites.length} tone="violet" />
              <StatRow label="Sites hors ligne/panne" value={downSites} tone={downSites > 0 ? "red" : "green"} />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: window.innerWidth < 768 ? "1fr" : window.innerWidth < 1280 ? "repeat(3, minmax(0, 1fr))" : "repeat(6, minmax(0, 1fr))",
            gap: 14,
          }}
        >
          <KpiCard title="Sites" value={stats.sites} hint="Infrastructure totale" mini={`${mapSites.length} géolocalisés`} accent="blue" icon="📡" />
          <KpiCard title="Équipements" value={stats.equipements} hint="Inventaire technique" mini={`${equipStats.bad} défectueux`} accent="violet" icon="🧰" />
          <KpiCard title="Rectifs à faire" value={rectifsAFaire} hint="Affectations ouvertes" mini={`${rectifsEnCours} en cours`} accent="orange" icon="🛠️" />
          <KpiCard title="Sites sensibles" value={defenseSites} hint="Défense / militaire" mini={`${maintenanceSites} maintenance`} accent={defenseSites > 0 ? "red" : "green"} icon="🛡️" />
          <KpiCard title="Techniciens en ligne" value={onlineCount} hint="Présents dans l'application" mini={`${mapTechs.length} positionnés`} accent="green" icon="👥" />
          <KpiCard title="Hors ligne" value={offlineCount} hint="Dernière activité expirée" mini={`${techniciens.length} total`} accent={offlineCount > 0 ? "red" : "orange"} icon="🔴" />
        </div>

        <div style={{ height: 14 }} />

        <div style={shellCard()}>
          <SectionTitle
            title="Pilotage opérationnel"
            subtitle="Filtres temps réel et actions rapides pour explorer l'infrastructure"
            right={
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <ActionButton label="Voir techniciens" tone="primary" onClick={() => setShowTechList(true)} />
                <ActionButton
                  label="Réinitialiser filtres"
                  onClick={() => {
                    setSelectedTechnician("all");
                    setSelectedStatus("all");
                    setSelectedTechnology("all");
                    setSelectedOperationalStatus("all");
                    setMapMode("standard");
                  }}
                />
                <ActionButton label="Sites critiques" tone="warning" onClick={() => setMapMode("criticite")} />
              </div>
            }
          />

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(5, 1fr)", gap: 12, alignItems: "end" }}>
            <div>
              <div style={{ fontSize: 12, marginBottom: 6, color: "rgba(229,231,235,0.75)" }}>Filtrer par technicien</div>
              <select value={selectedTechnician} onChange={(e) => setSelectedTechnician(e.target.value)} style={inputSelectStyle}>
                <option value="all">Tous les techniciens</option>
                {techniciens.map((tech) => <option key={tech.id} value={tech.id}>{tech.nom_complet}</option>)}
              </select>
            </div>

            <div>
              <div style={{ fontSize: 12, marginBottom: 6, color: "rgba(229,231,235,0.75)" }}>Statut technicien</div>
              <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} style={inputSelectStyle}>
                <option value="all">Tous les statuts</option>
                <option value="online">En ligne</option>
                <option value="offline">Hors ligne</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: 12, marginBottom: 6, color: "rgba(229,231,235,0.75)" }}>Technologie</div>
              <select value={selectedTechnology} onChange={(e) => setSelectedTechnology(e.target.value)} style={inputSelectStyle}>
                <option value="all">Toutes les technologies</option>
                <option value="2G">2G</option>
                <option value="3G">3G</option>
                <option value="4G">4G</option>
                <option value="5G">5G</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: 12, marginBottom: 6, color: "rgba(229,231,235,0.75)" }}>Statut site</div>
              <select value={selectedOperationalStatus} onChange={(e) => setSelectedOperationalStatus(e.target.value)} style={inputSelectStyle}>
                <option value="all">Tous les statuts</option>
                <option value="EN_LIGNE">En ligne</option>
                <option value="HORS_LIGNE">Hors ligne</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="PANNE">Panne</option>
                <option value="PROBLEME_VOISINAGE">Problème voisinage</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: 12, marginBottom: 6, color: "rgba(229,231,235,0.75)" }}>Mode carte</div>
              <select value={mapMode} onChange={(e) => setMapMode(e.target.value as MapMode)} style={inputSelectStyle}>
                <option value="standard">Technologie</option>
                <option value="criticite">Criticité</option>
                <option value="rectifs">Rectifs</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ height: 14 }} />

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.7fr 0.9fr", gap: 14, alignItems: "start" }}>
          <div style={{ display: "grid", gap: 14 }}>
            <div style={shellCard(true)}>
              <SectionTitle
                title="Carte opérationnelle"
                subtitle={`Couche active : ${activeTile.icon} ${activeTile.label} • Mode : ${mapMode}`}
                right={
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span style={pill("rgba(34,197,94,0.18)")}>{onlineCount} en ligne</span>
                    <span style={pill("rgba(239,68,68,0.18)")}>{offlineCount} hors ligne</span>
                    <span style={pill("rgba(59,130,246,0.18)")}>{visibleSitesCount} site(s)</span>
                  </div>
                }
              />

              <div style={{ height: 660, borderRadius: 20, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)", position: "relative" }}>
                <MapContainer center={mapCenter} zoom={7} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
  <TileLayer key={activeLayer} attribution={activeTile.attribution} url={activeTile.url} />

  <ScaleControl position="bottomleft" />
  <MapFlyTo center={mapCenter} />

  <MiniMapControl />
  <EasyPrintControl />

  <CriticiteHeatmap sites={mapSites} visible={mapMode === "criticite"} />

  {mapSites.map((site) => {
    const [lng, lat] = site.location_geojson!.coordinates;
    const score = site.criticite_score ?? 0;
    const rectifLevel = rectifCount(site);

    const circleColor =
      mapMode === "criticite"
        ? score >= 70 || site.zone_defense
          ? "#ef4444"
          : score >= 40
          ? "#f59e0b"
          : "#22c55e"
        : mapMode === "rectifs"
        ? rectifLevel >= 3
          ? "#ef4444"
          : rectifLevel >= 1
          ? "#3b82f6"
          : "#64748b"
        : siteColorByTech(site.technologie);

    const circleRadius =
      mapMode === "criticite"
        ? Math.max(220, (score || (site.zone_defense ? 60 : 10)) * 11)
        : mapMode === "rectifs"
        ? Math.max(190, rectifLevel * 200)
        : site.zone_defense
        ? 360
        : 180;

    return (
      <Circle
        key={`circle-site-${site.id}`}
        center={[lat, lng]}
        radius={circleRadius}
        pathOptions={{
          color: circleColor,
          fillColor: circleColor,
          fillOpacity: mapMode === "standard" ? 0.05 : 0.12,
          weight: 1,
        }}
      />
    );
  })}

  <MarkerClusterLayer sites={mapSites} openSiteDetails={openSiteDetails} />

  {mapTechs.map((tech) => (
    <Marker
      key={`tech-${tech.id}`}
      position={[tech.last_latitude!, tech.last_longitude!]}
      icon={makeTechnicianIcon(tech.is_online, true)}
    >
      <Popup>
        <div style={{ minWidth: 230 }}>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>{tech.nom_complet}</div>
          <div><strong>Utilisateur :</strong> {tech.email || tech.nom_complet || "—"}</div>
          <div><strong>Statut :</strong> {tech.is_online ? "En ligne" : "Hors ligne"}</div>
          <div><strong>Sites liés :</strong> {tech.sites_count}</div>
          <div>
            <strong>Dernière activité :</strong>{" "}
            {tech.is_online ? "récente" : `hors ligne depuis ${formatOfflineSince(tech.offline_since_seconds)}`}
          </div>
        </div>
      </Popup>
    </Marker>
  ))}

  {mapTechs.map((tech) =>
    tech.is_online ? (
      <Circle
        key={`circle-tech-${tech.id}`}
        center={[tech.last_latitude!, tech.last_longitude!]}
        radius={500}
        pathOptions={{
          color: "#22c55e",
          fillColor: "#22c55e",
          fillOpacity: 0.08,
          weight: 1,
        }}
      />
    ) : null
  )}
</MapContainer>

                <LayerSwitcher active={activeLayer} onChange={setActiveLayer} />
                <MapModeBadge mode={mapMode} onChange={setMapMode} />
              </div>

              <div style={{ marginTop: 12 }}>
                <TechnologyLegend />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))", gap: 14 }}>
              <div style={shellCard()}>
                <SectionTitle title="Santé des équipements" subtitle="Lecture rapide du parc" />
                <div style={{ display: "grid", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>OK</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{equipStats.ok}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={equipStats.ok} max={equipStats.total} color="rgba(34,197,94,0.70)" /></div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>En maintenance</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{equipStats.maint}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={equipStats.maint} max={equipStats.total} color="rgba(245,158,11,0.70)" /></div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>Défectueux</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{equipStats.bad}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={equipStats.bad} max={equipStats.total} color="rgba(239,68,68,0.72)" /></div>
                  </div>
                </div>
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Flux des rectifs" subtitle="Suivi opérationnel" />
                <div style={{ display: "grid", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>À faire</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{rectifsAFaire}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={rectifsAFaire} max={stats.rectifs || 1} color="rgba(245,158,11,0.72)" /></div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>En cours</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{rectifsEnCours}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={rectifsEnCours} max={stats.rectifs || 1} color="rgba(59,130,246,0.72)" /></div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}><span style={{ fontWeight: 900 }}>Terminés</span><span style={{ color: "rgba(229,231,235,0.75)" }}>{rectifsTerminees}</span></div>
                    <div style={{ marginTop: 6 }}><Bar value={rectifsTerminees} max={stats.rectifs || 1} color="rgba(34,197,94,0.72)" /></div>
                  </div>
                </div>
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Actions rapides" subtitle="Commandes opérationnelles" />
                <div style={{ display: "grid", gap: 10 }}>
                  <ActionButton label="Ouvrir équipe terrain" tone="success" onClick={() => setShowTechList(true)} />
                  <ActionButton label="Montrer techniciens hors ligne" tone="danger" onClick={() => setSelectedStatus("offline")} />
                  <ActionButton label="Focus 5G" tone="primary" onClick={() => setSelectedTechnology("5G")} />
                  <ActionButton label="Carte satellite" tone="warning" onClick={() => setActiveLayer("satellite")} />
                  <ActionButton label="Actualiser supervision" onClick={() => { refresh(); fetchTechniciens(); fetchActivityFeed(); }} />
                </div>
              </div>
            </div>

            <div style={shellCard()}>
              <SectionTitle title="Sites à surveiller" subtitle="Détection rapide des fiches sensibles" right={<span style={pill("rgba(245,158,11,0.18)")}>{criticalSites.length} priorité(s)</span>} />

              {criticalSites.length === 0 ? (
                <div style={{ color: "rgba(229,231,235,0.72)", fontSize: 13 }}>Aucun site prioritaire détecté pour les filtres courants.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 10px", fontSize: 13 }}>
                    <thead>
                      <tr style={{ color: "rgba(229,231,235,0.60)", textAlign: "left" }}>
                        <th style={{ padding: "0 10px 6px 10px" }}>Site</th>
                        <th style={{ padding: "0 10px 6px 10px" }}>Technologie</th>
                        <th style={{ padding: "0 10px 6px 10px" }}>Gouvernorat</th>
                        <th style={{ padding: "0 10px 6px 10px" }}>Risque</th>
                        <th style={{ padding: "0 10px 6px 10px" }}>Anomalies</th>
                      </tr>
                    </thead>
                    <tbody>
                      {criticalSites.map((site) => (
                        <tr key={site.id} onClick={() => openSiteDetails(site.id)} style={{ cursor: "pointer" }}>
                          <td style={{ padding: 12, borderTopLeftRadius: 14, borderBottomLeftRadius: 14, background: "rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)", borderLeft: "1px solid rgba(255,255,255,0.06)" }}>
                            <div style={{ fontWeight: 900 }}>{site.nom_site}</div>
                            <div style={{ marginTop: 4, color: "rgba(229,231,235,0.62)" }}>{site.code}</div>
                          </td>
                          <td style={{ padding: 12, background: "rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>{site.technologie}</td>
                          <td style={{ padding: 12, background: "rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>{site.gouvernorat}</td>
                          <td style={{ padding: 12, background: "rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                            <span style={pill(site.riskLabel === "Critique" ? "rgba(239,68,68,0.18)" : site.riskLabel === "Surveillance" ? "rgba(245,158,11,0.18)" : "rgba(34,197,94,0.18)")}>
                              {site.riskLabel} • {site.score}
                            </span>
                          </td>
                          <td style={{ padding: 12, borderTopRightRadius: 14, borderBottomRightRadius: 14, background: "rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)", borderRight: "1px solid rgba(255,255,255,0.06)", color: "rgba(229,231,235,0.76)" }}>
                            {site.anomalies || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            <div style={shellCard()}>
              <SectionTitle title="Insights automatiques" subtitle="Lecture intelligente de la situation" />
              <div style={{ display: "grid", gap: 10 }}>
                {smartInsights.map((item, index) => (
                  <div key={index} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)", fontSize: 13, lineHeight: 1.6, color: "rgba(229,231,235,0.78)" }}>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div style={shellCard()}>
              <SectionTitle title="Timeline d’activité" subtitle="Flux réel backend" />
              <div style={{ display: "grid", gap: 10, maxHeight: 430, overflowY: "auto" }}>
                {timelineItems.length === 0 ? (
                  <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 13 }}>Aucun événement réel disponible.</div>
                ) : (
                  timelineItems.map((item) => {
                    const tone = item.severity === "critical" ? "rgba(239,68,68,0.18)" : item.severity === "warning" ? "rgba(245,158,11,0.18)" : item.severity === "success" ? "rgba(34,197,94,0.18)" : "rgba(59,130,246,0.18)";
                    return (
                      <div key={item.id} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <div style={{ fontWeight: 900 }}>{item.description || item.action}</div>
                          <span style={pill(tone)}>{item.severity}</span>
                        </div>
                        <div style={{ marginTop: 6, fontSize: 12, color: "rgba(229,231,235,0.68)", lineHeight: 1.6 }}>
                          {item.user_name} • {new Date(item.timestamp).toLocaleString("fr-FR")}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div style={shellCard()}>
              <SectionTitle title="Priorités opérationnelles" subtitle="Alerte et supervision" />
              <div style={{ display: "grid", gap: 10 }}>
                {operationAlerts.map((alert, index) => (
                  <div key={index} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)", display: "flex", alignItems: "start", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ fontSize: 13, lineHeight: 1.6, color: "rgba(229,231,235,0.78)" }}>{alert.label}</div>
                    <span style={pill(alert.tone === "green" ? "rgba(34,197,94,0.18)" : alert.tone === "orange" ? "rgba(245,158,11,0.18)" : alert.tone === "red" ? "rgba(239,68,68,0.18)" : alert.tone === "blue" ? "rgba(59,130,246,0.18)" : "rgba(255,255,255,0.06)")}>
                      {alert.tone}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={shellCard()}>
              <SectionTitle title="Répartition des sites" subtitle="Vue par technologie" />
              {techStats.length === 0 ? (
                <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 12 }}>Aucun site.</div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {techStats.map(([k, v]) => (
                    <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)" }}>
                      <span style={pill("rgba(168,85,247,0.18)")}>{k}</span>
                      <div style={{ width: 140 }}><Bar value={v} max={filteredSites.length || 1} color="rgba(168,85,247,0.70)" /></div>
                      <div style={{ fontWeight: 950 }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={shellCard()}>
              <SectionTitle title="Équipe terrain" subtitle="Disponibilité temps réel" right={<ActionButton label="Voir tous" tone="primary" onClick={() => setShowTechList(true)} />} />
              <div style={{ display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <span style={pill("rgba(34,197,94,0.18)")}>{onlineCount} en ligne</span>
                <span style={pill("rgba(239,68,68,0.18)")}>{offlineCount} hors ligne</span>
              </div>

              {filteredTechniciens.length === 0 ? (
                <div style={{ color: "rgba(229,231,235,0.70)", fontSize: 12 }}>Aucun technicien à afficher.</div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {filteredTechniciens.slice(0, 4).map((tech) => (
                    <div key={tech.id} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                        <div>
                          <div style={{ fontWeight: 900 }}>{tech.nom_complet}</div>
                          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>@{tech.username}</div>
                        </div>
                        <span style={pill(tech.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)")}>{tech.is_online ? "En ligne" : "Hors ligne"}</span>
                      </div>
                      <div style={{ marginTop: 10, display: "grid", gap: 5, fontSize: 12, color: "rgba(229,231,235,0.75)" }}>
                        <div>Sites liés : {tech.sites_count}</div>
                        <div>Dernière activité : {tech.is_online ? "récente" : `il y a ${formatOfflineSince(tech.offline_since_seconds)}`}</div>
                        <div>
                          Position :{" "}
                          {tech.last_latitude !== null && tech.last_longitude !== null
                            ? `${tech.last_latitude.toFixed(5)}, ${tech.last_longitude.toFixed(5)}`
                            : "Aucune position"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ height: 18 }} />
      </div>
    </div>
  );
}