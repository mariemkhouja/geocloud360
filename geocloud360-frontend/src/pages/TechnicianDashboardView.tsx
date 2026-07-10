import { useEffect, useMemo, useState } from "react";
import api, { getSites, getEquipements, getRectifs } from "../services/api";
import { useNavigate } from "react-router-dom";
import { ScaleControl, useMap } from "react-leaflet";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import "leaflet.heat";
import "leaflet-minimap";
import "leaflet-easyprint";

import type { StoredUser } from "./Dashboard";

type EtatEquip =
  | "OK"
  | "Défectueux"
  | "En maintenance"
  | "DEFECTUEUX"
  | "MAINTENANCE";

type MapLayerKey = "osm" | "hot" | "satellite" | "relief" | "dark";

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
}

interface Equipement {
  id: number;
  etat: EtatEquip | string;
  site?: number | string | null;
  type_equipement?: string;
}

interface Rectif {
  id: number;
  titre?: string;
  description?: string;
  type_rectif?: string;
  statut?: "A_FAIRE" | "EN_COURS" | "TERMINE" | "ANNULE" | string;
  priorite?: "BASSE" | "MOYENNE" | "HAUTE" | "CRITIQUE" | string;
  assignee?: number | string | null;
  assignee_name?: string;
  site?: number | string | null;
  equipement?: number | string | null;
  created_by?: number | string | null;
  date_affectation?: string;
  date_prevue?: string | null;
  date_debut?: string | null;
  date_cloture?: string | null;
}

interface TechnicienLive {
  id: number;
  email: string;
  nom_complet: string;
  role: string;
  last_seen: string | null;
  last_latitude: number | null;
  last_longitude: number | null;
  is_online: boolean;
  offline_since_seconds: number | null;
  sites_count: number;
}

const MAP_LAYERS: Record<
  MapLayerKey,
  { label: string; icon: string; url: string; attribution: string }
> = {
  osm: {
    label: "OpenStreetMap",
    icon: "🗺️",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
  },
  hot: {
    label: "OSM HOT",
    icon: "🔥",
    url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap HOT",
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
    attribution: "&copy; OpenTopoMap",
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
    border: active
      ? "1px solid rgba(34,197,94,0.35)"
      : "1px solid rgba(255,255,255,0.08)",
    background: active
      ? "linear-gradient(180deg, rgba(14,24,33,0.84), rgba(9,18,28,0.94))"
      : "linear-gradient(180deg, rgba(15,23,42,0.78), rgba(10,16,28,0.88))",
    borderRadius: 20,
    padding: 14,
    backdropFilter: "blur(10px)",
    boxShadow: active
      ? "0 18px 40px rgba(0,0,0,0.28)"
      : "0 10px 30px rgba(0,0,0,0.18)",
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

function FloatingLayerSwitcher({
  activeLayer,
  onChange,
}: {
  activeLayer: MapLayerKey;
  onChange: (layer: MapLayerKey) => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: 18,
        right: 18,
        zIndex: 999,
        display: "grid",
        gap: 10,
        padding: 10,
        borderRadius: 22,
        background: "rgba(10,16,28,0.86)",
        border: "1px solid rgba(255,255,255,0.12)",
        backdropFilter: "blur(14px)",
        boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
      }}
    >
      {(Object.keys(MAP_LAYERS) as MapLayerKey[]).map((key) => {
        const active = activeLayer === key;
        return (
          <button
            key={key}
            title={MAP_LAYERS[key].label}
            onClick={() => onChange(key)}
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              border: active
                ? "1px solid rgba(59,130,246,0.8)"
                : "1px solid rgba(255,255,255,0.08)",
              background: active
                ? "rgba(59,130,246,0.30)"
                : "rgba(255,255,255,0.05)",
              color: "#fff",
              fontSize: 22,
              cursor: "pointer",
              boxShadow: active ? "0 0 0 4px rgba(59,130,246,0.16)" : "none",
            }}
          >
            {MAP_LAYERS[key].icon}
          </button>
        );
      })}
    </div>
  );
}

