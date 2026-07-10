// src/pages/Sites.tsx
import { useEffect, useMemo, useState } from "react";
import type { ReactNode, CSSProperties } from "react";
import ReactDOM from "react-dom";
import {
  ScaleControl,
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  LayerGroup,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";
import {
  getSites,
  createSite,
  updateSite,
  deleteSite,
  getFormChoices,
  getEquipements,
  getRectifs,
} from "../services/api";

interface Site {
  id: number;
  nom_site: string;
  code: string;
  technologie?: string;
  gouvernorat?: string;
  adresse?: string;
  altitude?: number | null;
  type_zone_auto?: string;
  zone_gouvernementale?: string;
  date_survey?: string;
  type_installation?: string;
  nature_installation?: string;
  cloture?: boolean | null;
  type_cloture?: string;
  type_zone?: string;
  existence_echelle?: boolean | null;
  type_echelle?: string;
  photo_cloture?: string | null;
  statut_operationnel?: string;
  niveau_criticite?: string;
  raison_hors_ligne?: string;
  zone_defense?: boolean;
  rectifs_count?: number;

  hauteur_immeuble?: number | null;
  nombre_etage?: number | null;
  largeur_escalier?: number | null;
  hauteur_rampe?: number | null;
  largeur_porte_principale?: number | null;
  largeur_porte_toit?: number | null;
  surface_totale?: number | null;
  surface_occupee?: number | null;
  surface_disponible?: number | null;
  type_couverture?: string;
  type_installation_bts?: string;
  cdc_hauteur_sol?: number | null;
  cdc_longueur_totale?: number | null;
  cdc_largeur?: number | null;
  nombre_salles_utilisees?: number | null;
  salle_1_largeur?: number | null;
  salle_1_longueur?: number | null;
  salle_1_hauteur?: number | null;
  salle_1_surface?: number | null;
  type_shelter?: string;
  environnement?: string;

  site_partage?: boolean | null;
  operateur_hote?: string;
  nombre_invite?: number | null;
  invite_01_operateur?: string;
  invite_01_code_site?: string;
  invite_01_nom_site?: string;
  invite_02_operateur?: string;
  invite_02_code_site?: string;
  invite_02_nom_site?: string;
  invite_03_operateur?: string;
  invite_03_code_site?: string;
  invite_03_nom_site?: string;
  site_partage_tt?: boolean | null;
  operateur_partage_tt?: string;
  type_partage_tt?: string;
  site_partage_autres?: boolean | null;
  type_partage_autres?: string;

  disponibilite_acces?: string;
  type_autorisation_acces?: string;
  modalite_autorisation?: string;
  existence_camera?: boolean | null;
  nombre_camera?: number | null;
  existence_controleur_acces?: boolean | null;
  type_controleur_acces?: string;
  type_parcours_acces?: string;
  nature_parcours_site?: string;
  longueur_piste?: number | null;

  backhauling?: string;
  type_fibre?: string;
  nombre_fo?: number | null;
  nombre_ports_tiroir?: number | null;
  nombre_ports_occupe?: number | null;
  site_rattachement?: string;

  type_source_alimentation?: string;
  modele_groupe?: string;
  numero_serie_groupe?: string;
  puissance_kva?: number | null;
  puissance_kw?: number | null;
  tension_principale?: number | null;
  tension_disponible?: number | null;
  autonomie?: number | null;
  capacite_reservoir?: number | null;
  longueur_groupe?: number | null;
  largeur_groupe?: number | null;
  hauteur_groupe?: number | null;

  nombre_panneaux_pv?: number | null;
  surface_occupee_pv?: number | null;
  nombre_batteries_pv?: number | null;
  nombre_elements_par_batterie?: number | null;
  boite_jonction?: boolean | null;
  batfuse?: boolean | null;
  onduleur?: boolean | null;
  coffret_dc_48v?: boolean | null;

  existence_tgbt?: boolean | null;
  support_tgbt?: string;
  nombre_disjoncteur?: number | null;
  type_disjoncteur_principal?: string;
  calibre_disjoncteur_principal?: string;
  etat_coffret_tgbt?: string;

  existence_coffret_derivation?: boolean | null;
  nombre_disjoncteur_derivation?: number | null;
  type_disjoncteur_derivation?: string;
  calibre_disjoncteur_derivation?: string;
  destination_disjoncteur_derivation?: string;
  ajout_nouveau_coffret?: boolean | null;

  existence_structure_support_aerien?: boolean | null;
  type_structure?: string;
  nombre_structure?: number | null;
  type_geometrique?: string;
  type_installation_structure?: string;
  type_support?: string;

  location: string;
  photo?: string | null;
}

interface Equipement {
  id: number;
  site: number;
  etat?: string;
  type_equipement?: string;
}

interface Rectif {
  id: number;
  site?: number | string | null;
  equipement?: number | string | null;
  statut?: string;
  priorite?: string;
  titre?: string;
  type_rectif?: string;
}

interface ChoiceItem {
  value: string | number | boolean;
  label: string;
}

interface SiteChoices {
  technologie?: ChoiceItem[];
  gouvernorat?: ChoiceItem[];
  zone_gouvernementale?: ChoiceItem[];
  type_installation?: ChoiceItem[];
  nature_installation?: ChoiceItem[];
  cloture?: ChoiceItem[];
  type_cloture?: ChoiceItem[];
  type_zone?: ChoiceItem[];
  existence_echelle?: ChoiceItem[];
  type_echelle?: ChoiceItem[];
  type_couverture?: ChoiceItem[];
  type_installation_bts?: ChoiceItem[];
  environnement?: ChoiceItem[];
  site_partage?: ChoiceItem[];
  operateur_hote?: ChoiceItem[];
  site_partage_tt?: ChoiceItem[];
  site_partage_autres?: ChoiceItem[];
  operateur_partage?: ChoiceItem[];
  type_partage?: ChoiceItem[];
  disponibilite_acces?: ChoiceItem[];
  type_autorisation_acces?: ChoiceItem[];
  modalite_autorisation?: ChoiceItem[];
  existence_camera?: ChoiceItem[];
  existence_controleur_acces?: ChoiceItem[];
  type_controleur_acces?: ChoiceItem[];
  type_parcours_acces?: ChoiceItem[];
  nature_parcours_site?: ChoiceItem[];
  backhauling?: ChoiceItem[];
  type_fibre?: ChoiceItem[];
  type_source_alimentation?: ChoiceItem[];
  existence_tgbt?: ChoiceItem[];
  support_tgbt?: ChoiceItem[];
  type_disjoncteur_principal?: ChoiceItem[];
  calibre_disjoncteur_principal?: ChoiceItem[];
  etat_coffret_tgbt?: ChoiceItem[];
  existence_coffret_derivation?: ChoiceItem[];
  type_disjoncteur_derivation?: ChoiceItem[];
  calibre_disjoncteur_derivation?: ChoiceItem[];
  ajout_nouveau_coffret?: ChoiceItem[];
  boite_jonction?: ChoiceItem[];
  batfuse?: ChoiceItem[];
  onduleur?: ChoiceItem[];
  coffret_dc_48v?: ChoiceItem[];
  existence_structure_support_aerien?: ChoiceItem[];
  type_structure?: ChoiceItem[];
  type_geometrique?: ChoiceItem[];
  type_installation_structure?: ChoiceItem[];
  type_support?: ChoiceItem[];
}

type SiteFormState = {
  nom_site: string;
  code: string;
  technologie: string;
  zone_gouvernementale: string;
  adresse: string;
  altitude: string;
  type_zone_auto: string;
  gouvernorat: string;
  date_survey: string;
  type_installation: string;
  nature_installation: string;
  cloture: string;
  type_cloture: string;
  type_zone: string;
  existence_echelle: string;
  type_echelle: string;
  hauteur_immeuble: string;
  nombre_etage: string;
  largeur_escalier: string;
  hauteur_rampe: string;
  largeur_porte_principale: string;
  largeur_porte_toit: string;
  surface_totale: string;
  surface_occupee: string;
  surface_disponible: string;
  type_couverture: string;
  type_installation_bts: string;
  cdc_hauteur_sol: string;
  cdc_longueur_totale: string;
  cdc_largeur: string;
  nombre_salles_utilisees: string;
  salle_1_largeur: string;
  salle_1_longueur: string;
  salle_1_hauteur: string;
  salle_1_surface: string;
  type_shelter: string;
  environnement: string;
  site_partage: string;
  operateur_hote: string;
  nombre_invite: string;
  invite_01_operateur: string;
  invite_01_code_site: string;
  invite_01_nom_site: string;
  invite_02_operateur: string;
  invite_02_code_site: string;
  invite_02_nom_site: string;
  invite_03_operateur: string;
  invite_03_code_site: string;
  invite_03_nom_site: string;
  site_partage_tt: string;
  operateur_partage_tt: string;
  type_partage_tt: string;
  site_partage_autres: string;
  type_partage_autres: string;
  disponibilite_acces: string;
  type_autorisation_acces: string;
  modalite_autorisation: string;
  existence_camera: string;
  nombre_camera: string;
  existence_controleur_acces: string;
  type_controleur_acces: string;
  type_parcours_acces: string;
  nature_parcours_site: string;
  longueur_piste: string;
  backhauling: string;
  type_fibre: string;
  nombre_fo: string;
  nombre_ports_tiroir: string;
  nombre_ports_occupe: string;
  site_rattachement: string;
  type_source_alimentation: string;
  modele_groupe: string;
  numero_serie_groupe: string;
  puissance_kva: string;
  puissance_kw: string;
  tension_principale: string;
  tension_disponible: string;
  autonomie: string;
  capacite_reservoir: string;
  longueur_groupe: string;
  largeur_groupe: string;
  hauteur_groupe: string;
  nombre_panneaux_pv: string;
  surface_occupee_pv: string;
  nombre_batteries_pv: string;
  nombre_elements_par_batterie: string;
  boite_jonction: string;
  batfuse: string;
  onduleur: string;
  coffret_dc_48v: string;
  existence_tgbt: string;
  support_tgbt: string;
  nombre_disjoncteur: string;
  type_disjoncteur_principal: string;
  calibre_disjoncteur_principal: string;
  etat_coffret_tgbt: string;
  existence_coffret_derivation: string;
  nombre_disjoncteur_derivation: string;
  type_disjoncteur_derivation: string;
  calibre_disjoncteur_derivation: string;
  destination_disjoncteur_derivation: string;
  ajout_nouveau_coffret: string;
  existence_structure_support_aerien: string;
  type_structure: string;
  nombre_structure: string;
  type_geometrique: string;
  type_installation_structure: string;
  type_support: string;
  statut_operationnel: string;
  niveau_criticite: string;
  zone_defense: string;
  raison_hors_ligne: string;
  lat: string;
  lng: string;
};

type SiteInsight = {
  equipementsTotal: number;
  equipementsOk: number;
  equipementsMaintenance: number;
  equipementsDefectueux: number;
  rectifsTotal: number;
  rectifsOuvertes: number;
  rectifsHaute: number;
  healthScore: number;
};

type MapLayerKey = "osm" | "hot" | "satellite" | "relief" | "dark";
const DEFAULT_CENTER: LatLngTuple = [36.8065, 10.1658];

const initialForm: SiteFormState = {
  nom_site: "",
  code: "",
  technologie: "",
  zone_gouvernementale: "",
  adresse: "",
  altitude: "",
  type_zone_auto: "",
  date_survey: new Date().toISOString().slice(0, 10),
  gouvernorat: "",
  type_installation: "",
  nature_installation: "",
  cloture: "",
  type_cloture: "",
  type_zone: "",
  existence_echelle: "",
  type_echelle: "",
  hauteur_immeuble: "",
  nombre_etage: "",
  largeur_escalier: "",
  hauteur_rampe: "",
  largeur_porte_principale: "",
  largeur_porte_toit: "",
  surface_totale: "",
  surface_occupee: "",
  surface_disponible: "",
  type_couverture: "",
  type_installation_bts: "",
  cdc_hauteur_sol: "",
  cdc_longueur_totale: "",
  cdc_largeur: "",
  nombre_salles_utilisees: "",
  salle_1_largeur: "",
  salle_1_longueur: "",
  salle_1_hauteur: "",
  salle_1_surface: "",
  type_shelter: "",
  environnement: "",
  site_partage: "",
  operateur_hote: "",
  nombre_invite: "",
  invite_01_operateur: "",
  invite_01_code_site: "",
  invite_01_nom_site: "",
  invite_02_operateur: "",
  invite_02_code_site: "",
  invite_02_nom_site: "",
  invite_03_operateur: "",
  invite_03_code_site: "",
  invite_03_nom_site: "",
  site_partage_tt: "",
  operateur_partage_tt: "",
  type_partage_tt: "",
  site_partage_autres: "",
  type_partage_autres: "",
  disponibilite_acces: "",
  type_autorisation_acces: "",
  modalite_autorisation: "",
  existence_camera: "",
  nombre_camera: "",
  existence_controleur_acces: "",
  type_controleur_acces: "",
  type_parcours_acces: "",
  nature_parcours_site: "",
  longueur_piste: "",
  backhauling: "",
  type_fibre: "",
  nombre_fo: "",
  nombre_ports_tiroir: "",
  nombre_ports_occupe: "",
  site_rattachement: "",
  type_source_alimentation: "",
  modele_groupe: "",
  numero_serie_groupe: "",
  puissance_kva: "",
  puissance_kw: "",
  tension_principale: "",
  tension_disponible: "",
  autonomie: "",
  capacite_reservoir: "",
  longueur_groupe: "",
  largeur_groupe: "",
  hauteur_groupe: "",
  nombre_panneaux_pv: "",
  surface_occupee_pv: "",
  nombre_batteries_pv: "",
  nombre_elements_par_batterie: "",
  boite_jonction: "",
  batfuse: "",
  onduleur: "",
  coffret_dc_48v: "",
  existence_tgbt: "",
  support_tgbt: "",
  nombre_disjoncteur: "",
  type_disjoncteur_principal: "",
  calibre_disjoncteur_principal: "",
  etat_coffret_tgbt: "",
  existence_coffret_derivation: "",
  nombre_disjoncteur_derivation: "",
  type_disjoncteur_derivation: "",
  calibre_disjoncteur_derivation: "",
  destination_disjoncteur_derivation: "",
  ajout_nouveau_coffret: "",
  existence_structure_support_aerien: "",
  type_structure: "",
  nombre_structure: "",
  type_geometrique: "",
  type_installation_structure: "",
  type_support: "",
  statut_operationnel: "EN_LIGNE",
  niveau_criticite: "NORMAL",
  zone_defense: "false",
  raison_hors_ligne: "",
  lat: "",
  lng: "",
};

const MAP_LAYERS: Record<MapLayerKey, { label: string; icon: string; url: string; attribution: string }> = {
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

function parsePoint(point?: string | null): LatLngTuple {
  if (!point) return DEFAULT_CENTER;
  const m = point.match(/POINT\s*\(([-\d.]+)\s+([-\d.]+)\)/);
  if (!m) return DEFAULT_CENTER;
  const lng = Number(m[1]);
  const lat = Number(m[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return DEFAULT_CENTER;
  return [lat, lng];
}

function toBoolOrNull(value: string): boolean | null {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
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
        top: 82,
        right: 16,
        zIndex: 800,
        display: "grid",
        gap: 10,
        padding: 10,
        borderRadius: 22,
        background: "rgba(8,14,24,0.86)",
        border: "1px solid rgba(255,255,255,0.14)",
        backdropFilter: "blur(14px)",
        boxShadow: "0 20px 55px rgba(0,0,0,0.38)",
      }}
    >
      {(Object.keys(MAP_LAYERS) as MapLayerKey[]).map((key) => {
        const layer = MAP_LAYERS[key];
        const active = activeLayer === key;

        return (
          <button
            key={key}
            title={layer.label}
            onClick={() => onChange(key)}
            style={{
              width: 46,
              height: 46,
              borderRadius: 16,
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              fontSize: 21,
              color: "#e5e7eb",
              border: active
                ? "1px solid rgba(59,130,246,0.75)"
                : "1px solid rgba(255,255,255,0.12)",
              background: active
                ? "rgba(59,130,246,0.35)"
                : "rgba(255,255,255,0.06)",
              boxShadow: active
                ? "0 0 0 4px rgba(59,130,246,0.16)"
                : "none",
            }}
          >
            {layer.icon}
          </button>
        );
      })}
    </div>
  );
}

function boolToString(value?: boolean | null) {
  return value === true ? "true" : value === false ? "false" : "";
}

function valueToString(value: unknown) {
  if (typeof value === "boolean") return boolToString(value);
  if (value === null || value === undefined) return "";
  return String(value);
}

function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins <= 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function techBadge(t?: string) {
  const label = (t || "").toUpperCase();
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 900,
        padding: "4px 10px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.12)",
        background: "rgba(255,255,255,0.06)",
        color: "rgba(229,231,235,0.95)",
        letterSpacing: 0.3,
        whiteSpace: "nowrap",
      }}
    >
      {label || "—"}
    </span>
  );
}

