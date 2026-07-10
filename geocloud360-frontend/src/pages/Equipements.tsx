// src/pages/Equipements.tsx
import { useEffect, useMemo, useState } from "react";
import type { ReactNode, CSSProperties } from "react";
import ReactDOM from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  getEquipements,
  createEquipement,
  updateEquipement,
  deleteEquipement,
  getSites,
  getFormChoices,
} from "../services/api";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ChoiceItem {
  value: string | number | boolean;
  label: string;
}

interface Site {
  id: number;
  nom_site: string;
  code: string;
  technologie?: string;
}

interface Equipement {
  id: number;
  site: number;
  type_equipement: string;
  etat: string;
  indoor_outdoor: string;
  numero_serie?: string | null;
  date_installation?: string | null;
  photo?: string | null;
  marque?: string | null;
  bande_rru?: string | null;
  modele?: string | null;
  nombre?: number | null;
  nombre_bts?: number | null;
  nombre_batteries?: number | null;
  part_number?: string | null;
  date_fabrication?: string | null;
  emplacement_rru?: string | null;
  emplacement_combiner?: string | null;
  bande_combiner?: string | null;
  bande_tma?: string | null;
  source_energie?: string | null;
  source_autre?: string | null;
  type_disjoncteur_source?: string | null;
  calibre_disjoncteur_source?: string | null;
  section_bornier_source?: string | null;
  existence_tgbt?: boolean | null;
  nombre_disjoncteur?: number | null;
  type_disjoncteur_principal?: string | null;
  calibre_disjoncteur_principal?: string | null;
  section_bornier_principal?: string | null;
  type_cabinet_radio?: string | null;
  largeur_socle?: number | null;
  longueur_socle?: number | null;
  hauteur_socle?: number | null;
  type_socle_support_bts?: string | null;
  disponibilite_extension_bts?: boolean | null;
  dimensions_espace_extension?: string | null;
  existence_abri_bts?: boolean | null;
  emplacement_equipement_existant?: string | null;
  nombre_equipement_existant?: number | null;
  type_support_bts_operateur?: string | null;
  dimensions_support_operateur?: string | null;
}

type EquipementForm = {
  site: string;
  type_equipement: string;
  etat: string;
  indoor_outdoor: string;
  numero_serie: string;
  date_installation: string;
  marque: string;
  bande_rru: string;
  modele: string;
  nombre: string;
  nombre_bts: string;
  nombre_batteries: string;
  part_number: string;
  date_fabrication: string;
  emplacement_rru: string;
  emplacement_combiner: string;
  bande_combiner: string;
  bande_tma: string;
  source_energie: string;
  source_autre: string;
  type_disjoncteur_source: string;
  calibre_disjoncteur_source: string;
  section_bornier_source: string;
  existence_tgbt: string;
  nombre_disjoncteur: string;
  type_disjoncteur_principal: string;
  calibre_disjoncteur_principal: string;
  section_bornier_principal: string;
  type_cabinet_radio: string;
  largeur_socle: string;
  longueur_socle: string;
  hauteur_socle: string;
  type_socle_support_bts: string;
  disponibilite_extension_bts: string;
  dimensions_espace_extension: string;
  existence_abri_bts: string;
  emplacement_equipement_existant: string;
  nombre_equipement_existant: string;
  type_support_bts_operateur: string;
  dimensions_support_operateur: string;
};

const initialForm: EquipementForm = {
  site: "",
  type_equipement: "",
  etat: "",
  indoor_outdoor: "",
  numero_serie: "",
  date_installation: "",
  marque: "",
  bande_rru: "",
  modele: "",
  nombre: "",
  nombre_bts: "",
  nombre_batteries: "",
  part_number: "",
  date_fabrication: "",
  emplacement_rru: "",
  emplacement_combiner: "",
  bande_combiner: "",
  bande_tma: "",
  source_energie: "",
  source_autre: "",
  type_disjoncteur_source: "",
  calibre_disjoncteur_source: "",
  section_bornier_source: "",
  existence_tgbt: "",
  nombre_disjoncteur: "",
  type_disjoncteur_principal: "",
  calibre_disjoncteur_principal: "",
  section_bornier_principal: "",
  type_cabinet_radio: "",
  largeur_socle: "",
  longueur_socle: "",
  hauteur_socle: "",
  type_socle_support_bts: "",
  disponibilite_extension_bts: "",
  dimensions_espace_extension: "",
  existence_abri_bts: "",
  emplacement_equipement_existant: "",
  nombre_equipement_existant: "",
  type_support_bts_operateur: "",
  dimensions_support_operateur: "",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toBoolOrNull(value: string): boolean | null {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

function boolToString(value?: boolean | null): string {
  return value === true ? "true" : value === false ? "false" : "";
}

function valueToString(value: unknown): string {
  if (typeof value === "boolean") return boolToString(value);
  if (value === null || value === undefined) return "";
  return String(value);
}

function getPhotoUrl(photo?: string | null): string {
  if (!photo) return "";
  if (photo.startsWith("http")) return photo;
  return `http://127.0.0.1:8000${photo}`;
}

function ModalPortal({ children }: { children: ReactNode }) {
  return ReactDOM.createPortal(children, document.body);
}

function pill(bg: string, color = "#e5e7eb"): CSSProperties {
  return {
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 900,
    background: bg,
    color,
    border: "1px solid rgba(255,255,255,0.10)",
    whiteSpace: "nowrap",
  };
}

function getEtatStyle(etat?: string): CSSProperties {
  if (etat === "OK") return pill("rgba(34,197,94,0.18)");
  if (etat === "MAINTENANCE" || etat === "En maintenance")
    return pill("rgba(245,158,11,0.18)");
  if (etat === "DEFECTUEUX" || etat === "Défectueux")
    return pill("rgba(239,68,68,0.18)");
  return pill("rgba(100,116,139,0.18)");
}

function getHealthColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 55) return "#f59e0b";
  return "#ef4444";
}

// ─── Static choice lists (used when API choices absent) ──────────────────────