function TechnicianHeatmap({ sites }: { sites: Site[] }) {
  const map = useMap();

  useEffect(() => {
    const points = sites
      .filter((s) => s.location_geojson?.coordinates)
      .map((s) => {
        const [lng, lat] = s.location_geojson!.coordinates;
        const score = s.criticite_score ?? 20;
        return [lat, lng, Math.max(0.2, score / 100)];
      });

    if (points.length === 0) return;

    const heatLayer = (L as any).heatLayer(points, {
      radius: 32,
      blur: 26,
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
  }, [map, sites]);

  return null;
}

function TechnicianMiniMapControl() {
  const map = useMap();

  useEffect(() => {
    const tileLayer = L.tileLayer(MAP_LAYERS.osm.url, {
      attribution: MAP_LAYERS.osm.attribution,
    });

    const miniMap = new (L.Control as any).MiniMap(tileLayer, {
      toggleDisplay: true,
      minimized: false,
      position: "bottomright",
      width: 150,
      height: 105,
      zoomLevelOffset: -5,
    });

    miniMap.addTo(map);

    return () => {
      miniMap.remove();
    };
  }, [map]);

  return null;
}

function TechnicianEasyPrintControl() {
  const map = useMap();

  useEffect(() => {
    const printer = (L as any).easyPrint({
      title: "Exporter la carte",
      position: "topleft",
      sizeModes: ["Current"],
      filename: "geocloud360-carte-technicien",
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

function TechnicianMarkerClusterLayer({ sites }: { sites: Site[] }) {
  const map = useMap();

  useEffect(() => {
    const clusterGroup = (L as any).markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 44,
    });

    sites.forEach((site) => {
      if (!site.location_geojson?.coordinates) return;

      const [lng, lat] = site.location_geojson.coordinates;

      const marker = L.marker([lat, lng], {
        icon: makeSiteIcon(site),
      });

      marker.bindPopup(`
        <div style="min-width:230px">
          <div style="font-weight:900;margin-bottom:8px">${site.nom_site || "Site"}</div>
          <div><strong>Code :</strong> ${site.code || "—"}</div>
          <div><strong>Technologie :</strong> ${site.technologie || "—"}</div>
          <div><strong>Gouvernorat :</strong> ${site.gouvernorat || "—"}</div>
          <div><strong>Zone :</strong> ${site.zone_gouvernementale || "—"}</div>
          <div><strong>Statut :</strong> ${site.statut_operationnel || "—"}</div>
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
  }, [map, sites]);

  return null;
}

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

function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 12,
        flexWrap: "wrap",
        marginBottom: 12,
      }}
    >
      <div>
        <div style={{ fontSize: 19, fontWeight: 950, lineHeight: 1.15 }}>
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              marginTop: 5,
              fontSize: 12,
              color: "rgba(229,231,235,0.60)",
            }}
          >
            {subtitle}
          </div>
        ) : null}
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
      style={{
        ...shellCard(),
        position: "relative",
        overflow: "hidden",
        minHeight: 118,
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -34,
          top: -34,
          width: 130,
          height: 130,
          borderRadius: "50%",
          background: accents[accent],
          filter: "blur(2px)",
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div>
          <div
            style={{
              fontSize: 12,
              color: "rgba(229,231,235,0.72)",
              fontWeight: 800,
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 28,
              fontWeight: 950,
              letterSpacing: 0.2,
              lineHeight: 1,
            }}
          >
            {value}
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 12,
              color: "rgba(229,231,235,0.60)",
            }}
          >
            {hint}
          </div>
        </div>

        <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
          <span style={{ fontSize: 24 }}>{icon || "●"}</span>
          {mini ? (
            <span
              style={{
                fontSize: 11,
                color: "rgba(229,231,235,0.62)",
                fontWeight: 700,
              }}
            >
              {mini}
            </span>
          ) : null}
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
    default: {
      background: "rgba(255,255,255,0.06)",
      border: "1px solid rgba(255,255,255,0.12)",
    },
    primary: {
      background: "rgba(59,130,246,0.14)",
      border: "1px solid rgba(59,130,246,0.24)",
    },
    success: {
      background: "rgba(34,197,94,0.14)",
      border: "1px solid rgba(34,197,94,0.24)",
    },
    warning: {
      background: "rgba(245,158,11,0.14)",
      border: "1px solid rgba(245,158,11,0.24)",
    },
    danger: {
      background: "rgba(239,68,68,0.14)",
      border: "1px solid rgba(239,68,68,0.24)",
    },
  }[tone];

  return (
    <button
      onClick={onClick}
      style={{
        cursor: "pointer",
        color: "#e5e7eb",
        borderRadius: 12,
        padding: "10px 12px",
        fontSize: 12,
        fontWeight: 900,
        ...styles,
      }}
    >
      {label}
    </button>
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

function makeDotIcon(color: string, size = 18, label?: string) {
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:999px;
        background:${color};
        border:2px solid white;
        display:grid;
        place-items:center;
        color:white;
        font-weight:900;
        font-size:10px;
        box-shadow:0 0 0 4px rgba(0,0,0,0.18);
      ">${label || ""}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -10],
  });
}

function makeSiteIcon(site: Site) {
  if (site.zone_defense || site.niveau_criticite === "MILITAIRE") {
    return makeDotIcon("#111827", 22, "!");
  }

  const status = (site.statut_operationnel || "").toUpperCase();

  if (status === "PANNE" || status === "HORS_LIGNE") {
    return makeDotIcon("#ef4444", 20, "!");
  }

  if (status === "MAINTENANCE") {
    return makeDotIcon("#f59e0b", 20, "⚙");
  }

  return makeDotIcon(siteColorByTech(site.technologie), 18);
}

function makeTechnicianIcon(isOnline: boolean, hasPosition: boolean) {
  if (!hasPosition) return makeDotIcon("#9ca3af", 16);
  return makeDotIcon(isOnline ? "#22c55e" : "#ef4444", 18, "T");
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

function isOpenStatus(status?: string) {
  const s = (status || "").toUpperCase();
  return s === "A_FAIRE" || s === "EN_COURS";
}

function getPriorityWeight(priority?: string) {
  const p = (priority || "").toUpperCase();
  if (p === "CRITIQUE") return 400;
  if (p === "HAUTE") return 300;
  if (p === "MOYENNE") return 200;
  if (p === "BASSE") return 100;
  return 0;
}

function getStatusWeight(status?: string) {
  const s = (status || "").toUpperCase();
  if (s === "A_FAIRE") return 40;
  if (s === "EN_COURS") return 30;
  if (s === "TERMINE") return 0;
  return 10;
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div
      style={{
        borderRadius: 18,
        border: "1px dashed rgba(255,255,255,0.14)",
        background: "rgba(255,255,255,0.03)",
        padding: 20,
      }}
    >
      <div style={{ fontWeight: 900, fontSize: 15 }}>{title}</div>
      <div
        style={{
          marginTop: 8,
          fontSize: 13,
          color: "rgba(229,231,235,0.68)",
          lineHeight: 1.7,
        }}
      >
        {hint}
      </div>
    </div>
  );
}

export default function TechnicianDashboardView({ user }: { user: StoredUser }) {
  const navigate = useNavigate();
  const isMobile = window.innerWidth < 1024;
  const userId = user?.id;

  const [loading, setLoading] = useState(true);
  const [sites, setSites] = useState<Site[]>([]);
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [rectifs, setRectifs] = useState<Rectif[]>([]);
  const [meLive, setMeLive] = useState<TechnicienLive | null>(null);
  const [activeLayer, setActiveLayer] = useState<MapLayerKey>("osm");

  const activeTile = MAP_LAYERS[activeLayer];

  const fetchMeLive = async () => {
    try {
      const res = await api.get("/techniciens/live/");
      const rows: TechnicienLive[] = res.data ?? [];
      const current = rows.find((t) => Number(t.id) === Number(userId)) || null;
      setMeLive(current);
    } catch (error) {
      console.error("Erreur chargement technicien live:", error);
    }
  };

  const sendHeartbeat = () => {
    if (!navigator.geolocation) {
      api.post("/techniciens/heartbeat/", {}).catch((err) => {
        console.error("Erreur heartbeat:", err);
      });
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
      const [sRes, eRes, rRes] = await Promise.all([
        getSites(),
        getEquipements(),
        getRectifs(),
      ]);

      setSites(sRes.data ?? []);
      setEquipements(eRes.data ?? []);
      setRectifs(rRes.data ?? []);

      await fetchMeLive();
    } catch (error) {
      console.error("Erreur chargement dashboard technicien:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    sendHeartbeat();

    const heartbeatInterval = setInterval(() => {
      sendHeartbeat();
    }, 30000);

    const liveInterval = setInterval(() => {
      fetchMeLive();
    }, 30000);

    return () => {
      clearInterval(heartbeatInterval);
      clearInterval(liveInterval);
    };
  }, []);

  const mySites = useMemo(() => {
    return sites.filter((site) => {
      if (userId === undefined || userId === null) return true;
      if (site.created_by === null || site.created_by === undefined) return false;
      return Number(site.created_by) === Number(userId);
    });
  }, [sites, userId]);

  const myRectifs = useMemo(() => {
    return rectifs.filter((r) => {
      if (userId === undefined || userId === null) return true;
      if (r.assignee === null || r.assignee === undefined) return false;
      return Number(r.assignee) === Number(userId);
    });
  }, [rectifs, userId]);

  const mySiteIds = useMemo(() => new Set(mySites.map((s) => s.id)), [mySites]);

  const myEquipements = useMemo(() => {
    return equipements.filter((eq) => {
      if (eq.site === null || eq.site === undefined) return false;
      return mySiteIds.has(Number(eq.site));
    });
  }, [equipements, mySiteIds]);

  const myEquipStats = useMemo(() => {
    const states = myEquipements.map((e) => normalizeEquipState(e.etat));
    return {
      ok: states.filter((s) => s === "OK").length,
      maint: states.filter((s) => s === "MAINTENANCE").length,
      bad: states.filter((s) => s === "DEFECTUEUX").length,
      total: myEquipements.length,
    };
  }, [myEquipements]);

  const rectifsAFaire = myRectifs.filter(
    (r) => (r.statut || "").toUpperCase() === "A_FAIRE"
  ).length;

  const rectifsEnCours = myRectifs.filter(
    (r) => (r.statut || "").toUpperCase() === "EN_COURS"
  ).length;

  const rectifsTermines = myRectifs.filter(
    (r) => (r.statut || "").toUpperCase() === "TERMINE"
  ).length;

  const urgentRectifs = useMemo(() => {
    return myRectifs.filter((r) => {
      const p = (r.priorite || "").toUpperCase();
      return p === "HAUTE" || p === "CRITIQUE";
    });
  }, [myRectifs]);

  const sortedPriorities = useMemo(() => {
    return [...myRectifs]
      .filter((r) => isOpenStatus(r.statut))
      .sort((a, b) => {
        const scoreA = getPriorityWeight(a.priorite) + getStatusWeight(a.statut);
        const scoreB = getPriorityWeight(b.priorite) + getStatusWeight(b.statut);

        if (scoreB !== scoreA) return scoreB - scoreA;

        const dateA = new Date(a.date_affectation || 0).getTime();
        const dateB = new Date(b.date_affectation || 0).getTime();

        return dateB - dateA;
      });
  }, [myRectifs]);

  const nextPriority = sortedPriorities[0] || null;

  const suggestedSite = useMemo(() => {
    if (mySites.length === 0) return null;

    if (nextPriority?.site) {
      const linkedSite = mySites.find(
        (s) => Number(s.id) === Number(nextPriority.site)
      );

      if (linkedSite) return linkedSite;
    }

    const byCriticality = [...mySites].sort(
      (a, b) => (b.criticite_score || 0) - (a.criticite_score || 0)
    );

    return byCriticality[0] || mySites[0];
  }, [mySites, nextPriority]);

  const missionsToday = useMemo(() => sortedPriorities.slice(0, 5), [sortedPriorities]);

  const recentMyActivity = useMemo(() => {
    const items: Array<{
      title: string;
      hint: string;
      tone: "green" | "orange" | "blue" | "red";
    }> = [];

    if (meLive?.is_online) {
      items.push({
        title: "Statut terrain actif",
        hint: `Dernière synchronisation ${formatLastSeen(meLive.last_seen)}`,
        tone: "green",
      });
    }

    sortedPriorities.slice(0, 3).forEach((r) => {
      const p = (r.priorite || "").toUpperCase();

      items.push({
        title: r.titre || `Rectif #${r.id}`,
        hint: `statut ${r.statut || "—"} • priorité ${r.priorite || "—"}`,
        tone: p === "CRITIQUE" ? "red" : p === "HAUTE" ? "orange" : "blue",
      });
    });

    if (items.length === 0) {
      items.push({
        title: "Aucune activité récente",
        hint: "Aucun événement personnel récent à afficher.",
        tone: "blue",
      });
    }

    return items.slice(0, 5);
  }, [meLive, sortedPriorities]);

  const alerts = useMemo(() => {
    const items: string[] = [];

    if (!meLive) {
      items.push("Statut live non encore récupéré.");
    } else if (!meLive.is_online) {
      items.push(`Vous êtes hors ligne depuis ${formatOfflineSince(meLive.offline_since_seconds)}.`);
    }

    if (urgentRectifs.length > 0) {
      items.push(`${urgentRectifs.length} rectif(s) haute priorité.`);
    }

    if (myEquipStats.bad > 0) {
      items.push(`${myEquipStats.bad} équipement(s) défectueux sur vos sites.`);
    }

    if (mySites.length === 0) {
      items.push("Aucun site affecté pour le moment.");
    }

    if (items.length === 0) {
      items.push("Aucune alerte critique pour le moment.");
    }

    return items;
  }, [meLive, urgentRectifs.length, myEquipStats.bad, mySites.length]);

  const mapSites = mySites.filter(
    (s) =>
      s.location_geojson &&
      Array.isArray(s.location_geojson.coordinates) &&
      s.location_geojson.coordinates.length === 2
  );

  const mapCenter: [number, number] = useMemo(() => {
    if (
      meLive?.last_latitude !== null &&
      meLive?.last_latitude !== undefined &&
      meLive?.last_longitude !== null &&
      meLive?.last_longitude !== undefined
    ) {
      return [meLive.last_latitude, meLive.last_longitude];
    }

    if (suggestedSite?.location_geojson?.coordinates) {
      const [lng, lat] = suggestedSite.location_geojson.coordinates;
      return [lat, lng];
    }

    if (mapSites.length > 0) {
      const [lng, lat] = mapSites[0].location_geojson!.coordinates;
      return [lat, lng];
    }

    return [36.8065, 10.1815];
  }, [meLive, suggestedSite, mapSites]);

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        color: "#e5e7eb",
        background:
          "radial-gradient(1200px 600px at 15% 0%, rgba(34,197,94,0.12), transparent 60%), radial-gradient(700px 420px at 85% 0%, rgba(59,130,246,0.10), transparent 55%), #08111f",
      }}
    >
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
      
          <div style={{ fontSize: 18, fontWeight: 950 }}>GeoCloud360 Field Console</div>
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
            Exécution terrain et suivi personnel
          </div>
          <span style={pill("rgba(34,197,94,0.18)")}>
            {user.nom_complet || user.email || "Technicien"}
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <button
  onClick={() => {
    refresh();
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
          <ActionButton
            label="Actualiser"
            onClick={() => {
              refresh();
              sendHeartbeat();
            }}
          />
          <ActionButton label="← Retour" onClick={() => navigate(-1)} />
        </div>
      </div>

      <div
  style={{
    width: "100%",
    maxWidth: "none",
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
            background:
              "linear-gradient(135deg, rgba(10,16,28,0.94), rgba(10,30,28,0.90) 55%, rgba(22,35,58,0.82))",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1.35fr 0.65fr",
              gap: 18,
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: 26, fontWeight: 950, lineHeight: 1.1 }}>
                Espace opérationnel technicien
              </div>
              <div
                style={{
                  marginTop: 10,
                  maxWidth: 760,
                  lineHeight: 1.7,
                  color: "rgba(229,231,235,0.74)",
                  fontSize: 14,
                }}
              >
                Vue personnelle de vos sites, rectifs et statut terrain. Cette interface est pensée
                pour la rapidité d'exécution, le suivi de mission et la réactivité sur le terrain.
              </div>

              <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span style={pill("rgba(59,130,246,0.18)")}>{mySites.length} sites</span>
                <span
                  style={pill(
                    meLive?.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)"
                  )}
                >
                  {meLive?.is_online ? "connecté" : "hors ligne"}
                </span>
                <span style={pill("rgba(245,158,11,0.18)")}>{rectifsAFaire} à faire</span>
                <span style={pill("rgba(239,68,68,0.18)")}>
                  {urgentRectifs.length} urgentes
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 14, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: 12, color: "rgba(229,231,235,0.72)" }}>Statut terrain</span>
                <span style={pill(meLive?.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)")}>
                  {meLive?.is_online ? "En ligne" : "Hors ligne"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 14, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: 12, color: "rgba(229,231,235,0.72)" }}>Sites géolocalisés</span>
                <span style={pill("rgba(59,130,246,0.18)")}>{mapSites.length}</span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 14, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: 12, color: "rgba(229,231,235,0.72)" }}>Dernière synchro</span>
                <span style={pill("rgba(168,85,247,0.18)")}>
                  {formatLastSeen(meLive?.last_seen || null)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              window.innerWidth < 768
                ? "1fr"
                : window.innerWidth < 1280
                ? "repeat(3, minmax(0, 1fr))"
                : "repeat(5, minmax(0, 1fr))",
            gap: 14,
          }}
        >
          <KpiCard title="Mes sites" value={mySites.length} hint="Sites affectés" mini={`${mapSites.length} géolocalisés`} accent="blue" icon="📡" />
          <KpiCard title="Mes rectifs" value={myRectifs.length} hint="Total personnel" mini={`${urgentRectifs.length} urgentes`} accent="violet" icon="🛠️" />
          <KpiCard title="À faire" value={rectifsAFaire} hint="Missions à traiter" mini={`${rectifsEnCours} en cours`} accent="orange" icon="📋" />
          <KpiCard title="En cours" value={rectifsEnCours} hint="Travail terrain" mini={`${rectifsTermines} terminées`} accent="green" icon="✅" />
          <KpiCard title="Équipements défectueux" value={myEquipStats.bad} hint="Sur mes sites" mini={`${myEquipStats.total} total`} accent={myEquipStats.bad > 0 ? "red" : "orange"} icon="⚠️" />
        </div>

        <div style={{ height: 14 }} />

        <div style={{ display: "grid", gap: 14 }}>
          <div style={shellCard(true)}>
            <SectionTitle title="Ce que je dois faire maintenant" subtitle="Assistant terrain" />

            {!nextPriority ? (
              <EmptyState
                title="Aucune priorité immédiate"
                hint="Aucune rectif urgente ou ouverte ne nécessite une action immédiate."
              />
            ) : (
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: isMobile ? "1fr" : "1.2fr 0.8fr" }}>
                <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16 }}>
                  <div style={{ fontSize: 22, fontWeight: 950 }}>
                    {nextPriority.titre || `Rectif #${nextPriority.id}`}
                  </div>

                  <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span style={pill("rgba(239,68,68,0.18)")}>{nextPriority.priorite || "—"}</span>
                    <span style={pill("rgba(59,130,246,0.18)")}>{nextPriority.statut || "—"}</span>
                    {nextPriority.type_rectif ? (
                      <span style={pill("rgba(168,85,247,0.18)")}>{nextPriority.type_rectif}</span>
                    ) : null}
                  </div>

                  <div style={{ marginTop: 10, fontSize: 13, color: "rgba(229,231,235,0.72)", lineHeight: 1.7 }}>
                    Priorité recommandée selon criticité, statut et ordre opérationnel.
                  </div>
                </div>

                <div style={{ borderRadius: 18, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 16, display: "grid", gap: 10 }}>
                  <div style={{ fontWeight: 900 }}>Site suggéré</div>
                  <div style={{ fontSize: 15 }}>{suggestedSite?.nom_site || "Aucun site suggéré"}</div>
                  <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
                    {suggestedSite?.code || "—"} • {suggestedSite?.gouvernorat || "—"}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <span style={pill("rgba(34,197,94,0.18)")}>
                      {suggestedSite?.statut_operationnel || suggestedSite?.statut_global || "Site conseillé"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.6fr 0.9fr", gap: 14, alignItems: "start" }}>
            <div style={{ display: "grid", gap: 14 }}>
              <div style={shellCard(true)}>
                <SectionTitle
                  title="Carte terrain"
                  subtitle="Mes sites affectés et ma position live"
                  right={
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <span style={pill(meLive?.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)")}>
                        {meLive?.is_online ? "En ligne" : "Hors ligne"}
                      </span>
                      <span style={pill("rgba(59,130,246,0.18)")}>
                        {mySites.length} site(s)
                      </span>
                    </div>
                  }
                />

                <div
                  style={{
                    height: 620,
                    borderRadius: 24,
                    overflow: "hidden",
                    border: "1px solid rgba(34,197,94,0.22)",
                    position: "relative",
                    boxShadow:
                      "0 30px 80px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.08)",
                    background:
                      "linear-gradient(180deg, rgba(15,23,42,0.95), rgba(8,13,25,0.98))",
                  }}
                >
                  <MapContainer
                    center={mapCenter}
                    zoom={8}
                    scrollWheelZoom={true}
                    style={{ height: "100%", width: "100%" }}
                  >
                    <TileLayer
                      key={activeLayer}
                      attribution={activeTile.attribution}
                      url={activeTile.url}
                    />

                    <ScaleControl position="bottomleft" />

                    <TechnicianMiniMapControl />
                    <TechnicianEasyPrintControl />
                    <TechnicianHeatmap sites={mapSites} />

                    {mapSites.map((site) => {
                      const [lng, lat] = site.location_geojson!.coordinates;
                      const score = site.criticite_score ?? 0;

                      const circleColor =
                        score >= 70 || site.zone_defense
                          ? "#ef4444"
                          : score >= 40
                          ? "#f59e0b"
                          : siteColorByTech(site.technologie);

                      const circleRadius = Math.max(180, (score || 20) * 8);

                      return (
                        <Circle
                          key={`circle-site-${site.id}`}
                          center={[lat, lng]}
                          radius={circleRadius}
                          pathOptions={{
                            color: circleColor,
                            fillColor: circleColor,
                            fillOpacity: 0.08,
                            weight: 1,
                          }}
                        />
                      );
                    })}

                    <TechnicianMarkerClusterLayer sites={mapSites} />

                    {meLive &&
                    meLive.last_latitude !== null &&
                    meLive.last_longitude !== null ? (
                      <>
                        <Marker
                          position={[meLive.last_latitude, meLive.last_longitude]}
                          icon={makeTechnicianIcon(meLive.is_online, true)}
                        >
                          <Popup>
                            <div style={{ minWidth: 230 }}>
                              <div style={{ fontWeight: 900, marginBottom: 8 }}>
                                {meLive.nom_complet}
                              </div>
                              <div>
                                <strong>Utilisateur :</strong> {meLive.email}
                              </div>
                              <div>
                                <strong>Statut :</strong>{" "}
                                {meLive.is_online ? "En ligne" : "Hors ligne"}
                              </div>
                              <div>
                                <strong>Dernière activité :</strong>{" "}
                                {meLive.is_online
                                  ? "récente"
                                  : `il y a ${formatOfflineSince(meLive.offline_since_seconds)}`}
                              </div>
                            </div>
                          </Popup>
                        </Marker>

                        <Circle
                          center={[meLive.last_latitude, meLive.last_longitude]}
                          radius={450}
                          pathOptions={{
                            color: meLive.is_online ? "#22c55e" : "#ef4444",
                            fillColor: meLive.is_online ? "#22c55e" : "#ef4444",
                            fillOpacity: 0.08,
                            weight: 1,
                          }}
                        />
                      </>
                    ) : null}
                  </MapContainer>

                  <FloatingLayerSwitcher activeLayer={activeLayer} onChange={setActiveLayer} />

                  <div
                    style={{
                      position: "absolute",
                      left: 18,
                      bottom: 18,
                      zIndex: 700,
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                      padding: 12,
                      borderRadius: 18,
                      background: "rgba(8,14,24,0.82)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      backdropFilter: "blur(14px)",
                      boxShadow: "0 18px 45px rgba(0,0,0,0.35)",
                    }}
                  >
                    <span style={pill("rgba(59,130,246,0.20)")}>
                      📡 {mapSites.length} sites visibles
                    </span>
                    <span style={pill(meLive?.is_online ? "rgba(34,197,94,0.20)" : "rgba(239,68,68,0.20)")}>
                      👤 {meLive?.is_online ? "Technicien en ligne" : "Technicien hors ligne"}
                    </span>
                    <span style={pill("rgba(245,158,11,0.20)")}>
                      🛠️ {rectifsAFaire} rectifs à faire
                    </span>
                    <span style={pill("rgba(239,68,68,0.20)")}>
                      ⚠️ {myEquipStats.bad} équipements défectueux
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                <div style={shellCard()}>
                  <SectionTitle title="Missions du jour" subtitle="Rectifs assignées" />

                  {missionsToday.length === 0 ? (
                    <EmptyState
                      title="Aucune rectif assignée"
                      hint="Vous n’avez pas encore de rectif affectée. Dès qu’une mission vous est assignée, elle apparaîtra ici."
                    />
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {missionsToday.map((r) => (
                        <div key={r.id} style={{ borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 12 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                            <div style={{ fontWeight: 900 }}>{r.titre || `Rectif #${r.id}`}</div>
                            <span style={pill((r.statut || "").toUpperCase() === "TERMINE" ? "rgba(34,197,94,0.18)" : (r.statut || "").toUpperCase() === "EN_COURS" ? "rgba(59,130,246,0.18)" : "rgba(245,158,11,0.18)")}>
                              {r.statut || "—"}
                            </span>
                          </div>

                          <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <span style={pill("rgba(168,85,247,0.18)")}>
                              {r.priorite || "—"}
                            </span>
                            {r.assignee_name ? (
                              <span style={pill("rgba(255,255,255,0.06)")}>
                                {r.assignee_name}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={shellCard()}>
                  <SectionTitle title="Équipements de mes sites" subtitle="État rapide" />

                  {myEquipements.length === 0 ? (
                    <EmptyState
                      title="Aucun équipement trouvé"
                      hint="Aucun équipement n’est lié à vos sites pour le moment."
                    />
                  ) : (
                    <div style={{ display: "grid", gap: 12 }}>
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                          <span style={{ fontWeight: 900 }}>OK</span>
                          <span style={{ color: "rgba(229,231,235,0.75)" }}>{myEquipStats.ok}</span>
                        </div>
                        <div style={{ marginTop: 6 }}>
                          <Bar value={myEquipStats.ok} max={myEquipStats.total} color="rgba(34,197,94,0.70)" />
                        </div>
                      </div>

                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                          <span style={{ fontWeight: 900 }}>En maintenance</span>
                          <span style={{ color: "rgba(229,231,235,0.75)" }}>{myEquipStats.maint}</span>
                        </div>
                        <div style={{ marginTop: 6 }}>
                          <Bar value={myEquipStats.maint} max={myEquipStats.total} color="rgba(245,158,11,0.70)" />
                        </div>
                      </div>

                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                          <span style={{ fontWeight: 900 }}>Défectueux</span>
                          <span style={{ color: "rgba(229,231,235,0.75)" }}>{myEquipStats.bad}</span>
                        </div>
                        <div style={{ marginTop: 6 }}>
                          <Bar value={myEquipStats.bad} max={myEquipStats.total} color="rgba(239,68,68,0.72)" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gap: 14 }}>
              <div style={shellCard()}>
                <SectionTitle title="Mon statut terrain" subtitle="Présence et synchronisation" />

                <div style={{ display: "grid", gap: 10 }}>
                  <div>
                    <span style={pill(meLive?.is_online ? "rgba(34,197,94,0.18)" : "rgba(239,68,68,0.18)")}>
                      {meLive?.is_online ? "🟢 Connecté" : "🔴 Déconnecté"}
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: "rgba(229,231,235,0.76)", lineHeight: 1.7 }}>
                    Dernière activité :{" "}
                    <strong>
                      {meLive
                        ? meLive.is_online
                          ? "récente"
                          : `il y a ${formatOfflineSince(meLive.offline_since_seconds)}`
                        : "Inconnue"}
                    </strong>
                  </div>

                  <div style={{ fontSize: 13, color: "rgba(229,231,235,0.76)", lineHeight: 1.7 }}>
                    Dernière synchronisation :{" "}
                    <strong>{formatLastSeen(meLive?.last_seen || null)}</strong>
                  </div>

                  <div style={{ fontSize: 13, color: "rgba(229,231,235,0.76)", lineHeight: 1.7 }}>
                    Position :{" "}
                    <strong>
                      {meLive?.last_latitude !== null &&
                      meLive?.last_latitude !== undefined &&
                      meLive?.last_longitude !== null &&
                      meLive?.last_longitude !== undefined
                        ? `${meLive.last_latitude.toFixed(5)}, ${meLive.last_longitude.toFixed(5)}`
                        : "Aucune position"}
                    </strong>
                  </div>

                  <div style={{ fontSize: 13, color: "rgba(229,231,235,0.76)", lineHeight: 1.7 }}>
                    Sites liés : <strong>{meLive?.sites_count ?? mySites.length}</strong>
                  </div>
                </div>
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Alertes personnelles" subtitle="Priorités du moment" />

                <div style={{ display: "grid", gap: 10 }}>
                  {alerts.map((item, index) => (
                    <div key={index} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)", fontSize: 13, lineHeight: 1.6, color: "rgba(229,231,235,0.78)" }}>
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Rectifs urgentes" subtitle="Priorité haute ou critique" />

                {urgentRectifs.length === 0 ? (
                  <EmptyState
                    title="Aucune rectif urgente"
                    hint="Aucune mission critique n’est actuellement affectée à votre profil."
                  />
                ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {urgentRectifs.slice(0, 5).map((r) => (
                      <div key={r.id} style={{ borderRadius: 14, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", padding: 12 }}>
                        <div style={{ fontWeight: 900 }}>
                          {r.titre || `Rectif #${r.id}`}
                        </div>
                        <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <span style={pill("rgba(239,68,68,0.18)")}>
                            {r.priorite || "HAUTE"}
                          </span>
                          <span style={pill("rgba(245,158,11,0.18)")}>
                            {r.statut || "A_FAIRE"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Activité personnelle" subtitle="Lecture synthétique" />

                <div style={{ display: "grid", gap: 10 }}>
                  {recentMyActivity.map((item, index) => (
                    <div key={index} style={{ padding: 12, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.03)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ fontWeight: 900 }}>{item.title}</div>
                        <span style={pill(item.tone === "green" ? "rgba(34,197,94,0.18)" : item.tone === "orange" ? "rgba(245,158,11,0.18)" : item.tone === "red" ? "rgba(239,68,68,0.18)" : "rgba(59,130,246,0.18)")}>
                          {item.tone}
                        </span>
                      </div>
                      <div style={{ marginTop: 6, fontSize: 12, color: "rgba(229,231,235,0.68)", lineHeight: 1.6 }}>
                        {item.hint}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={shellCard()}>
                <SectionTitle title="Actions rapides" subtitle="Commandes terrain" />

                <div style={{ display: "grid", gap: 10 }}>
                  <ActionButton
                    label="Actualiser ma console"
                    onClick={() => {
                      refresh();
                      sendHeartbeat();
                    }}
                  />
                  <ActionButton
                    label="Mettre à jour ma position"
                    tone="success"
                    onClick={() => sendHeartbeat()}
                  />
                  <ActionButton
                    label="Voir mes rectifs"
                    tone="primary"
                    onClick={() => window.scrollTo({ top: 950, behavior: "smooth" })}
                  />
                  <ActionButton
                    label="Voir mes urgences"
                    tone="warning"
                    onClick={() => window.scrollTo({ top: 1250, behavior: "smooth" })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ height: 18 }} />
      </div>
    </div>
  );
}