function pill(bg: string, color = "#e5e7eb"): CSSProperties {
  return {
    fontSize: 11,
    fontWeight: 900,
    padding: "4px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.10)",
    background: bg,
    color,
    whiteSpace: "nowrap",
  };
}

function getHealthColor(score: number) {
  if (score >= 80) return "#22c55e";
  if (score >= 55) return "#f59e0b";
  return "#ef4444";
}

function getHealthLabel(score: number) {
  if (score >= 80) return "Stable";
  if (score >= 55) return "À surveiller";
  return "Critique";
}

function markerColorBySite(site: Site) {
  const statut = site.statut_operationnel || "";

  if (site.zone_defense === true) {
    return "#ef4444"; // rouge
  }

  if (statut === "HORS_LIGNE") {
    return "#4b5563"; // gris foncé
  }

  if (statut === "PANNE") {
    return "#4b5563"; // gris foncé
  }

  if (statut === "MAINTENANCE") {
    return "#f59e0b"; // orange
  }

  const tech = (site.technologie || "").toUpperCase();

  if (tech === "2G") return "#94a3b8";
  if (tech === "3G") return "#a855f7";
  if (tech === "4G") return "#3b82f6";
  if (tech === "5G") return "#22c55e";

  return "#38bdf8";
}
function createSiteIcon(color: string, active = false) {
  const size = active ? 22 : 18;
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:999px;
        background:${color};
        border:3px solid rgba(255,255,255,0.95);
        box-shadow:0 0 0 ${active ? 8 : 5}px rgba(59,130,246,${active ? 0.18 : 0.10}), 0 8px 24px rgba(0,0,0,0.35);
      "></div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function ModalPortal({ children }: { children: ReactNode }) {
  return ReactDOM.createPortal(children, document.body);
}

function MapClick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FlyToSelected({ center }: { center: LatLngTuple }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, Math.max(map.getZoom(), 11), { duration: 0.8 });
  }, [center, map]);
  return null;
}