const TYPE_EQUIPEMENT_OPTIONS: ChoiceItem[] = [
  { value: "BTS", label: "BTS / Node B" },
  { value: "RRU", label: "RRU" },
  { value: "BATTERIE", label: "Batterie" },
  { value: "COMBINER", label: "Combiner" },
  { value: "TMA", label: "TMA" },
  { value: "RADIO", label: "Équipement radio" },
  { value: "ENERGIE", label: "Énergie" },
  { value: "CABINET_RADIO", label: "Cabinet radio" },
  { value: "EQUIPEMENT_OOREDOO", label: "Équipement Ooredoo" },
  { value: "EQUIPEMENT_ORANGE", label: "Équipement Orange" },
  { value: "AUTRE", label: "Autre" },
];

const ETAT_OPTIONS: ChoiceItem[] = [
  { value: "OK", label: "OK" },
  { value: "DEFECTUEUX", label: "Défectueux" },
  { value: "MAINTENANCE", label: "En maintenance" },
];

const EMPLACEMENT_OPTIONS: ChoiceItem[] = [
  { value: "INDOOR", label: "Indoor" },
  { value: "OUTDOOR", label: "Outdoor" },
  { value: "BAS_PIED_STRUCTURE", label: "En bas au pied du structure" },
  { value: "DERRIERE_ANTENNES", label: "Derrière les antennes" },
  { value: "CONTRE_PIED", label: "Contre pied structure" },
  { value: "CONTRE_SUPPORT_RRU", label: "Contre support RRU" },
  { value: "BAS_STRUCTURE", label: "En bas structure" },
];

const MARQUE_OPTIONS: ChoiceItem[] = [
  { value: "ERICSSON", label: "Ericsson" },
  { value: "NOKIA_SIEMENS", label: "Nokia Siemens" },
  { value: "HUAWEI", label: "Huawei" },
  { value: "AUTRE", label: "Autre" },
];

const BANDE_RRU_OPTIONS: ChoiceItem[] = [
  { value: "800", label: "RRU 800" },
  { value: "900", label: "RRU 900" },
  { value: "1800", label: "RRU 1800" },
  { value: "2100", label: "RRU 2100" },
  { value: "800_900", label: "RRU 800/900" },
  { value: "1800_2100", label: "RRU 1800/2100" },
];

const SOURCE_ENERGIE_OPTIONS: ChoiceItem[] = [
  { value: "STEG", label: "STEG" },
  { value: "AUTRES", label: "Autres" },
  { value: "PHOTOVOLTAIQUE", label: "Photovoltaïque" },
  { value: "SOUS_COMPTAGE", label: "Sous comptage" },
];

const TYPE_CABINET_RADIO_OPTIONS: ChoiceItem[] = [
  { value: "APM30", label: "APM 30" },
  { value: "APM100", label: "APM 100" },
  { value: "TP48", label: "TP 48" },
  { value: "MTS9300", label: "MTS 9300" },
  { value: "SSC02", label: "SSC02" },
  { value: "RBS6601", label: "RBS6601" },
  { value: "RBS6602", label: "RBS6602" },
  { value: "RBS6102", label: "RBS6102" },
  { value: "DBS9300", label: "DBS9300" },
];

const TYPE_SOCLE_OPTIONS: ChoiceItem[] = [
  { value: "BETON_ARME", label: "Béton armé" },
  { value: "BETON_HEA", label: "Béton avec HEA" },
  { value: "HEA", label: "HEA" },
  { value: "HEA_DIAGONALE", label: "HEA en diagonale sur structure aérien" },
];

const CALIBRE_OPTIONS: ChoiceItem[] = [
  "2x10","2x16","2x20","2x25","2x32","2x40","2x50","2x63","2x80",
  "2x100","2x120","2x140","2x160","2x180","2x200",
  "4x10","4x16","4x20","4x25","4x32","4x40","4x50","4x63","4x80",
  "4x100","4x120","4x140","4x160","4x180","4x200",
].map((v) => ({ value: v, label: v }));

const TYPE_DISJ_OPTIONS: ChoiceItem[] = [
  { value: "MONOPHASE", label: "Monophasé (1P)" },
  { value: "TRIPHASE", label: "Triphasé (3P)" },
];

const BOOL_OPTIONS: ChoiceItem[] = [
  { value: "true", label: "Oui" },
  { value: "false", label: "Non" },
];

const EMPLACEMENT_COMBINER_OPTIONS: ChoiceItem[] = [
  { value: "BAS_STRUCTURE_CDC", label: "En bas du structure sur CDC" },
  { value: "DERRIERE_ANTENNES", label: "Derrière les antennes" },
  { value: "CONTRE_PIED", label: "Contre pied structure" },
  { value: "CONTRE_SUPPORT_RRU", label: "Contre support RRU" },
  { value: "CONTRE_SUPPORT_RRU_BAS", label: "Contre support RRU en bas structure" },
];