function MapLegend() {
  return (
    <div
      style={{
        position: "absolute",
        left: 16,
        bottom: 16,
        zIndex: 700,
        borderRadius: 16,
        padding: 14,
        width: 220,
        background: "rgba(10,16,28,0.82)",
        border: "1px solid rgba(255,255,255,0.10)",
        backdropFilter: "blur(10px)",
        color: "#e5e7eb",
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 900, marginBottom: 10 }}>Légende carte</div>
      <div style={{ display: "grid", gap: 8, fontSize: 12 }}>
        {[
  ["#94a3b8", "Sites 2G"],
  ["#a855f7", "Sites 3G"],
  ["#3b82f6", "Sites 4G"],
  ["#22c55e", "Sites 5G"],
  ["#f59e0b", "Sites en maintenance"],
  ["#4b5563", "Sites hors service"],
  ["#ef4444", "Sites Défense / Militaire"],
].map(([c, label]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                background: c,
                display: "inline-block",
                border: "1px solid rgba(255,255,255,0.35)",
              }}
            />
            <span style={{ color: "rgba(229,231,235,0.85)" }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Sites() {
  const navigate = useNavigate();

  const [sites, setSites] = useState<Site[]>([]);
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [rectifs, setRectifs] = useState<Rectif[]>([]);
  const [loading, setLoading] = useState(true);

  const [siteChoices, setSiteChoices] = useState<SiteChoices>({});

  const [search, setSearch] = useState("");
  const [tech, setTech] = useState("");
  const [gov, setGov] = useState("");
  const [installationFilter, setInstallationFilter] = useState("");
  const [healthFilter, setHealthFilter] = useState<"" | "stable" | "warning" | "critical">("");
  const [activeLayer, setActiveLayer] = useState<MapLayerKey>("osm");
  const [selected, setSelected] = useState<Site | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("map");
  const isMobile = window.innerWidth < 768;

  const [openModal, setOpenModal] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formStartTime, setFormStartTime] = useState<number | null>(null);
  const [fillDuration, setFillDuration] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [form, setForm] = useState<SiteFormState>(initialForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoClotureFile, setPhotoClotureFile] = useState<File | null>(null);
  const [photoEchelleFile, setPhotoEchelleFile] = useState<File | null>(null);
  const activeTile = MAP_LAYERS[activeLayer];
  const toPhotoUrl = (photo?: string | null) => {
    if (!photo) return "";
    if (photo.startsWith("http")) return photo;
    return `http://127.0.0.1:8000${photo}`;
  };

  const analyzeImageWithAI = async (file: File) => {
  try {
    console.log("AI START");

    const formDataAI = new FormData();
    formDataAI.append("image", file);

    const token = localStorage.getItem("access_token");

    const response = await fetch("http://127.0.0.1:8000/api/analyze-image/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formDataAI,
    });

    console.log("AI STATUS:", response.status);

    const ai = await response.json();
    console.log("AI RESPONSE:", ai);

  setForm((prev) => {
  const nombreAntennes = Number(ai.nombre_antennes || 0);
  const nombreParaboles = Number(ai.nombre_paraboles || 0);
  const nombreRru = Number(ai.nombre_rru || 0);

  const hasAntenna = Boolean(ai.presence_antenne) || nombreAntennes > 0;
  const hasParabole = Boolean(ai.presence_parabole) || nombreParaboles > 0;
  const hasRru = Boolean(ai.presence_rru) || nombreRru > 0;

  return {
    ...prev,

    existence_structure_support_aerien:
      hasAntenna || hasParabole || hasRru
        ? "true"
        : prev.existence_structure_support_aerien,

    nombre_structure:
      nombreAntennes > 0
        ? String(Math.min(nombreAntennes, 3))
        : prev.nombre_structure,

    backhauling:
      hasParabole
        ? "FAISCEAU_HERTZIEN"
        : prev.backhauling,

    environnement : prev.environnement,
  };
});

    if (
      !ai.presence_antenne &&
      !ai.presence_parabole &&
      !ai.presence_rru &&
      ai.nombre_antennes === 0 &&
      ai.nombre_paraboles === 0 &&
      ai.nombre_rru === 0
    ) {
      setFormError("IA : aucune antenne/parabole/RRU détectée sur cette image. Essaie une photo plus claire.");
    } else {
      setFormError("IA : analyse terminée, certains champs ont été pré-remplis.");
    }
  } catch (error) {
    console.error("Erreur IA :", error);
    setFormError("Erreur IA : impossible d’analyser l’image.");
  }
};

  const refresh = async () => {
    setLoading(true);
    try {
      const [siteRes, eqRes, intRes] = await Promise.all([
        getSites(),
        getEquipements(),
        getRectifs(),
      ]);

      const siteData: Site[] = siteRes.data ?? [];
      const eqData: Equipement[] = eqRes.data ?? [];
      const rectifData: Rectif[] = intRes.data ?? [];

      setSites(siteData);
      setEquipements(eqData);
      setRectifs(rectifData);

      setSelected((prev) => {
        if (!prev) return siteData[0] ?? null;
        const same = siteData.find((x) => x.id === prev.id);
        return same ?? siteData[0] ?? null;
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadFormChoices = async () => {
    try {
      const res = await getFormChoices();
      setSiteChoices(res.data?.choices?.site || {});
    } catch (e) {
      console.error("Erreur chargement choices :", e);
    }
  };

  useEffect(() => {
    refresh();
    loadFormChoices();
  }, []);

  const siteInsightMap = useMemo(() => {
    const bySite = new Map<number, SiteInsight>();

    sites.forEach((site) => {
      const siteEquipements = equipements.filter((e) => e.site === site.id);
      const equipementIds = new Set(siteEquipements.map((e) => e.id));
      const siteRectifs = rectifs.filter((r) => Number(r.site) === site.id || (r.equipement !== null && r.equipement !== undefined && equipementIds.has(Number(r.equipement))));

      const equipementsTotal = siteEquipements.length;
      const equipementsOk = siteEquipements.filter((e) => e.etat === "OK").length;
      const equipementsMaintenance = siteEquipements.filter(
        (e) => e.etat === "En maintenance" || e.etat === "MAINTENANCE"
      ).length;
      const equipementsDefectueux = siteEquipements.filter(
        (e) => e.etat === "Défectueux" || e.etat === "DEFECTUEUX"
      ).length;

      const rectifsTotal = siteRectifs.length;
      const rectifsOuvertes = siteRectifs.filter((i) =>
        ["A_FAIRE", "EN_COURS", "OUVERT", "Ouvert", "En cours"].includes(String(i.statut || ""))
      ).length;
      const rectifsHaute = siteRectifs.filter(
        (i) => i.priorite === "HAUTE" || i.priorite === "Critique" || i.priorite === "Haute"
      ).length;

      const equipmentScore = equipementsTotal > 0 ? (equipementsOk / equipementsTotal) * 100 : 100;
      const healthScore = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            equipmentScore -
              equipementsMaintenance * 4 -
              equipementsDefectueux * 12 -
              rectifsOuvertes * 5 -
              rectifsHaute * 8
          )
        )
      );

      bySite.set(site.id, {
        equipementsTotal,
        equipementsOk,
        equipementsMaintenance,
        equipementsDefectueux,
        rectifsTotal,
        rectifsOuvertes,
        rectifsHaute,
        healthScore,
      });
    });

    return bySite;
  }, [sites, equipements, rectifs]);

  const globalStats = useMemo(() => {
    const scores = Array.from(siteInsightMap.values()).map((v) => v.healthScore);
    const averageHealth = scores.length > 0 ? Math.round(scores.reduce((acc, v) => acc + v, 0) / scores.length) : 0;
    const criticalSites = Array.from(siteInsightMap.values()).filter((x) => x.healthScore < 55).length;
    const openRectifs = Array.from(siteInsightMap.values()).reduce((acc, v) => acc + v.rectifsOuvertes, 0);
    const defectiveEquipments = Array.from(siteInsightMap.values()).reduce((acc, v) => acc + v.equipementsDefectueux, 0);
    return { totalSites: sites.length, averageHealth, criticalSites, openRectifs, defectiveEquipments };
  }, [sites.length, siteInsightMap]);

  const technologies = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => s.technologie && set.add(s.technologie));
    return Array.from(set).sort();
  }, [sites]);

  const gouvernorats = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => s.gouvernorat && set.add(s.gouvernorat));
    return Array.from(set).sort();
  }, [sites]);

  const installationTypes = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => s.type_installation && set.add(s.type_installation));
    return Array.from(set).sort();
  }, [sites]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sites.filter((s) => {
      const insight = siteInsightMap.get(s.id);
      const score = insight?.healthScore ?? 100;
      const okTech = tech ? s.technologie === tech : true;
      const okGov = gov ? s.gouvernorat === gov : true;
      const okInstall = installationFilter ? s.type_installation === installationFilter : true;
      const okHealth =
        healthFilter === ""
          ? true
          : healthFilter === "stable"
          ? score >= 80
          : healthFilter === "warning"
          ? score >= 55 && score < 80
          : score < 55;
      const okSearch = q
        ? s.nom_site.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          (s.gouvernorat || "").toLowerCase().includes(q) ||
          (s.zone_gouvernementale || "").toLowerCase().includes(q)
        : true;
      return okTech && okGov && okInstall && okHealth && okSearch;
    });
  }, [sites, search, tech, gov, installationFilter, healthFilter, siteInsightMap]);

  useEffect(() => {
    if (!selected) return;
    const stillThere = filtered.some((x) => x.id === selected.id);
    if (!stillThere) setSelected(filtered[0] ?? null);
  }, [filtered, selected]);

  useEffect(() => {
    if (!openModal || !formStartTime) {
      setElapsedSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - formStartTime) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [openModal, formStartTime]);

  const center = selected ? parsePoint(selected.location) : DEFAULT_CENTER;
  const contentHeight = `calc(100vh - 64px - ${isMobile ? 52 : 0}px)`;

  const gouvernoratOptions = useMemo(() => {
    const mapping: Record<string, string[]> = {
      ARR1: ["Bizerte", "Béja", "Jendouba", "Le Kef"],
      ARR2: ["Tunis", "Ariana", "Ben Arous", "Zaghouan", "La Manouba", "Nabeul"],
      ARR3: ["Siliana", "Sousse", "Kasserine", "Kairouan", "Monastir", "Mahdia"],
      ARR4: ["Sidi Bouzid", "Sfax", "Tozeur", "Gafsa"],
      ARR5: ["Tataouine", "Gabès", "Kébili", "Médenine"],
    };
    if (!form.zone_gouvernementale) return [];
    return mapping[form.zone_gouvernementale] || [];
  }, [form.zone_gouvernementale]);

  const resetForm = () => {
    setForm(initialForm);
    setPhotoFile(null);
    setPhotoClotureFile(null);
    setPhotoEchelleFile(null);
    setFormError("");
    setFillDuration(null);
  };

  const openCreate = () => {
    setMode("create");
    setEditingId(null);
    resetForm();
    setFormStartTime(Date.now());
    setOpenModal(true);
  };

  const openEdit = (s: Site) => {
    const [lat, lng] = parsePoint(s.location);
    setMode("edit");
    setEditingId(s.id);
    setForm({
      ...initialForm,
      nom_site: s.nom_site ?? "",
      code: s.code ?? "",
      technologie: s.technologie ?? "",
      zone_gouvernementale: s.zone_gouvernementale ?? "",
      gouvernorat: s.gouvernorat ?? "",
      date_survey: valueToString(s.date_survey),
      type_installation: s.type_installation ?? "",
      nature_installation: s.nature_installation ?? "",
      cloture: boolToString(s.cloture),
      type_cloture: s.type_cloture ?? "",
      type_zone: s.type_zone ?? "",
      existence_echelle: boolToString(s.existence_echelle),
      type_echelle: s.type_echelle ?? "",
      hauteur_immeuble: valueToString(s.hauteur_immeuble),
      nombre_etage: valueToString(s.nombre_etage),
      largeur_escalier: valueToString(s.largeur_escalier),
      hauteur_rampe: valueToString(s.hauteur_rampe),
      largeur_porte_principale: valueToString(s.largeur_porte_principale),
      largeur_porte_toit: valueToString(s.largeur_porte_toit),
      surface_totale: valueToString(s.surface_totale),
      surface_occupee: valueToString(s.surface_occupee),
      surface_disponible: valueToString(s.surface_disponible),
      type_couverture: s.type_couverture ?? "",
      type_installation_bts: s.type_installation_bts ?? "",
      cdc_hauteur_sol: valueToString(s.cdc_hauteur_sol),
      cdc_longueur_totale: valueToString(s.cdc_longueur_totale),
      cdc_largeur: valueToString(s.cdc_largeur),
      nombre_salles_utilisees: valueToString(s.nombre_salles_utilisees),
      salle_1_largeur: valueToString(s.salle_1_largeur),
      salle_1_longueur: valueToString(s.salle_1_longueur),
      salle_1_hauteur: valueToString(s.salle_1_hauteur),
      salle_1_surface: valueToString(s.salle_1_surface),
      type_shelter: s.type_shelter ?? "",
      environnement: s.environnement ?? "",
      site_partage: boolToString(s.site_partage),
      operateur_hote: s.operateur_hote ?? "",
      nombre_invite: valueToString(s.nombre_invite),
      invite_01_operateur: s.invite_01_operateur ?? "",
      invite_01_code_site: s.invite_01_code_site ?? "",
      invite_01_nom_site: s.invite_01_nom_site ?? "",
      invite_02_operateur: s.invite_02_operateur ?? "",
      invite_02_code_site: s.invite_02_code_site ?? "",
      invite_02_nom_site: s.invite_02_nom_site ?? "",
      invite_03_operateur: s.invite_03_operateur ?? "",
      invite_03_code_site: s.invite_03_code_site ?? "",
      invite_03_nom_site: s.invite_03_nom_site ?? "",
      site_partage_tt: boolToString(s.site_partage_tt),
      operateur_partage_tt: s.operateur_partage_tt ?? "",
      type_partage_tt: s.type_partage_tt ?? "",
      site_partage_autres: boolToString(s.site_partage_autres),
      type_partage_autres: s.type_partage_autres ?? "",
      disponibilite_acces: s.disponibilite_acces ?? "",
      type_autorisation_acces: s.type_autorisation_acces ?? "",
      modalite_autorisation: s.modalite_autorisation ?? "",
      existence_camera: boolToString(s.existence_camera),
      nombre_camera: valueToString(s.nombre_camera),
      existence_controleur_acces: boolToString(s.existence_controleur_acces),
      type_controleur_acces: s.type_controleur_acces ?? "",
      type_parcours_acces: s.type_parcours_acces ?? "",
      nature_parcours_site: s.nature_parcours_site ?? "",
      longueur_piste: valueToString(s.longueur_piste),
      backhauling: s.backhauling ?? "",
      type_fibre: s.type_fibre ?? "",
      nombre_fo: valueToString(s.nombre_fo),
      nombre_ports_tiroir: valueToString(s.nombre_ports_tiroir),
      nombre_ports_occupe: valueToString(s.nombre_ports_occupe),
      site_rattachement: s.site_rattachement ?? "",
      type_source_alimentation: s.type_source_alimentation ?? "",
      modele_groupe: s.modele_groupe ?? "",
      numero_serie_groupe: s.numero_serie_groupe ?? "",
      puissance_kva: valueToString(s.puissance_kva),
      puissance_kw: valueToString(s.puissance_kw),
      tension_principale: valueToString(s.tension_principale),
      tension_disponible: valueToString(s.tension_disponible),
      autonomie: valueToString(s.autonomie),
      capacite_reservoir: valueToString(s.capacite_reservoir),
      longueur_groupe: valueToString(s.longueur_groupe),
      largeur_groupe: valueToString(s.largeur_groupe),
      hauteur_groupe: valueToString(s.hauteur_groupe),
      nombre_panneaux_pv: valueToString(s.nombre_panneaux_pv),
      surface_occupee_pv: valueToString(s.surface_occupee_pv),
      nombre_batteries_pv: valueToString(s.nombre_batteries_pv),
      nombre_elements_par_batterie: valueToString(s.nombre_elements_par_batterie),
      boite_jonction: boolToString(s.boite_jonction),
      batfuse: boolToString(s.batfuse),
      onduleur: boolToString(s.onduleur),
      coffret_dc_48v: boolToString(s.coffret_dc_48v),
      existence_tgbt: boolToString(s.existence_tgbt),
      support_tgbt: s.support_tgbt ?? "",
      nombre_disjoncteur: valueToString(s.nombre_disjoncteur),
      type_disjoncteur_principal: s.type_disjoncteur_principal ?? "",
      calibre_disjoncteur_principal: s.calibre_disjoncteur_principal ?? "",
      etat_coffret_tgbt: s.etat_coffret_tgbt ?? "",
      existence_coffret_derivation: boolToString(s.existence_coffret_derivation),
      nombre_disjoncteur_derivation: valueToString(s.nombre_disjoncteur_derivation),
      type_disjoncteur_derivation: s.type_disjoncteur_derivation ?? "",
      calibre_disjoncteur_derivation: s.calibre_disjoncteur_derivation ?? "",
      destination_disjoncteur_derivation: s.destination_disjoncteur_derivation ?? "",
      ajout_nouveau_coffret: boolToString(s.ajout_nouveau_coffret),
      existence_structure_support_aerien: boolToString(s.existence_structure_support_aerien),
      type_structure: s.type_structure ?? "",
      nombre_structure: valueToString(s.nombre_structure),
      type_geometrique: s.type_geometrique ?? "",
      type_installation_structure: s.type_installation_structure ?? "",
      type_support: s.type_support ?? "",
      statut_operationnel: s.statut_operationnel ?? "EN_LIGNE",
      niveau_criticite: s.niveau_criticite ?? "NORMAL",
      zone_defense: boolToString(s.zone_defense),
      raison_hors_ligne: (s as any).raison_hors_ligne ?? "",
      lat: String(lat),
      lng: String(lng),
    });
    setPhotoFile(null);
    setPhotoClotureFile(null);
    setPhotoEchelleFile(null);
    setFormError("");
    setFillDuration(null);
    setFormStartTime(Date.now());
    setOpenModal(true);
  };

  const handleFieldChange = (field: keyof SiteFormState, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "zone_gouvernementale") next.gouvernorat = "";

      if (field === "type_installation") {
        if (value !== "ROOFTOP") {
          next.nature_installation = "";
          next.existence_echelle = "";
          next.type_echelle = "";
          next.hauteur_immeuble = "";
          next.nombre_etage = "";
          next.largeur_escalier = "";
          next.hauteur_rampe = "";
          next.largeur_porte_principale = "";
          next.largeur_porte_toit = "";
        }
        if (value !== "GREENFIELD") {
          next.cloture = "";
          next.type_cloture = "";
          next.type_zone = "";
        }
      }

      if (field === "cloture") {
        if (value === "true") next.type_zone = "";
        else if (value === "false") next.type_cloture = "";
        else {
          next.type_cloture = "";
          next.type_zone = "";
        }
      }

      if (field === "existence_echelle" && value !== "true") next.type_echelle = "";
      if (field === "type_installation_bts") {
        next.cdc_hauteur_sol = "";
        next.cdc_longueur_totale = "";
        next.cdc_largeur = "";
        next.nombre_salles_utilisees = "";
        next.salle_1_largeur = "";
        next.salle_1_longueur = "";
        next.salle_1_hauteur = "";
        next.salle_1_surface = "";
        next.type_shelter = "";
      }
      if (field === "site_partage_tt" && value !== "true") {
        next.operateur_partage_tt = "";
        next.type_partage_tt = "";
      }
      if (field === "site_partage_autres" && value !== "true") next.type_partage_autres = "";
      if (field === "existence_camera" && value !== "true") next.nombre_camera = "";
      if (field === "existence_controleur_acces" && value !== "true") next.type_controleur_acces = "";
      if (field === "nature_parcours_site" && !["ROUTE_PUIS_PISTE", "PISTE_LONGUE_DISTANCE"].includes(value)) next.longueur_piste = "";

      if (field === "site_partage" && value !== "true") {
        next.operateur_hote = "";
        next.nombre_invite = "";
        next.invite_01_operateur = "";
        next.invite_01_code_site = "";
        next.invite_01_nom_site = "";
        next.invite_02_operateur = "";
        next.invite_02_code_site = "";
        next.invite_02_nom_site = "";
        next.invite_03_operateur = "";
        next.invite_03_code_site = "";
        next.invite_03_nom_site = "";
      }

      if (field === "backhauling" && value !== "FIBRE_OPTIQUE") {
        next.type_fibre = "";
        next.nombre_fo = "";
        next.nombre_ports_tiroir = "";
        next.nombre_ports_occupe = "";
        next.site_rattachement = "";
      }

      if (field === "type_source_alimentation") {
        const groupSources = ["GROUPE_ELECTROGENE", "HYBRIDE_STEG_GROUPE", "HYBRIDE_PV_GROUPE"];
        const pvSources = ["PHOTOVOLTAIQUE", "HYBRIDE_STEG_PV", "HYBRIDE_PV_GROUPE"];
        if (!groupSources.includes(value)) {
          next.modele_groupe = "";
          next.numero_serie_groupe = "";
          next.puissance_kva = "";
          next.puissance_kw = "";
          next.tension_principale = "";
          next.tension_disponible = "";
          next.autonomie = "";
          next.capacite_reservoir = "";
          next.longueur_groupe = "";
          next.largeur_groupe = "";
          next.hauteur_groupe = "";
        }
        if (!pvSources.includes(value)) {
          next.nombre_panneaux_pv = "";
          next.surface_occupee_pv = "";
          next.nombre_batteries_pv = "";
          next.nombre_elements_par_batterie = "";
          next.boite_jonction = "";
          next.batfuse = "";
          next.onduleur = "";
          next.coffret_dc_48v = "";
        }
      }

      if (field === "existence_tgbt" && value !== "true") {
        next.support_tgbt = "";
        next.nombre_disjoncteur = "";
        next.type_disjoncteur_principal = "";
        next.calibre_disjoncteur_principal = "";
        next.etat_coffret_tgbt = "";
      }

      if (field === "existence_coffret_derivation" && value !== "true") {
        next.nombre_disjoncteur_derivation = "";
        next.type_disjoncteur_derivation = "";
        next.calibre_disjoncteur_derivation = "";
        next.destination_disjoncteur_derivation = "";
        next.ajout_nouveau_coffret = "";
      }

      if (field === "existence_structure_support_aerien" && value !== "true") {
        next.type_structure = "";
        next.nombre_structure = "";
        next.type_geometrique = "";
        next.type_installation_structure = "";
        next.type_support = "";
      }

      return next;
    });
  };

  const validateForm = () => {
    if (!form.nom_site.trim()) return "Le nom du site est obligatoire.";
    if (!form.code.trim()) return "Le code est obligatoire.";
    if (!form.technologie) return "La technologie est obligatoire.";
    if (!form.zone_gouvernementale) return "La zone gouvernementale est obligatoire.";
    if (!form.gouvernorat) return "Le gouvernorat est obligatoire.";
    if (!form.type_installation) return "Le type d'installation est obligatoire.";

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return "Latitude / Longitude invalides.";
    if (lat < -90 || lat > 90) return "Latitude doit être entre -90 et 90.";
    if (lng < -180 || lng > 180) return "Longitude doit être entre -180 et 180.";

    if (form.type_installation === "GREENFIELD" && !form.cloture) return "Clôture du site obligatoire pour Greenfield.";
    if (form.cloture === "true" && !form.type_cloture) return "Le type de clôture est obligatoire.";
    if (form.cloture === "false" && !form.type_zone) return "Le type de zone est obligatoire si clôture = non.";
    if (form.type_installation === "ROOFTOP" && !form.nature_installation) return "La nature d'installation est obligatoire pour Rooftop.";
    if (form.existence_echelle === "true" && !form.type_echelle) return "Le type d'échelle est obligatoire.";
    return "";
  };

  const appendIfFilled = (fd: FormData, key: keyof SiteFormState) => {
    const value = form[key];
    if (value !== "") fd.append(String(key), value);
  };
  const getArrondissementFromGouvernorat = (gouvernorat: string) => {
  const mapping: Record<string, string> = {
    Bizerte: "ARR1",
    "Béja": "ARR1",
    Jendouba: "ARR1",
    "Le Kef": "ARR1",

    Tunis: "ARR2",
    Ariana: "ARR2",
    "Ben Arous": "ARR2",
    Zaghouan: "ARR2",
    "La Manouba": "ARR2",
    Nabeul: "ARR2",

    Siliana: "ARR3",
    Sousse: "ARR3",
    Kasserine: "ARR3",
    Kairouan: "ARR3",
    Monastir: "ARR3",
    Mahdia: "ARR3",

    "Sidi Bouzid": "ARR4",
    Sfax: "ARR4",
    Tozeur: "ARR4",
    Gafsa: "ARR4",

    Tataouine: "ARR5",
    "Gabès": "ARR5",
    "Kébili": "ARR5",
    "Médenine": "ARR5",
  };

  return mapping[gouvernorat] || "";
};