const EMPLACEMENT_RRU_OPTIONS: ChoiceItem[] = [
  { value: "BAS_PIED_STRUCTURE", label: "En bas au pied du structure" },
  { value: "DERRIERE_ANTENNES", label: "Derrière les antennes" },
  { value: "CONTRE_PIED", label: "Contre pied structure" },
  { value: "CONTRE_SUPPORT_RRU", label: "Contre support RRU" },
];

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Equipements() {
  const navigate = useNavigate();

  const [items, setItems] = useState<Equipement[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);

  const [equipChoices, setEquipChoices] = useState<Record<string, ChoiceItem[]>>({});

  const [search, setSearch] = useState("");
  const [etatFilter, setEtatFilter] = useState("");
  const [ioFilter, setIoFilter] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");

  const [selected, setSelected] = useState<Equipement | null>(null);

  const [openModal, setOpenModal] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState<EquipementForm>(initialForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const isMobile = window.innerWidth < 900;

  // ── Styles ────────────────────────────────────────────────────────────────

  const cardStyle: CSSProperties = {
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(17,24,39,0.55)",
    borderRadius: 18,
    padding: 16,
    boxShadow: "0 18px 40px rgba(0,0,0,0.25)",
    backdropFilter: "blur(10px)",
  };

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

  // ── Data loading ───────────────────────────────────────────────────────────

  const refresh = async () => {
    setLoading(true);
    try {
      const [eqRes, siteRes] = await Promise.all([getEquipements(), getSites()]);
      const eqData: Equipement[] = eqRes.data ?? [];
      const siteData: Site[] = siteRes.data ?? [];
      setItems(eqData);
      setSites(siteData);
      setSelected((prev) => {
        if (!prev) return eqData[0] ?? null;
        const same = eqData.find((x) => x.id === prev.id);
        return same ?? eqData[0] ?? null;
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadChoices = async () => {
    try {
      const res = await getFormChoices();
      setEquipChoices(res.data?.choices?.equipement || {});
    } catch (e) {
      console.error("Erreur chargement choices équipements", e);
    }
  };

  useEffect(() => {
    refresh();
    loadChoices();
  }, []);

  // ── Computed ───────────────────────────────────────────────────────────────

  const siteMap = useMemo(() => {
    const map = new Map<number, Site>();
    sites.forEach((s) => map.set(s.id, s));
    return map;
  }, [sites]);

  const brands = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => { if (i.marque) set.add(i.marque); });
    return Array.from(set).sort();
  }, [items]);

  const equipTypes = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => { if (i.type_equipement) set.add(i.type_equipement); });
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((e) => {
      const site = siteMap.get(e.site);
      const okSearch = q
        ? (e.type_equipement || "").toLowerCase().includes(q) ||
          (e.numero_serie || "").toLowerCase().includes(q) ||
          (e.marque || "").toLowerCase().includes(q) ||
          (site?.nom_site || "").toLowerCase().includes(q) ||
          (site?.code || "").toLowerCase().includes(q)
        : true;
      const okEtat = etatFilter ? e.etat === etatFilter : true;
      const okIO = ioFilter ? e.indoor_outdoor === ioFilter : true;
      const okSite = siteFilter ? String(e.site) === siteFilter : true;
      const okType = typeFilter ? e.type_equipement === typeFilter : true;
      const okBrand = brandFilter ? e.marque === brandFilter : true;
      return okSearch && okEtat && okIO && okSite && okType && okBrand;
    });
  }, [items, search, etatFilter, ioFilter, siteFilter, typeFilter, brandFilter, siteMap]);

  const stats = useMemo(() => {
    const total = items.length;
    const ok = items.filter((i) => i.etat === "OK").length;
    const maintenance = items.filter((i) => i.etat === "MAINTENANCE" || i.etat === "En maintenance").length;
    const defectueux = items.filter((i) => i.etat === "DEFECTUEUX" || i.etat === "Défectueux").length;
    const healthScore = total > 0
      ? Math.max(0, Math.min(100, Math.round((ok / total) * 100 - maintenance * 2 - defectueux * 5)))
      : 100;
    return { total, ok, maintenance, defectueux, healthScore };
  }, [items]);

  // ── Choice helper ──────────────────────────────────────────────────────────

  const choiceOptions = (key: string, fallback: ChoiceItem[] = []) => {
    const fromApi = equipChoices[key];
    return fromApi && fromApi.length > 0 ? fromApi : fallback;
  };

  // ── Visibility flags (conditional fields) ─────────────────────────────────

  const isRRU = form.type_equipement === "RRU";
  const isBTS = form.type_equipement === "BTS";
  const isBatterie = form.type_equipement === "BATTERIE";
  const isCombiner = form.type_equipement === "COMBINER";
  const isTMA = form.type_equipement === "TMA";
  const isCabinetRadio = form.type_equipement === "CABINET_RADIO";
  const isEnergie = form.type_equipement === "ENERGIE";
  const isOoredoo = form.type_equipement === "EQUIPEMENT_OOREDOO";
  const isOrange = form.type_equipement === "EQUIPEMENT_ORANGE";
  const isOperateurTiers = isOoredoo || isOrange;

  const showSourceAutre = form.source_energie === "AUTRES";
  const showTGBTFields = form.existence_tgbt === "true";
  const showExtensionDimensions = form.disponibilite_extension_bts === "true";

  // ── Form handlers ──────────────────────────────────────────────────────────

  const handleFieldChange = (field: keyof EquipementForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };

      // Reset RRU bande if type changes away from RRU
      if (field === "type_equipement" && value !== "RRU") {
        next.bande_rru = "";
        next.emplacement_rru = "";
      }
      // Reset combiner fields if not combiner
      if (field === "type_equipement" && value !== "COMBINER") {
        next.emplacement_combiner = "";
        next.bande_combiner = "";
      }
      // Reset TMA bande if not TMA
      if (field === "type_equipement" && value !== "TMA") {
        next.bande_tma = "";
      }
      // Reset batterie-specific if not batterie
      if (field === "type_equipement" && value !== "BATTERIE") {
        next.nombre_batteries = "";
        next.part_number = "";
        next.date_fabrication = "";
      }
      // Reset BTS-specific
      if (field === "type_equipement" && value !== "BTS") {
        next.nombre_bts = "";
        next.type_cabinet_radio = "";
        next.largeur_socle = "";
        next.longueur_socle = "";
        next.hauteur_socle = "";
        next.type_socle_support_bts = "";
        next.disponibilite_extension_bts = "";
        next.dimensions_espace_extension = "";
        next.existence_abri_bts = "";
      }
      // Reset cabinet radio if not cabinet_radio
      if (field === "type_equipement" && value !== "CABINET_RADIO") {
        next.type_cabinet_radio = "";
      }
      // Reset opérateur tiers fields
      if (field === "type_equipement" && value !== "EQUIPEMENT_OOREDOO" && value !== "EQUIPEMENT_ORANGE") {
        next.emplacement_equipement_existant = "";
        next.nombre_equipement_existant = "";
        next.type_support_bts_operateur = "";
        next.dimensions_support_operateur = "";
      }
      // Reset TGBT details if existence = false
      if (field === "existence_tgbt" && value !== "true") {
        next.nombre_disjoncteur = "";
        next.type_disjoncteur_principal = "";
        next.calibre_disjoncteur_principal = "";
        next.section_bornier_principal = "";
      }
      // Reset extension dimensions if not available
      if (field === "disponibilite_extension_bts" && value !== "true") {
        next.dimensions_espace_extension = "";
      }
      // Reset source_autre if source changes
      if (field === "source_energie" && value !== "AUTRES") {
        next.source_autre = "";
      }
      return next;
    });
  };

  const resetForm = () => {
    setForm(initialForm);
    setPhotoFile(null);
    setFormError("");
  };

  const openCreate = () => {
    setMode("create");
    setEditingId(null);
    resetForm();
    setOpenModal(true);
  };

  const openEdit = (e: Equipement) => {
    setMode("edit");
    setEditingId(e.id);
    setForm({
      site: e.site ? String(e.site) : "",
      type_equipement: e.type_equipement ?? "",
      etat: e.etat ?? "",
      indoor_outdoor: e.indoor_outdoor ?? "",
      numero_serie: e.numero_serie ?? "",
      date_installation: e.date_installation ? e.date_installation.slice(0, 10) : "",
      marque: e.marque ?? "",
      bande_rru: e.bande_rru ?? "",
      modele: e.modele ?? "",
      nombre: valueToString(e.nombre),
      nombre_bts: valueToString(e.nombre_bts),
      nombre_batteries: valueToString(e.nombre_batteries),
      part_number: e.part_number ?? "",
      date_fabrication: e.date_fabrication ? e.date_fabrication.slice(0, 10) : "",
      emplacement_rru: e.emplacement_rru ?? "",
      emplacement_combiner: e.emplacement_combiner ?? "",
      bande_combiner: e.bande_combiner ?? "",
      bande_tma: e.bande_tma ?? "",
      source_energie: e.source_energie ?? "",
      source_autre: e.source_autre ?? "",
      type_disjoncteur_source: e.type_disjoncteur_source ?? "",
      calibre_disjoncteur_source: e.calibre_disjoncteur_source ?? "",
      section_bornier_source: e.section_bornier_source ?? "",
      existence_tgbt: boolToString(e.existence_tgbt),
      nombre_disjoncteur: valueToString(e.nombre_disjoncteur),
      type_disjoncteur_principal: e.type_disjoncteur_principal ?? "",
      calibre_disjoncteur_principal: e.calibre_disjoncteur_principal ?? "",
      section_bornier_principal: e.section_bornier_principal ?? "",
      type_cabinet_radio: e.type_cabinet_radio ?? "",
      largeur_socle: valueToString(e.largeur_socle),
      longueur_socle: valueToString(e.longueur_socle),
      hauteur_socle: valueToString(e.hauteur_socle),
      type_socle_support_bts: e.type_socle_support_bts ?? "",
      disponibilite_extension_bts: boolToString(e.disponibilite_extension_bts),
      dimensions_espace_extension: e.dimensions_espace_extension ?? "",
      existence_abri_bts: boolToString(e.existence_abri_bts),
      emplacement_equipement_existant: e.emplacement_equipement_existant ?? "",
      nombre_equipement_existant: valueToString(e.nombre_equipement_existant),
      type_support_bts_operateur: e.type_support_bts_operateur ?? "",
      dimensions_support_operateur: e.dimensions_support_operateur ?? "",
    });
    setPhotoFile(null);
    setFormError("");
    setOpenModal(true);
  };

  const handleDelete = async (id: number) => {
    const ok = window.confirm("Supprimer cet équipement ?");
    if (!ok) return;
    try {
      await deleteEquipement(id);
      if (selected?.id === id) setSelected(null);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Erreur lors de la suppression.");
    }
  };

  // ── Validation ─────────────────────────────────────────────────────────────

  const validateForm = (): string => {
    if (!form.site) return "Le site est obligatoire.";
    if (!form.type_equipement) return "Le type d'équipement est obligatoire.";
    if (!form.etat) return "L'état est obligatoire.";
    if (!form.indoor_outdoor) return "L'emplacement (indoor/outdoor) est obligatoire.";
    if (isRRU && !form.bande_rru) return "La bande RRU est obligatoire pour un RRU.";
    if (isRRU && !form.emplacement_rru) return "L'emplacement RRU est obligatoire.";
    if (isCombiner && !form.emplacement_combiner) return "L'emplacement combiner est obligatoire.";
    if (showTGBTFields && !form.nombre_disjoncteur) return "Le nombre de disjoncteurs TGBT est obligatoire.";
    return "";
  };

  // ── Submit ─────────────────────────────────────────────────────────────────

  const submitForm = async () => {
    const err = validateForm();
    if (err) { setFormError(err); return; }

    setSaving(true);
    setFormError("");

    try {
      const fd = new FormData();

      // Required fields
      fd.append("site", form.site);
      fd.append("type_equipement", form.type_equipement);
      fd.append("etat", form.etat);
      fd.append("indoor_outdoor", form.indoor_outdoor);

      // Common optional
      const commonFields: (keyof EquipementForm)[] = [
        "numero_serie", "marque", "modele", "nombre",
      ];
      commonFields.forEach((k) => { if (form[k]) fd.append(k, form[k]); });

      if (form.date_installation) fd.append("date_installation", form.date_installation);

      // RRU specific
      if (isRRU) {
        if (form.bande_rru) fd.append("bande_rru", form.bande_rru);
        if (form.emplacement_rru) fd.append("emplacement_rru", form.emplacement_rru);
      }

      // Combiner specific
      if (isCombiner) {
        if (form.emplacement_combiner) fd.append("emplacement_combiner", form.emplacement_combiner);
        if (form.bande_combiner) fd.append("bande_combiner", form.bande_combiner);
      }

      // TMA specific
      if (isTMA && form.bande_tma) fd.append("bande_tma", form.bande_tma);

      // Batterie specific
      if (isBatterie) {
        if (form.nombre_batteries) fd.append("nombre_batteries", form.nombre_batteries);
        if (form.part_number) fd.append("part_number", form.part_number);
        if (form.date_fabrication) fd.append("date_fabrication", form.date_fabrication);
      }

      // BTS specific
      if (isBTS) {
        if (form.nombre_bts) fd.append("nombre_bts", form.nombre_bts);
        if (form.type_cabinet_radio) fd.append("type_cabinet_radio", form.type_cabinet_radio);
        if (form.largeur_socle) fd.append("largeur_socle", form.largeur_socle);
        if (form.longueur_socle) fd.append("longueur_socle", form.longueur_socle);
        if (form.hauteur_socle) fd.append("hauteur_socle", form.hauteur_socle);
        if (form.type_socle_support_bts) fd.append("type_socle_support_bts", form.type_socle_support_bts);
        const extValue = toBoolOrNull(form.disponibilite_extension_bts);
        if (extValue !== null) fd.append("disponibilite_extension_bts", String(extValue));
        if (extValue === true && form.dimensions_espace_extension)
          fd.append("dimensions_espace_extension", form.dimensions_espace_extension);
        const abriValue = toBoolOrNull(form.existence_abri_bts);
        if (abriValue !== null) fd.append("existence_abri_bts", String(abriValue));
      }

      // Cabinet radio
      if (isCabinetRadio && form.type_cabinet_radio)
        fd.append("type_cabinet_radio", form.type_cabinet_radio);

      // Énergie / source
      if (isEnergie || isBTS) {
        if (form.source_energie) fd.append("source_energie", form.source_energie);
        if (showSourceAutre && form.source_autre) fd.append("source_autre", form.source_autre);
        if (form.type_disjoncteur_source) fd.append("type_disjoncteur_source", form.type_disjoncteur_source);
        if (form.calibre_disjoncteur_source) fd.append("calibre_disjoncteur_source", form.calibre_disjoncteur_source);
        if (form.section_bornier_source) fd.append("section_bornier_source", form.section_bornier_source);

        const tgbtValue = toBoolOrNull(form.existence_tgbt);
        if (tgbtValue !== null) fd.append("existence_tgbt", String(tgbtValue));
        if (tgbtValue === true) {
          if (form.nombre_disjoncteur) fd.append("nombre_disjoncteur", form.nombre_disjoncteur);
          if (form.type_disjoncteur_principal) fd.append("type_disjoncteur_principal", form.type_disjoncteur_principal);
          if (form.calibre_disjoncteur_principal) fd.append("calibre_disjoncteur_principal", form.calibre_disjoncteur_principal);
          if (form.section_bornier_principal) fd.append("section_bornier_principal", form.section_bornier_principal);
        }
      }

      // Opérateur tiers
      if (isOperateurTiers) {
        if (form.emplacement_equipement_existant)
          fd.append("emplacement_equipement_existant", form.emplacement_equipement_existant);
        if (form.nombre_equipement_existant)
          fd.append("nombre_equipement_existant", form.nombre_equipement_existant);
        if (form.type_support_bts_operateur)
          fd.append("type_support_bts_operateur", form.type_support_bts_operateur);
        if (form.dimensions_support_operateur)
          fd.append("dimensions_support_operateur", form.dimensions_support_operateur);
      }

      if (photoFile) fd.append("photo", photoFile);

      if (mode === "create") {
        await createEquipement(fd);
      } else {
        if (!editingId) throw new Error("ID manquant pour update");
        await updateEquipement(editingId, fd);
      }

      setOpenModal(false);
      resetForm();
      await refresh();
    } catch (e) {
      console.error(e);
      setFormError("Erreur backend lors de l'enregistrement. Vérifie les données et réessaie.");
    } finally {
      setSaving(false);
    }
  };

  // ── Field helpers ──────────────────────────────────────────────────────────

  const selectField = (
    field: keyof EquipementForm,
    label: string,
    options: ChoiceItem[],
    required = false
  ) => (
    <div>
      <label style={labelStyle}>{label}{required ? " *" : ""}</label>
      <select
        value={form[field]}
        onChange={(e) => handleFieldChange(field, e.target.value)}
        style={selectStyle}
      >
        <option value="">Sélectionner</option>
        {options.map((item) => (
          <option key={String(item.value)} value={String(item.value)}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );

  const inputField = (
    field: keyof EquipementForm,
    label: string,
    type = "text",
    required = false
  ) => (
    <div>
      <label style={labelStyle}>{label}{required ? " *" : ""}</label>
      <input
        type={type}
        value={form[field]}
        onChange={(e) => handleFieldChange(field, e.target.value)}
        style={inputStyle}
      />
    </div>
  );

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        minHeight: "100vh",
        color: "#e5e7eb",
        background:
          "radial-gradient(1200px 600px at 20% 0%, rgba(59,130,246,0.18), transparent 60%), #0b1220",
      }}
    >
      {/* Header */}
      <div
        style={{
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(10,16,28,0.9)",
          backdropFilter: "blur(10px)",
          position: "sticky",
          top: 0,
          zIndex: 5,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <div style={{ fontSize: 18, fontWeight: 900 }}>GeoCloud360</div>
          <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)" }}>
            Gestion — Équipements
          </div>
        </div>
        <div
  style={{
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: isMobile ? "center" : "flex-end",
    width: isMobile ? "100%" : "auto",
  }}
>
          <button
            onClick={openCreate}
            style={{
              cursor: "pointer",
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(59,130,246,0.25)",
              color: "#e5e7eb",
              borderRadius: 12,
              padding: "9px 13px",
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            + Ajouter
          </button>
          <button
            onClick={() => navigate(-1)}
            style={{
              cursor: "pointer",
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              borderRadius: 999,
              padding: isMobile ? "8px 10px" : "9px 13px",
  fontSize: isMobile ? 11 : 12,
  fontWeight: 900,
  minWidth: isMobile ? 88 : "auto",
            }}
          >
            ← Retour
          </button>
          <button
            onClick={refresh}
            style={{
  cursor: "pointer",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 999,
  padding: isMobile ? "8px 10px" : "9px 13px",
  fontSize: isMobile ? 11 : 12,
  fontWeight: 900,
  minWidth: isMobile ? 88 : "auto",
}}
          >
            Actualiser
          </button>
        </div>
      </div>

      <div style={{
  cursor: "pointer",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 999,
  padding: isMobile ? "8px 10px" : "9px 13px",
  fontSize: isMobile ? 11 : 12,
  fontWeight: 900,
  minWidth: isMobile ? 88 : "auto",
}}>
        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, 1fr)",
            gap: 12,
            marginBottom: 16,
          }}
        >
          {[
            { label: "Total équipements", value: stats.total, color: "#e5e7eb" },
            { label: "Équipements OK", value: stats.ok, color: "#22c55e" },
            { label: "En maintenance", value: stats.maintenance, color: "#f59e0b" },
            { label: "Défectueux", value: stats.defectueux, color: "#ef4444" },
            { label: "Health score", value: `${stats.healthScore}%`, color: getHealthColor(stats.healthScore) },
          ].map(({ label, value, color }) => (
            <div key={label} style={cardStyle}>
              <div style={{ fontSize: 12, color: "rgba(229,231,235,0.70)" }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 900, marginTop: 8, color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ ...cardStyle, marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>Supervision des équipements</div>
              <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)", marginTop: 4 }}>
                {filtered.length}/{items.length} affichés
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "220px 160px 160px 180px 160px 160px auto",
                gap: 10,
                width: isMobile ? "100%" : "auto",
              }}
            >
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                style={{ ...selectStyle, marginTop: 0 }}
              />
              <select value={etatFilter} onChange={(e) => setEtatFilter(e.target.value)} style={{ ...selectStyle, marginTop: 0 }}>
                <option value="">Tous états</option>
                {choiceOptions("etat", ETAT_OPTIONS).map((item) => (
                  <option key={String(item.value)} value={String(item.value)}>{item.label}</option>
                ))}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ ...selectStyle, marginTop: 0 }}>
                <option value="">Tous types</option>
                {equipTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)} style={{ ...selectStyle, marginTop: 0 }}>
                <option value="">Tous sites</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.nom_site} ({s.code})</option>
                ))}
              </select>
              <select value={ioFilter} onChange={(e) => setIoFilter(e.target.value)} style={{ ...selectStyle, marginTop: 0 }}>
                <option value="">Indoor / Outdoor</option>
                {choiceOptions("indoor_outdoor", EMPLACEMENT_OPTIONS).map((item) => (
                  <option key={String(item.value)} value={String(item.value)}>{item.label}</option>
                ))}
              </select>
              <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} style={{ ...selectStyle, marginTop: 0 }}>
                <option value="">Toutes marques</option>
                {brands.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <button
                onClick={() => { setSearch(""); setEtatFilter(""); setTypeFilter(""); setSiteFilter(""); setIoFilter(""); setBrandFilter(""); }}
                style={{
                  cursor: "pointer",
                  border: "1px solid rgba(255,255,255,0.10)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#e5e7eb",
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        {/* Table / Cards */}
        {loading ? (
          <div style={{ padding: 14, color: "rgba(229,231,235,0.75)" }}>Chargement...</div>
        ) : filtered.length === 0 ? (
          <div style={cardStyle}>
            <div style={{ color: "rgba(229,231,235,0.75)" }}>Aucun équipement trouvé.</div>
          </div>
        ) : isMobile ? (
          <div style={{ display: "grid", gap: 12 }}>
            {filtered.map((e) => {
              const site = siteMap.get(e.site);
              return (
                <div
                  key={e.id}
                  style={{
                    ...cardStyle,
                    cursor: "pointer",
                    border: selected?.id === e.id
                      ? "1px solid rgba(59,130,246,0.50)"
                      : "1px solid rgba(255,255,255,0.08)",
                  }}
                  onClick={() => setSelected(e)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 15 }}>{e.type_equipement}</div>
                    <span style={getEtatStyle(e.etat)}>{e.etat || "—"}</span>
                  </div>
                  <div style={{ marginTop: 10, fontSize: 12, color: "rgba(229,231,235,0.75)", display: "grid", gap: 4 }}>
                    <div><b>Site:</b> {site ? `${site.nom_site} (${site.code})` : "—"}</div>
                    <div><b>Marque:</b> {e.marque || "—"} · <b>Modèle:</b> {e.modele || "—"}</div>
                    <div><b>N° série:</b> {e.numero_serie || "—"}</div>
                    {e.bande_rru && <div><b>Bande RRU:</b> {e.bande_rru}</div>}
                  </div>
                  {e.photo && (
                    <img
                      src={getPhotoUrl(e.photo)}
                      alt={e.type_equipement}
                      style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 12, marginTop: 10, border: "1px solid rgba(255,255,255,0.10)" }}
                    />
                  )}
                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    <button onClick={(ev) => { ev.stopPropagation(); openEdit(e); }}
                      style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.22)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
                      Modifier
                    </button>
                    <button onClick={(ev) => { ev.stopPropagation(); handleDelete(e.id); }}
                      style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(239,68,68,0.18)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 0.8fr", gap: 16 }}>
            {/* Table */}
            <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "rgba(255,255,255,0.04)" }}>
                      {["Photo", "Type", "État", "Emplacement", "Marque", "Modèle", "N° série", "Bande", "Site", "Actions"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "12px 14px", fontSize: 11, color: "rgba(229,231,235,0.75)", borderBottom: "1px solid rgba(255,255,255,0.06)", whiteSpace: "nowrap" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((e) => {
                      const site = siteMap.get(e.site);
                      return (
                        <tr
                          key={e.id}
                          onClick={() => setSelected(e)}
                          style={{
                            borderBottom: "1px solid rgba(255,255,255,0.06)",
                            background: selected?.id === e.id ? "rgba(59,130,246,0.10)" : "transparent",
                            cursor: "pointer",
                          }}
                        >
                          <td style={{ padding: 12 }}>
                            {e.photo ? (
                              <img src={getPhotoUrl(e.photo)} alt={e.type_equipement} style={{ width: 52, height: 40, objectFit: "cover", borderRadius: 10, border: "1px solid rgba(255,255,255,0.10)", display: "block" }} />
                            ) : (
                              <div style={{ width: 52, height: 40, borderRadius: 10, border: "1px dashed rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(229,231,235,0.40)", fontSize: 10 }}>—</div>
                            )}
                          </td>
                          <td style={{ padding: "12px 14px", fontWeight: 900, fontSize: 12 }}>{e.type_equipement}</td>
                          <td style={{ padding: "12px 14px" }}><span style={getEtatStyle(e.etat)}>{e.etat || "—"}</span></td>
                          <td style={{ padding: "12px 14px", fontSize: 12 }}>{e.indoor_outdoor || "—"}</td>
                          <td style={{ padding: "12px 14px", fontSize: 12 }}>{e.marque || "—"}</td>
                          <td style={{ padding: "12px 14px", fontSize: 12 }}>{e.modele || "—"}</td>
                          <td style={{ padding: "12px 14px", fontSize: 12 }}>{e.numero_serie || "—"}</td>
                          <td style={{ padding: "12px 14px", fontSize: 12 }}>{e.bande_rru || e.bande_combiner || e.bande_tma || "—"}</td>
                          <td style={{ padding: "12px 14px" }}>
                            {site ? (
                              <>
                                <div style={{ fontWeight: 900, fontSize: 12 }}>{site.nom_site}</div>
                                <div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>{site.code}</div>
                              </>
                            ) : "—"}
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <button onClick={(ev) => { ev.stopPropagation(); openEdit(e); }}
                              style={{ cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.22)", color: "#e5e7eb", borderRadius: 10, padding: "7px 10px", fontSize: 11, fontWeight: 900, marginRight: 8 }}>
                              Modifier
                            </button>
                            <button onClick={(ev) => { ev.stopPropagation(); handleDelete(e.id); }}
                              style={{ cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(239,68,68,0.18)", color: "#e5e7eb", borderRadius: 10, padding: "7px 10px", fontSize: 11, fontWeight: 900 }}>
                              Supprimer
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detail panel */}
            <div style={cardStyle}>
              <div style={{ fontSize: 16, fontWeight: 900 }}>
                {selected ? "Analyse équipement" : "Détail équipement"}
              </div>
              {!selected ? (
                <div style={{ marginTop: 14, color: "rgba(229,231,235,0.70)", fontSize: 13 }}>
                  Sélectionne un équipement pour afficher son analyse.
                </div>
              ) : (() => {
                const site = siteMap.get(selected.site);
                const riskLevel = selected.etat === "DEFECTUEUX" || selected.etat === "Défectueux"
                  ? "Élevé" : selected.etat === "MAINTENANCE" || selected.etat === "En maintenance"
                  ? "Moyen" : "Faible";
                return (
                  <>
                    <div style={{ marginTop: 14, fontSize: 20, fontWeight: 900 }}>{selected.type_equipement}</div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <span style={getEtatStyle(selected.etat)}>{selected.etat || "—"}</span>
                      <span style={pill("rgba(168,85,247,0.18)")}>{selected.indoor_outdoor || "—"}</span>
                    </div>
                    <div style={{ marginTop: 16, display: "grid", gap: 8, fontSize: 13, color: "rgba(229,231,235,0.78)" }}>
                      <div><b>Site:</b> {site ? `${site.nom_site} (${site.code})` : "—"}</div>
                      <div><b>Marque:</b> {selected.marque || "—"}</div>
                      <div><b>Modèle:</b> {selected.modele || "—"}</div>
                      <div><b>N° série:</b> {selected.numero_serie || "—"}</div>
                      {selected.bande_rru && <div><b>Bande RRU:</b> {selected.bande_rru}</div>}
                      {selected.bande_combiner && <div><b>Bande Combiner:</b> {selected.bande_combiner}</div>}
                      {selected.bande_tma && <div><b>Bande TMA:</b> {selected.bande_tma}</div>}
                      <div><b>Date installation:</b> {selected.date_installation || "—"}</div>
                      <div>
                        <b>Criticité:</b>{" "}
                        <span style={{ fontWeight: 900, color: riskLevel === "Élevé" ? "#ef4444" : riskLevel === "Moyen" ? "#f59e0b" : "#22c55e" }}>
                          {riskLevel}
                        </span>
                      </div>
                    </div>
                    {selected.photo && (
                      <img src={getPhotoUrl(selected.photo)} alt={selected.type_equipement} style={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 14, border: "1px solid rgba(255,255,255,0.10)", marginTop: 14 }} />
                    )}
                    <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div style={{ fontSize: 11, color: "rgba(229,231,235,0.65)" }}>Recommandation</div>
                      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700 }}>
                        {riskLevel === "Élevé"
                          ? "Déclencher une intervention rapide et vérifier la disponibilité d'un équipement de remplacement."
                          : riskLevel === "Moyen"
                          ? "Programmer une maintenance préventive et surveiller l'évolution de l'état."
                          : "Équipement stable, maintenir en surveillance normale avec contrôle périodique."}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button onClick={() => openEdit(selected)} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.22)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>Modifier</button>
                      <button onClick={() => handleDelete(selected.id)} style={{ flex: 1, cursor: "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(239,68,68,0.18)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>Supprimer</button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      {openModal && (
        <ModalPortal>
          <div
            onClick={() => !saving && setOpenModal(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 999999 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ width: 980, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto", borderRadius: 18, border: "1px solid rgba(255,255,255,0.10)", background: "rgba(17,24,39,0.94)", backdropFilter: "blur(10px)", padding: 18, boxShadow: "0 30px 80px rgba(0,0,0,0.45)" }}
            >
              {/* Modal header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#ffffff" }}>
                    {mode === "create" ? "Ajouter un équipement" : "Modifier l'équipement"}
                  </div>
                  <div style={{ fontSize: 12, color: "rgba(229,231,235,0.65)", marginTop: 4 }}>
                    Formulaire complet basé sur le formulaire d'inventaire terrain.
                  </div>
                </div>
                <button disabled={saving} onClick={() => setOpenModal(false)}
                  style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 10, padding: "8px 10px", fontSize: 12, fontWeight: 900 }}>
                  ✕
                </button>
              </div>

              {formError && (
                <div style={{ marginTop: 12, padding: 12, borderRadius: 14, border: "1px solid rgba(239,68,68,0.30)", background: "rgba(239,68,68,0.10)", color: "rgba(254,226,226,0.95)", fontSize: 12, fontWeight: 800 }}>
                  {formError}
                </div>
              )}

              <div style={{ display: "grid", gap: 14, marginTop: 16 }}>

                {/* ── Section 1 : Informations de base ─────────────────── */}
                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                    Informations de base
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {/* Site */}
                    <div>
                      <label style={labelStyle}>Site *</label>
                      <select value={form.site} onChange={(e) => handleFieldChange("site", e.target.value)} style={selectStyle}>
                        <option value="">Sélectionner</option>
                        {sites.map((s) => (
                          <option key={s.id} value={s.id}>{s.nom_site} ({s.code})</option>
                        ))}
                      </select>
                    </div>
                    {selectField("type_equipement", "Type d'équipement", choiceOptions("type_equipement", TYPE_EQUIPEMENT_OPTIONS), true)}
                    {selectField("etat", "État", choiceOptions("etat", ETAT_OPTIONS), true)}
                    {selectField("indoor_outdoor", "Emplacement", choiceOptions("indoor_outdoor", EMPLACEMENT_OPTIONS), true)}
                    {selectField("marque", "Marque", choiceOptions("marque", MARQUE_OPTIONS))}
                    {inputField("modele", "Modèle")}
                    {inputField("numero_serie", "N° de série / chassis")}
                    {inputField("nombre", "Nombre", "number")}
                    {inputField("date_installation", "Date d'installation", "date")}
                  </div>
                </div>

                {/* ── Section 2 : RRU ──────────────────────────────────── */}
                {isRRU && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Équipement RRU
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {selectField("bande_rru", "Bande RRU", choiceOptions("bande_rru", BANDE_RRU_OPTIONS), true)}
                      {selectField("emplacement_rru", "Emplacement RRU", EMPLACEMENT_RRU_OPTIONS, true)}
                    </div>
                  </div>
                )}

                {/* ── Section 3 : BTS / Node B ─────────────────────────── */}
                {isBTS && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Équipement BTS / Node B
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {inputField("nombre_bts", "Nombre de BTS", "number")}
                      {selectField("type_cabinet_radio", "Type cabinet radio", TYPE_CABINET_RADIO_OPTIONS)}
                      <div style={{ gridColumn: "1 / -1" }}>
                        <div style={{ fontWeight: 800, fontSize: 12, color: "rgba(229,231,235,0.75)", marginBottom: 8 }}>
                          Dimensions socle / support BTS
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                          {inputField("largeur_socle", "Largeur (cm)", "number")}
                          {inputField("longueur_socle", "Longueur (cm)", "number")}
                          {inputField("hauteur_socle", "Hauteur (cm)", "number")}
                        </div>
                      </div>
                      {selectField("type_socle_support_bts", "Type socle / support BTS", TYPE_SOCLE_OPTIONS)}
                      {selectField("disponibilite_extension_bts", "Disponibilité espace extension BTS", BOOL_OPTIONS)}
                      {showExtensionDimensions && inputField("dimensions_espace_extension", "Dimensions espace disponible")}
                      {selectField("existence_abri_bts", "Existence abri BTS", BOOL_OPTIONS)}
                    </div>
                  </div>
                )}

                {/* ── Section 4 : Batterie ─────────────────────────────── */}
                {isBatterie && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Batterie
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {inputField("nombre_batteries", "Nombre de batteries", "number")}
                      {inputField("part_number", "Part Number")}
                      {inputField("date_fabrication", "Date de fabrication", "date")}
                    </div>
                  </div>
                )}

                {/* ── Section 5 : Combiner ─────────────────────────────── */}
                {isCombiner && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Équipement Combiner
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {selectField("emplacement_combiner", "Emplacement Combiner", EMPLACEMENT_COMBINER_OPTIONS, true)}
                      {inputField("bande_combiner", "Bande Combiner (ex: 800, 900, 1800, 2100, 800/900, 1800/2100)")}
                    </div>
                  </div>
                )}

                {/* ── Section 6 : TMA ──────────────────────────────────── */}
                {isTMA && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      TMA
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {inputField("bande_tma", "Bande TMA (ex: 800/900)")}
                    </div>
                  </div>
                )}

                {/* ── Section 7 : Cabinet Radio ────────────────────────── */}
                {isCabinetRadio && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Cabinet Radio
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {selectField("type_cabinet_radio", "Type de cabinet radio", TYPE_CABINET_RADIO_OPTIONS)}
                    </div>
                  </div>
                )}

                {/* ── Section 8 : Alimentation & Énergie ──────────────── */}
                {(isEnergie || isBTS) && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Alimentation & Énergie
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      {selectField("source_energie", "Source énergie", choiceOptions("source_energie", SOURCE_ENERGIE_OPTIONS))}
                      {showSourceAutre && inputField("source_autre", "Source autre (préciser)")}

                      <div style={{ gridColumn: "1 / -1" }}>
                        <div style={{ fontWeight: 800, fontSize: 12, color: "rgba(229,231,235,0.75)", marginBottom: 8 }}>
                          Disjoncteur source
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                          {selectField("type_disjoncteur_source", "Type disjoncteur", TYPE_DISJ_OPTIONS)}
                          {selectField("calibre_disjoncteur_source", "Calibre (A)", CALIBRE_OPTIONS)}
                          {inputField("section_bornier_source", "Section bornier (mm²)")}
                        </div>
                      </div>

                      {selectField("existence_tgbt", "Existence TGBT", BOOL_OPTIONS)}
                      {showTGBTFields && (
                        <>
                          {inputField("nombre_disjoncteur", "Nombre de disjoncteurs TGBT", "number", true)}
                          {selectField("type_disjoncteur_principal", "Type disjoncteur principal", TYPE_DISJ_OPTIONS)}
                          {selectField("calibre_disjoncteur_principal", "Calibre disjoncteur principal (A)", CALIBRE_OPTIONS)}
                          {inputField("section_bornier_principal", "Section bornier principal (mm²)")}
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* ── Section 9 : Équipement opérateur tiers ───────────── */}
                {isOperateurTiers && (
                  <div style={sectionStyle}>
                    <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                      Équipement opérateur {isOoredoo ? "Ooredoo" : "Orange"} (partage)
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={labelStyle}>Emplacement équipement existant</label>
                        <select
                          value={form.emplacement_equipement_existant}
                          onChange={(e) => handleFieldChange("emplacement_equipement_existant", e.target.value)}
                          style={selectStyle}
                        >
                          <option value="">Sélectionner</option>
                          <option value="MEME_SUPPORT">Même support équipement BTS TT</option>
                          <option value="SUPPORT_SEPARE">Support BTS séparé</option>
                        </select>
                      </div>
                      {inputField("nombre_equipement_existant", "Nombre d'équipements existants 2ème opérateur", "number")}
                      {selectField("type_support_bts_operateur", "Type support BTS opérateur", TYPE_SOCLE_OPTIONS)}
                      {inputField("dimensions_support_operateur", "Dimensions support opérateur")}
                    </div>
                  </div>
                )}

                {/* ── Section 10 : Photo ───────────────────────────────── */}
                <div style={sectionStyle}>
                  <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 12, color: "#ffffff" }}>
                    Photo
                  </div>
                  <div>
                    <label style={labelStyle}>Photo équipement</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                      style={{ width: "100%", marginTop: 6 }}
                    />
                    {photoFile && (
                      <div style={{ marginTop: 6, fontSize: 12, color: "rgba(229,231,235,0.70)" }}>
                        Fichier sélectionné : <b>{photoFile.name}</b>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ height: 16 }} />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button disabled={saving} onClick={() => setOpenModal(false)}
                  style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
                  Annuler
                </button>
                <button disabled={saving} onClick={submitForm}
                  style={{ cursor: saving ? "not-allowed" : "pointer", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(59,130,246,0.25)", color: "#e5e7eb", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 900 }}>
                  {saving ? "Enregistrement..." : mode === "create" ? "Ajouter" : "Enregistrer"}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}