const detectZoneAuto = (gouvernorat: string) => {
  const desertGovs = ["Tataouine", "Kébili", "Médenine", "Tozeur", "Gabès", "Gafsa"];
  const greenGovs = ["Jendouba", "Béja", "Bizerte", "Le Kef", "Siliana"];

  if (desertGovs.includes(gouvernorat)) return "DESERTE";
  if (greenGovs.includes(gouvernorat)) return "VERTE";
  return "URBAINE";
};

const autoFillFromCoordinates = async (lat: number, lng: number) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const altitudeRes = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`
    );
    const altitudeData = await altitudeRes.json();
    const altitude = altitudeData?.elevation?.[0];

    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`
    );
    const geoData = await geoRes.json();

    const address = geoData?.address || {};
    const gouvernorat =
      address.state ||
      address.governorate ||
      address.county ||
      "";

    const zoneGouvernementale = getArrondissementFromGouvernorat(gouvernorat);
    const typeZoneAuto = detectZoneAuto(gouvernorat);

    setForm((prev) => ({
      ...prev,
      lat: lat.toFixed(6),
      lng: lng.toFixed(6),
      altitude: altitude !== undefined ? String(altitude) : "",
      adresse: geoData?.display_name || "",
      gouvernorat,
      zone_gouvernementale: zoneGouvernementale,
      type_zone_auto: typeZoneAuto,
      date_survey: today,
    }));

    setFormError("Carte : coordonnées, altitude, adresse, gouvernorat et date survey remplis automatiquement.");
  } catch (error) {
    console.error("Erreur auto-remplissage carte :", error);
    setForm((prev) => ({
      ...prev,
      lat: lat.toFixed(6),
      lng: lng.toFixed(6),
      date_survey: new Date().toISOString().slice(0, 10),
    }));
    setFormError("Carte : coordonnées remplies, mais erreur altitude/adresse.");
  }
};
  const submitForm = async () => {
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    const locationWKT = `POINT(${lng} ${lat})`;
    const durationSeconds = formStartTime ? Math.floor((Date.now() - formStartTime) / 1000) : null;
    setFillDuration(durationSeconds);

    const fd = new FormData();
    ([
      "nom_site",
      "code",
      "technologie",
      "statut_operationnel",
      "niveau_criticite",
      "raison_hors_ligne",
      "zone_gouvernementale",
      "gouvernorat",
      "adresse",
      "altitude",
      "type_zone_auto",
      "date_survey",
      "type_installation",
      "surface_totale",
      "surface_occupee",
      "surface_disponible",
      "type_couverture",
      "type_installation_bts",
      "environnement",
      "backhauling",
      "type_source_alimentation",
    ] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));

const zoneDefenseValue = toBoolOrNull(form.zone_defense);
if (zoneDefenseValue !== null) {
  fd.append("zone_defense", String(zoneDefenseValue));
}

    fd.append("location", locationWKT);

    if (form.type_installation === "GREENFIELD") {
      const clotureValue = toBoolOrNull(form.cloture);
      if (clotureValue !== null) fd.append("cloture", String(clotureValue));
      if (clotureValue === true) appendIfFilled(fd, "type_cloture");
      if (clotureValue === false) appendIfFilled(fd, "type_zone");
      if (clotureValue === true && photoClotureFile) fd.append("photo_cloture", photoClotureFile);
    }

    if (form.type_installation === "ROOFTOP") {
      ([
        "nature_installation",
        "hauteur_immeuble",
        "nombre_etage",
        "largeur_escalier",
        "hauteur_rampe",
        "largeur_porte_principale",
        "largeur_porte_toit",
      ] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
      const echelleValue = toBoolOrNull(form.existence_echelle);
      if (echelleValue !== null) fd.append("existence_echelle", String(echelleValue));
      if (echelleValue === true) appendIfFilled(fd, "type_echelle");
      if (echelleValue === true && photoEchelleFile) fd.append("photo_echelle", photoEchelleFile);
    }

    if (form.type_installation_bts) {
      appendIfFilled(fd, "cdc_hauteur_sol");
      appendIfFilled(fd, "cdc_longueur_totale");
      appendIfFilled(fd, "cdc_largeur");
      if (form.type_installation_bts === "INDOOR") {
        ([
          "nombre_salles_utilisees",
          "salle_1_largeur",
          "salle_1_longueur",
          "salle_1_hauteur",
          "salle_1_surface",
          "type_shelter",
        ] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
      }
    }

    const sitePartageValue = toBoolOrNull(form.site_partage);
    if (sitePartageValue !== null) fd.append("site_partage", String(sitePartageValue));
    if (sitePartageValue === true) {
      ([
        "operateur_hote",
        "nombre_invite",
        "invite_01_operateur",
        "invite_01_code_site",
        "invite_01_nom_site",
        "invite_02_operateur",
        "invite_02_code_site",
        "invite_02_nom_site",
        "invite_03_operateur",
        "invite_03_code_site",
        "invite_03_nom_site",
      ] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
    }

    const partageTt = toBoolOrNull(form.site_partage_tt);
    if (partageTt !== null) fd.append("site_partage_tt", String(partageTt));
    if (partageTt === true) {
      appendIfFilled(fd, "operateur_partage_tt");
      appendIfFilled(fd, "type_partage_tt");
    }

    const partageAutres = toBoolOrNull(form.site_partage_autres);
    if (partageAutres !== null) fd.append("site_partage_autres", String(partageAutres));
    if (partageAutres === true) appendIfFilled(fd, "type_partage_autres");

    (["disponibilite_acces", "type_autorisation_acces", "modalite_autorisation", "type_parcours_acces", "nature_parcours_site"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));

    const cameraValue = toBoolOrNull(form.existence_camera);
    if (cameraValue !== null) fd.append("existence_camera", String(cameraValue));
    if (cameraValue === true) appendIfFilled(fd, "nombre_camera");

    const controleurValue = toBoolOrNull(form.existence_controleur_acces);
    if (controleurValue !== null) fd.append("existence_controleur_acces", String(controleurValue));
    if (controleurValue === true) appendIfFilled(fd, "type_controleur_acces");

    if (["ROUTE_PUIS_PISTE", "PISTE_LONGUE_DISTANCE"].includes(form.nature_parcours_site)) appendIfFilled(fd, "longueur_piste");

    if (form.backhauling === "FIBRE_OPTIQUE") {
      (["type_fibre", "nombre_fo", "nombre_ports_tiroir", "nombre_ports_occupe", "site_rattachement"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
    }

    const groupSources = ["GROUPE_ELECTROGENE", "HYBRIDE_STEG_GROUPE", "HYBRIDE_PV_GROUPE"];
    const pvSources = ["PHOTOVOLTAIQUE", "HYBRIDE_STEG_PV", "HYBRIDE_PV_GROUPE"];
    if (groupSources.includes(form.type_source_alimentation)) {
      ([
        "modele_groupe",
        "numero_serie_groupe",
        "puissance_kva",
        "puissance_kw",
        "tension_principale",
        "tension_disponible",
        "autonomie",
        "capacite_reservoir",
        "longueur_groupe",
        "largeur_groupe",
        "hauteur_groupe",
      ] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
    }

    if (pvSources.includes(form.type_source_alimentation)) {
      (["nombre_panneaux_pv", "surface_occupee_pv", "nombre_batteries_pv", "nombre_elements_par_batterie"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
      (["boite_jonction", "batfuse", "onduleur", "coffret_dc_48v"] as (keyof SiteFormState)[]).forEach((key) => {
        const v = toBoolOrNull(form[key]);
        if (v !== null) fd.append(String(key), String(v));
      });
    }

    const tgbtValue = toBoolOrNull(form.existence_tgbt);
    if (tgbtValue !== null) fd.append("existence_tgbt", String(tgbtValue));
    if (tgbtValue === true) {
      (["support_tgbt", "nombre_disjoncteur", "type_disjoncteur_principal", "calibre_disjoncteur_principal", "etat_coffret_tgbt"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
    }

    const derivValue = toBoolOrNull(form.existence_coffret_derivation);
    if (derivValue !== null) fd.append("existence_coffret_derivation", String(derivValue));
    if (derivValue === true) {
      (["nombre_disjoncteur_derivation", "type_disjoncteur_derivation", "calibre_disjoncteur_derivation", "destination_disjoncteur_derivation"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
      const ajoutValue = toBoolOrNull(form.ajout_nouveau_coffret);
      if (ajoutValue !== null) fd.append("ajout_nouveau_coffret", String(ajoutValue));
    }

    const structureValue = toBoolOrNull(form.existence_structure_support_aerien);
    if (structureValue !== null) fd.append("existence_structure_support_aerien", String(structureValue));
    if (structureValue === true) {
      (["type_structure", "nombre_structure", "type_geometrique", "type_installation_structure", "type_support"] as (keyof SiteFormState)[]).forEach((key) => appendIfFilled(fd, key));
    }

    if (photoFile) fd.append("photo", photoFile);
    if (durationSeconds !== null) {
  fd.append("form_duration_seconds", String(durationSeconds));
}
    setSaving(true);
    setFormError("");
    try {
      if (mode === "create") await createSite(fd);
      else {
        if (!editingId) throw new Error("ID manquant pour update");
        await updateSite(editingId, fd);
      }
      setOpenModal(false);
      resetForm();
      await refresh();
    } catch (e) {
      console.error(e);
      setFormError("Erreur lors de l’enregistrement. Vérifie backend / serializer / migrations.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = window.confirm("Supprimer ce site ?");
    if (!ok) return;
    try {
      await deleteSite(id);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Erreur lors de la suppression.");
    }
  };

  const showGreenfieldFields = form.type_installation === "GREENFIELD";
  const showRooftopFields = form.type_installation === "ROOFTOP";
  const showTypeCloture = showGreenfieldFields && form.cloture === "true";
  const showTypeZone = showGreenfieldFields && form.cloture === "false";
  const showTypeEchelle = showRooftopFields && form.existence_echelle === "true";
  const showSitePartageFields = form.site_partage === "true";
  const showFibreFields = form.backhauling === "FIBRE_OPTIQUE";
  const showGroupFields = ["GROUPE_ELECTROGENE", "HYBRIDE_STEG_GROUPE", "HYBRIDE_PV_GROUPE"].includes(form.type_source_alimentation);
  const showPvFields = ["PHOTOVOLTAIQUE", "HYBRIDE_STEG_PV", "HYBRIDE_PV_GROUPE"].includes(form.type_source_alimentation);
  const showTgbtFields = form.existence_tgbt === "true";
  const showDerivationFields = form.existence_coffret_derivation === "true";

  const selectStyle: CSSProperties = {
    width: "100%",
    marginTop: 6,
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.10)",
    outline: "none",
    background: "rgba(255,255,255,0.06)",
    color: "#e5e7eb",
    appearance: "none",
    WebkitAppearance: "none",
    MozAppearance: "none",
  };

  const inputStyle: CSSProperties = {
    width: "100%",
    marginTop: 6,
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.10)",
    outline: "none",
    background: "#ffffff",
    color: "#111827",
  };

  const labelStyle: CSSProperties = { fontSize: 12, color: "#ffffff", fontWeight: 800 };

  const sectionStyle: CSSProperties = {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 18,
    padding: 16,
    background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
    boxShadow: "0 18px 40px rgba(0,0,0,0.20)",
  };

  const metricCard = (tone: "blue" | "green" | "orange" | "red") => {
    const tones = {
      blue: { bg: "rgba(59,130,246,0.12)", border: "rgba(59,130,246,0.28)" },
      green: { bg: "rgba(34,197,94,0.12)", border: "rgba(34,197,94,0.28)" },
      orange: { bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.28)" },
      red: { bg: "rgba(239,68,68,0.12)", border: "rgba(239,68,68,0.28)" },
    };
    return {
      border: `1px solid ${tones[tone].border}`,
      background: tones[tone].bg,
      borderRadius: 18,
      padding: 16,
      minHeight: 96,
      backdropFilter: "blur(10px)",
    } as CSSProperties;
  };

  const choiceOptions = (key: keyof SiteChoices | string, fallback: ChoiceItem[] = []) => {
    const fromApi = (siteChoices as Record<string, ChoiceItem[] | undefined>)[String(key)];
    return fromApi && fromApi.length > 0 ? fromApi : fallback;
  };

  const boolSelectOptions: ChoiceItem[] = [
    { value: "true", label: "Oui" },
    { value: "false", label: "Non" },
  ];

  const selectField = (field: keyof SiteFormState, label: string, options: ChoiceItem[] = choiceOptions(field), required = false) => (
    <div>
      <label style={labelStyle}>
        {label}
        {required ? " *" : ""}
      </label>
      <select value={form[field]} onChange={(e) => handleFieldChange(field, e.target.value)} style={selectStyle}>
        <option value="">Sélectionner</option>
        {options.map((item) => (
          <option key={String(item.value)} value={String(item.value)}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );

  const inputField = (field: keyof SiteFormState, label: string, type = "text", required = false) => (
    <div>
      <label style={labelStyle}>
        {label}
        {required ? " *" : ""}
      </label>
      <input type={type} value={form[field]} onChange={(e) => handleFieldChange(field, e.target.value)} style={inputStyle} />
    </div>
  );

  const structureTypeOptions: ChoiceItem[] = [
    { value: "MAT", label: "Mât" },
    { value: "PYLONET", label: "Pylonet" },
    { value: "CAMOUFLAGE_PALMIER", label: "Camouflage palmier" },
    { value: "CAMOUFLAGE_PHARE", label: "Camouflage phare" },
    { value: "CAMOUFLAGE_PIN", label: "Camouflage Arbre pin (شجرة الصنوبر)" },
    { value: "LAMPADAIRE", label: "Lampadaire" },
    { value: "PYLONE_STEG_HT", label: "Pylône STEG HT" },
  ];

  const nombreStructureOptions: ChoiceItem[] = [
    { value: "1", label: "1" },
    { value: "2", label: "2" },
    { value: "3", label: "3" },
  ];

  const typeGeometriqueOptions: ChoiceItem[] = [
    { value: "MONOPODE", label: "Monopode" },
    { value: "TRIPODE", label: "Tripode" },
    { value: "QUADRIPODE", label: "Quadripode" },
  ];

  const typeInstallationStructureOptions: ChoiceItem[] = [
    { value: "DRAPEAU", label: "Drapeau" },
    { value: "HAUBANNE", label: "Haubanné" },
    { value: "BRACONNE", label: "Braconné" },
  ];

  const typeOssatureOptions: ChoiceItem[] = [
    { value: "TUBULAIRE", label: "Tubulaire" },
    { value: "CORNIERE", label: "Cornière" },
    { value: "EL_FOULEDH", label: "El Fouledh" },
  ];


  const headerButtonStyle: CSSProperties = {
  cursor: "pointer",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 999,
  padding: isMobile ? "8px 10px" : "9px 13px",
  fontSize: isMobile ? 11 : 12,
  fontWeight: 900,
  minWidth: isMobile ? 85 : "auto",
};

const headerButtonPrimaryStyle: CSSProperties = {
  ...headerButtonStyle,
  border: "1px solid rgba(59,130,246,0.35)",
  background: "rgba(59,130,246,0.25)",
};

const headerButtonDangerStyle: CSSProperties = {
  ...headerButtonStyle,
  border: "1px solid rgba(239,68,68,0.25)",
  background: "rgba(239,68,68,0.12)",
  color: "#fca5a5",
};

  return (
  <div
    style={{
      height: "100vh",
      width: "100vw",
      overflow: "hidden",
      color: "#e5e7eb",
      background:
        "radial-gradient(1200px 600px at 20% 0%, rgba(59,130,246,0.18), transparent 60%), #0b1220",
    }}
  >
    <div
      style={{
        minHeight: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "8px 18px",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(10, 16, 28, 0.9)",
        backdropFilter: "blur(10px)",
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <div style={{ fontSize: 18, fontWeight: 900 }}>
          GeoCloud360
        </div>

        {!isMobile && (
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
            Tableau SIG — Sites GSM
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
          justifyContent: isMobile ? "center" : "flex-end",
          width: isMobile ? "100%" : "auto",
        }}
      >
        <button onClick={openCreate} style={headerButtonPrimaryStyle}>
          ➕ {isMobile ? "" : "Ajouter"}
        </button>

        <button onClick={() => navigate(-1)} style={headerButtonStyle}>
          ← {isMobile ? "" : "Retour"}
        </button>

        <button onClick={refresh} style={headerButtonStyle}>
          🔄 {isMobile ? "" : "Actualiser"}
        </button>

        <button
          onClick={() => {
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
            window.location.href = "/login";
          }}
          style={headerButtonDangerStyle}
        >
          🚪 {isMobile ? "" : "Déconnexion"}
        </button>
      </div>
    </div>

      {isMobile && (
        <div style={{ display: "flex", gap: 10, padding: 10, borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10, 16, 28, 0.9)" }}>
          <button onClick={() => setMobileView("list")} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.10)", background: mobileView === "list" ? "rgba(59,130,246,0.35)" : "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
            📋 Liste
          </button>
          <button onClick={() => setMobileView("map")} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.10)", background: mobileView === "map" ? "rgba(59,130,246,0.35)" : "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
            🗺 Carte
          </button>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", height: contentHeight, width: "100vw" }}>
        {(!isMobile || mobileView === "list") && (
          <aside style={{ width: isMobile ? "100%" : 420, minWidth: isMobile ? "100%" : 420, borderRight: isMobile ? "none" : "1px solid rgba(255,255,255,0.06)", padding: 14, overflowY: "auto", background: "rgba(255,255,255,0.02)" }}>
            <div style={{ border: "1px solid rgba(255,255,255,0.08)", background: "rgba(17,24,39,0.55)", borderRadius: 18, padding: 14, boxShadow: "0 18px 40px rgba(0,0,0,0.25)", backdropFilter: "blur(10px)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 16 }}>Tableau des sites</div>
                  <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)", marginTop: 4 }}>{filtered.length}/{sites.length} visibles</div>
                </div>
                <span style={pill("rgba(59,130,246,0.16)")}>Vue SIG</span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
                <div style={metricCard("blue")}><div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>Sites</div><div style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>{globalStats.totalSites}</div></div>
                <div style={metricCard("green")}><div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>Santé moyenne</div><div style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>{globalStats.averageHealth}%</div></div>
                <div style={metricCard("orange")}><div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>Rectifs à faire/en cours</div><div style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>{globalStats.openRectifs}</div></div>
                <div style={metricCard("red")}><div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>Sites critiques</div><div style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>{globalStats.criticalSites}</div></div>
              </div>

              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher (nom, code, gouvernorat)…" style={{ marginTop: 14, width: "100%", padding: "11px 12px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.10)", outline: "none", background: "rgba(255,255,255,0.06)", color: "#e5e7eb" }} />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                <select value={tech} onChange={(e) => setTech(e.target.value)} style={selectStyle}><option value="">Toutes technologies</option>{technologies.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                <select value={gov} onChange={(e) => setGov(e.target.value)} style={selectStyle}><option value="">Tous gouvernorats</option>{gouvernorats.map((g) => <option key={g} value={g}>{g}</option>)}</select>
                <select value={installationFilter} onChange={(e) => setInstallationFilter(e.target.value)} style={selectStyle}><option value="">Tous types d'installation</option>{installationTypes.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                <select value={healthFilter} onChange={(e) => setHealthFilter(e.target.value as "" | "stable" | "warning" | "critical")} style={selectStyle}>
                  <option value="">Tous niveaux santé</option><option value="stable">Stable</option><option value="warning">À surveiller</option><option value="critical">Critique</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button onClick={() => { setSearch(""); setTech(""); setGov(""); setInstallationFilter(""); setHealthFilter(""); }} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.10)", background: "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 800 }}>Réinitialiser</button>
                <button onClick={openCreate} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.10)", background: "rgba(59,130,246,0.22)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>+ Nouveau site</button>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              {loading && <div style={{ padding: 14, color: "rgba(229,231,235,0.7)" }}>Chargement…</div>}
              {!loading && filtered.length === 0 && <div style={{ padding: 18, borderRadius: 16, background: "rgba(17,24,39,0.45)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(229,231,235,0.75)" }}>Aucun site trouvé. Essaie de modifier les filtres.</div>}

              {!loading && filtered.map((s) => {
                const active = selected?.id === s.id;
                const insight = siteInsightMap.get(s.id);
                const healthScore = insight?.healthScore ?? 100;
                const healthColor = getHealthColor(healthScore);
                return (
                  <button key={s.id} onClick={() => { setSelected(s); if (isMobile) setMobileView("map"); }} style={{ width: "100%", textAlign: "left", cursor: "pointer", marginTop: 10, padding: 14, borderRadius: 18, border: active ? "1px solid rgba(59,130,246,0.55)" : "1px solid rgba(255,255,255,0.08)", background: active ? "rgba(59,130,246,0.14)" : "rgba(17,24,39,0.45)", color: "#e5e7eb", boxShadow: active ? "0 18px 40px rgba(0,0,0,0.25)" : "none", transition: "all 0.2s ease" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}><div style={{ fontWeight: 900, fontSize: 13 }}>{s.nom_site}</div>{techBadge(s.technologie)}</div>
                    <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 12, color: "rgba(229,231,235,0.75)" }}><span><b>Code:</b> {s.code}</span><span><b>Gov:</b> {s.gouvernorat || "—"}</span></div>
                    <div style={{ marginTop: 12 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "rgba(229,231,235,0.75)", marginBottom: 6 }}><span>Score santé</span><span style={{ fontWeight: 900, color: healthColor }}>{healthScore}% · {getHealthLabel(healthScore)}</span></div><div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}><div style={{ width: `${healthScore}%`, height: "100%", borderRadius: 999, background: healthColor }} /></div></div>
                    <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, fontSize: 11 }}>
                      <div style={{ borderRadius: 12, padding: "8px 10px", background: "rgba(255,255,255,0.04)" }}><div style={{ color: "rgba(229,231,235,0.65)" }}>Équipements</div><div style={{ fontWeight: 900, marginTop: 4 }}>{insight?.equipementsTotal ?? 0}</div></div>
                      <div style={{ borderRadius: 12, padding: "8px 10px", background: "rgba(255,255,255,0.04)" }}><div style={{ color: "rgba(229,231,235,0.65)" }}>Pannes</div><div style={{ fontWeight: 900, marginTop: 4 }}>{insight?.equipementsDefectueux ?? 0}</div></div>
                      <div style={{ borderRadius: 12, padding: "8px 10px", background: "rgba(255,255,255,0.04)" }}><div style={{ color: "rgba(229,231,235,0.65)" }}>Ouvertes</div><div style={{ fontWeight: 900, marginTop: 4 }}>{insight?.rectifsOuvertes ?? 0}</div></div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {(!isMobile || mobileView === "map") && (
          <main style={{ flex: 1, minWidth: 0, position: "relative" }}>
            <div style={{ position: "absolute", inset: 0 }}>
              <MapContainer center={center} zoom={12} zoomControl={false} style={{ height: "100%", width: "100%" }}>
                <ScaleControl position="bottomleft" />
                <ZoomControl position="topright" />
                <FlyToSelected center={center} />
           <TileLayer
  key={activeLayer}
  attribution={activeTile.attribution}
  url={activeTile.url}
/>

<LayerGroup>
  {filtered.map((s) => {
    const insight = siteInsightMap.get(s.id);
    const isActive = selected?.id === s.id;

    return (
      <Marker
        key={s.id}
        position={parsePoint(s.location)}
        icon={createSiteIcon((markerColorBySite(s)), isActive)}
        eventHandlers={{ click: () => setSelected(s) }}
      >
        <Popup>
          <div style={{ minWidth: 220 }}>
            <div style={{ fontWeight: 900, fontSize: 14 }}>{s.nom_site}</div>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.7)", marginTop: 4 }}>
              Code: {s.code}
            </div>
            <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span style={{ ...pill("rgba(59,130,246,0.12)", "#0f172a"), border: "1px solid rgba(15,23,42,0.08)" }}>
                {s.technologie || "N/A"}
              </span>
              <span style={{ ...pill("rgba(34,197,94,0.12)", "#0f172a"), border: "1px solid rgba(15,23,42,0.08)" }}>
                Santé {insight?.healthScore ?? 100}%
              </span>
            </div>
          </div>
        </Popup>
      </Marker>
    );
  })}
</LayerGroup>

<LayerGroup>
  {filtered
    .filter((s) => (siteInsightMap.get(s.id)?.healthScore ?? 100) < 55)
    .map((s) => (
      <CircleMarker
        key={`critical-${s.id}`}
        center={parsePoint(s.location)}
        radius={20}
        pathOptions={{
          color: "#ef4444",
          fillColor: "#ef4444",
          fillOpacity: 0.16,
          weight: 2,
        }}
      />
    ))}
</LayerGroup>
<MapClick
  onPick={(lat, lng) => {
    if (!openModal) {
      openCreate();
      setTimeout(() => {
        autoFillFromCoordinates(lat, lng);
      }, 0);
    } else {
      autoFillFromCoordinates(lat, lng);
    }
  }}
/>              </MapContainer>
<FloatingLayerSwitcher
  activeLayer={activeLayer}
  onChange={setActiveLayer}
/>
            </div>

            <MapLegend />

            {!isMobile && selected && (
              <div style={{ position: "absolute", right: 16, bottom: 16, width: 390, borderRadius: 18, border: "1px solid rgba(255,255,255,0.10)", background: "rgba(17,24,39,0.78)", backdropFilter: "blur(10px)", padding: 16, boxShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
                {(() => {
                  const insight = siteInsightMap.get(selected.id);
                  const healthScore = insight?.healthScore ?? 100;
                  const healthColor = getHealthColor(healthScore);
                  return <><div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}><div><div style={{ fontWeight: 900, fontSize: 16 }}>{selected.nom_site}</div><div style={{ marginTop: 6, fontSize: 12, color: "rgba(229,231,235,0.70)" }}>{selected.code} · {selected.gouvernorat || "—"}</div></div>{techBadge(selected.technologie)}</div><div style={{ marginTop: 14 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}><span style={{ color: "rgba(229,231,235,0.70)" }}>Indice de santé</span><span style={{ fontWeight: 900, color: healthColor }}>{healthScore}% · {getHealthLabel(healthScore)}</span></div><div style={{ height: 10, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}><div style={{ width: `${healthScore}%`, height: "100%", background: healthColor, borderRadius: 999 }} /></div></div><div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}><div style={{ borderRadius: 14, padding: 12, background: "rgba(255,255,255,0.04)" }}><div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>Équipements</div><div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{insight?.equipementsTotal ?? 0}</div></div><div style={{ borderRadius: 14, padding: 12, background: "rgba(255,255,255,0.04)" }}><div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>Rectifs</div><div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{insight?.rectifsTotal ?? 0}</div></div><div style={{ borderRadius: 14, padding: 12, background: "rgba(255,255,255,0.04)" }}><div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>Défectueux</div><div style={{ fontSize: 22, fontWeight: 900, marginTop: 6, color: "#ef4444" }}>{insight?.equipementsDefectueux ?? 0}</div></div><div style={{ borderRadius: 14, padding: 12, background: "rgba(255,255,255,0.04)" }}><div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>Ouvertes</div><div style={{ fontSize: 22, fontWeight: 900, marginTop: 6, color: "#f59e0b" }}>{insight?.rectifsOuvertes ?? 0}</div></div></div><div style={{ marginTop: 14, fontSize: 12, color: "rgba(229,231,235,0.78)", display: "grid", gap: 6 }}><div><b>Arrondissement:</b> {selected.zone_gouvernementale || "—"}</div><div><b>Installation:</b> {selected.type_installation || "—"}</div><div><b>Coordonnées:</b> {parsePoint(selected.location).join(", ")}</div></div>{selected.photo && <div style={{ marginTop: 14 }}><img src={toPhotoUrl(selected.photo)} alt={selected.nom_site} style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 14, border: "1px solid rgba(255,255,255,0.10)", display: "block" }} /></div>}<div style={{ display: "flex", gap: 10, marginTop: 14 }}><button onClick={() => openEdit(selected)} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.22)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>Modifier</button><button onClick={() => handleDelete(selected.id)} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(239,68,68,0.18)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>Supprimer</button></div></>;
                })()}
              </div>
            )}
          </main>
        )}
      </div>

      {openModal && (
        <ModalPortal>
          <div onClick={() => !saving && setOpenModal(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 999999 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: 980, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto", borderRadius: 18, border: "1px solid rgba(255,255,255,0.10)", background: "rgba(17,24,39,0.94)", backdropFilter: "blur(10px)", padding: 18, boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div><div style={{ fontSize: 18, fontWeight: 900, color: "#ffffff"}}>{mode === "create" ? "Ajouter un site" : "Modifier le site"}</div><div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)", marginTop: 4 }}>Clique sur la carte pour renseigner rapidement les coordonnées GPS.</div></div>
                <button disabled={saving} onClick={() => setOpenModal(false)} style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 10, padding: "8px 10px", fontSize: 12, fontWeight: 900 }}>✕</button>
              </div>

              <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.18)", fontSize: 12, color: "rgba(219,234,254,0.95)" }}><b>Temps de remplissage actuel :</b> {formStartTime ? formatDuration(elapsedSeconds) : "—"}{fillDuration !== null && <> | <b>Dernière durée calculée :</b> {formatDuration(fillDuration)}</>}</div>
              {formError && <div style={{ marginTop: 12, padding: 12, borderRadius: 14, border: "1px solid rgba(239,68,68,0.30)", background: "rgba(239,68,68,0.10)", color: "rgba(254,226,226,0.95)", fontSize: 12, fontWeight: 800 }}>{formError}</div>}

              <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Informations principales</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {inputField("nom_site", "Nom du site", "text", true)}
                    {inputField("code", "Code", "text", true)}
                    {selectField("technologie", "Technologie", choiceOptions("technologie"), true)}
                    {selectField("statut_operationnel", "Statut opérationnel", [
                      { value: "EN_LIGNE", label: "En ligne" },
                      { value: "HORS_LIGNE", label: "Hors ligne" },
                      { value: "MAINTENANCE", label: "En maintenance" },
                      { value: "PANNE", label: "Panne" },
  { value: "PROBLEME_VOISINAGE", label: "Problème voisinage" },
])}

{["HORS_LIGNE", "PANNE", "PROBLEME_VOISINAGE"].includes(form.statut_operationnel) &&
  inputField("raison_hors_ligne", "Raison hors ligne")
}



{selectField(
  "zone_defense",
  "Zone défense",
  boolSelectOptions
)}
                    {selectField("zone_gouvernementale", "Zone gouvernementale", choiceOptions("zone_gouvernementale"), true)}
                    <div><label style={labelStyle}>Gouvernorat *</label><select value={form.gouvernorat} onChange={(e) => handleFieldChange("gouvernorat", e.target.value)} style={selectStyle} disabled={!form.zone_gouvernementale}><option value="">Sélectionner</option>{gouvernoratOptions.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>
                    {inputField("date_survey", "Date Survey", "date")}
                    {inputField("lat", "Latitude", "text", true)}
                    {inputField("lng", "Longitude", "text", true)}
                    {inputField("altitude", "Altitude (m)", "text")}
{inputField("adresse", "Adresse automatique", "text")}
{inputField("type_zone_auto", "Zone détectée automatiquement", "text")}
                  </div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Type d’installation Site</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {selectField("type_installation", "Type d’installation Site", choiceOptions("type_installation"), true)}
                    {showGreenfieldFields && <>{selectField("cloture", "Clôture du site", choiceOptions("cloture", boolSelectOptions), true)}{showTypeCloture && <>{selectField("type_cloture", "Type de clôture", choiceOptions("type_cloture"), true)}<div><label style={labelStyle}>Photo clôture</label><input type="file" accept="image/*" onChange={(e) => setPhotoClotureFile(e.target.files?.[0] ?? null)} style={{ width: "100%", marginTop: 6 }} /></div></>}{showTypeZone && selectField("type_zone", "Type de zone", choiceOptions("type_zone"), true)}</>}
                    {showRooftopFields && <>{selectField("nature_installation", "Nature d’installation du site", choiceOptions("nature_installation"), true)}{inputField("hauteur_immeuble", "Hauteur immeuble ou maison (m)")}{inputField("nombre_etage", "Nombre d’étage")}{inputField("largeur_escalier", "Largeur escalier (m)")}{inputField("hauteur_rampe", "Hauteur de la rampe (m)")}{inputField("largeur_porte_principale", "Largeur porte entrée principale")}{inputField("largeur_porte_toit", "Largeur porte accès toit")}{selectField("existence_echelle", "Existence échelle", choiceOptions("existence_echelle", boolSelectOptions))}{showTypeEchelle && <>{selectField("type_echelle", "Type d’échelle", choiceOptions("type_echelle"), true)}<div><label style={labelStyle}>Photo échelle</label><input type="file" accept="image/*" onChange={(e) => setPhotoEchelleFile(e.target.files?.[0] ?? null)} style={{ width: "100%", marginTop: 6 }} /></div></>}</>}
                  </div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Surfaces & BTS</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{inputField("surface_totale", "Surface totale du site (m²)")}{inputField("surface_occupee", "Surface occupée (m²)")}{inputField("surface_disponible", "Surface disponible (m²)")}{selectField("type_couverture", "Type de couverture", choiceOptions("type_couverture"))}{selectField("type_installation_bts", "Type Installation BTS", choiceOptions("type_installation_bts"))}{form.type_installation_bts && <>{inputField("cdc_hauteur_sol", "CDC hauteur/sol (m)")}{inputField("cdc_longueur_totale", "CDC longueur totale (m)")}{inputField("cdc_largeur", "CDC largeur (m)")}</>}{form.type_installation_bts === "INDOOR" && <>{inputField("nombre_salles_utilisees", "Nombre de salles utilisées")}{inputField("salle_1_largeur", "Salle 1 largeur (m)")}{inputField("salle_1_longueur", "Salle 1 longueur (m)")}{inputField("salle_1_hauteur", "Salle 1 hauteur (m)")}{inputField("salle_1_surface", "Salle 1 surface (m²)")}{selectField("type_shelter", "Shelter", [{ value: "SHELTER_TERRE", label: "Shelter sur Terre" }, { value: "SHELTER_TOIT", label: "Shelter sur Toît" }])}</>}{selectField("environnement", "Nature zone Site", choiceOptions("environnement"))}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Partages</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("site_partage_tt", "Existence de partages chez TT", choiceOptions("site_partage_tt", boolSelectOptions))}{form.site_partage_tt === "true" && <>{selectField("operateur_partage_tt", "Opérateur concerné / organisme", choiceOptions("operateur_partage"))}{selectField("type_partage_tt", "Type de partage", choiceOptions("type_partage"))}</>}{selectField("site_partage_autres", "Existence de partages chez autres", choiceOptions("site_partage_autres", boolSelectOptions))}{form.site_partage_autres === "true" && selectField("type_partage_autres", "Type de partage", choiceOptions("type_partage"))}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Accès & sécurité du site</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("disponibilite_acces", "Disponibilité d’accès au site", choiceOptions("disponibilite_acces"))}{selectField("type_autorisation_acces", "Type d’autorisation d’accès", choiceOptions("type_autorisation_acces"))}{selectField("modalite_autorisation", "Modalité d’autorisation", choiceOptions("modalite_autorisation"))}{selectField("existence_camera", "Existence caméra de surveillance", choiceOptions("existence_camera", boolSelectOptions))}{form.existence_camera === "true" && inputField("nombre_camera", "Nombre de caméra")}{selectField("existence_controleur_acces", "Existence contrôleur d’accès à distance", choiceOptions("existence_controleur_acces", boolSelectOptions))}{form.existence_controleur_acces === "true" && selectField("type_controleur_acces", "Type contrôleur d’accès", choiceOptions("type_controleur_acces"))}{selectField("type_parcours_acces", "Type de parcours pour l’accès au site", choiceOptions("type_parcours_acces"))}{selectField("nature_parcours_site", "Nature de parcours pour le site", choiceOptions("nature_parcours_site"))}{["ROUTE_PUIS_PISTE", "PISTE_LONGUE_DISTANCE"].includes(form.nature_parcours_site) && inputField("longueur_piste", "Longueur piste")}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Structure support aérien</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("existence_structure_support_aerien", "Existence structure support aérien", choiceOptions("existence_structure_support_aerien", boolSelectOptions))}{form.existence_structure_support_aerien === "true" && <>{selectField("type_structure", "Type de structure", choiceOptions("type_structure", structureTypeOptions))}{selectField("nombre_structure", "Nombre de structure", nombreStructureOptions)}{selectField("type_geometrique", "Type géométrique structure", choiceOptions("type_geometrique", typeGeometriqueOptions))}{selectField("type_installation_structure", "Type d’installation", choiceOptions("type_installation_structure", typeInstallationStructureOptions))}{selectField("type_support", "Type d’ossature du structure", choiceOptions("type_support", typeOssatureOptions))}</>}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Backhauling</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("backhauling", "Backhauling", choiceOptions("backhauling"))}{showFibreFields && <>{selectField("type_fibre", "Type fibre", choiceOptions("type_fibre"))}{inputField("nombre_fo", "Nombre FO")}{inputField("nombre_ports_tiroir", "Nombre ports tiroir")}{inputField("nombre_ports_occupe", "Nombre ports occupés")}{inputField("site_rattachement", "Site de rattachement")}</>}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Alimentation</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("type_source_alimentation", "Type source alimentation", choiceOptions("type_source_alimentation"))}{showGroupFields && <>{inputField("modele_groupe", "Modèle groupe")}{inputField("numero_serie_groupe", "N° série groupe")}{inputField("puissance_kva", "Puissance kVA")}{inputField("puissance_kw", "Puissance kW")}{inputField("tension_principale", "Tension principale")}{inputField("tension_disponible", "Tension disponible")}{inputField("autonomie", "Autonomie")}{inputField("capacite_reservoir", "Capacité réservoir")}</>}{showPvFields && <>{inputField("nombre_panneaux_pv", "Nombre panneaux PV")}{inputField("surface_occupee_pv", "Surface occupée PV")}{inputField("nombre_batteries_pv", "Nombre batteries PV")}{inputField("nombre_elements_par_batterie", "Nombre éléments / batterie")}{selectField("boite_jonction", "Boîte jonction", choiceOptions("boite_jonction", boolSelectOptions))}{selectField("batfuse", "Batfuse", choiceOptions("batfuse", boolSelectOptions))}{selectField("onduleur", "Onduleur", choiceOptions("onduleur", boolSelectOptions))}{selectField("coffret_dc_48v", "Coffret DC 48V", choiceOptions("coffret_dc_48v", boolSelectOptions))}</>}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>TGBT</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("existence_tgbt", "Existence TGBT", choiceOptions("existence_tgbt", boolSelectOptions))}{showTgbtFields && <>{selectField("support_tgbt", "Support TGBT", choiceOptions("support_tgbt"))}{inputField("nombre_disjoncteur", "Nombre disjoncteurs")}{selectField("type_disjoncteur_principal", "Type disjoncteur principal", choiceOptions("type_disjoncteur_principal"))}{selectField("calibre_disjoncteur_principal", "Calibre principal", choiceOptions("calibre_disjoncteur_principal"))}{selectField("etat_coffret_tgbt", "État coffret TGBT", choiceOptions("etat_coffret_tgbt"))}</>}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Coffret dérivation</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{selectField("existence_coffret_derivation", "Existence coffret dérivation", choiceOptions("existence_coffret_derivation", boolSelectOptions))}{showDerivationFields && <>{inputField("nombre_disjoncteur_derivation", "Nombre disjoncteurs dérivation")}{selectField("type_disjoncteur_derivation", "Type disjoncteur dérivation", choiceOptions("type_disjoncteur_derivation"))}{selectField("calibre_disjoncteur_derivation", "Calibre dérivation", choiceOptions("calibre_disjoncteur_derivation"))}{inputField("destination_disjoncteur_derivation", "Destination dérivation")}{selectField("ajout_nouveau_coffret", "Ajout nouveau coffret", choiceOptions("ajout_nouveau_coffret", boolSelectOptions))}</>}</div>
                </div>

                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>Photo principale</div>
                  <div><label style={labelStyle}>Photo site</label><input
  type="file"   
  accept="image/*"
  onChange={(e) => {
    const file = e.target.files?.[0];

    if (file) {
      setPhotoFile(file);

      // IA déclenchée automatiquement
      analyzeImageWithAI(file);
    }
  }}
  style={{ width: "100%", marginTop: 6 }}
/></div>
                </div>
              </div>

              <div style={{ height: 16 }} />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button disabled={saving} onClick={() => setOpenModal(false)} style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>Annuler</button>
                <button disabled={saving} onClick={submitForm} style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.25)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>{saving ? "Enregistrement..." : mode === "create" ? "Ajouter" : "Enregistrer"}</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}