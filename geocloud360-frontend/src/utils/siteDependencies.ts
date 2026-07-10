export const arrondissementToGouvernorats: Record<string, string[]> = {
  ARR1: ["Bizerte", "Béja", "Jendouba", "Le Kef"],
  ARR2: ["Tunis", "Ariana", "Ben Arous", "Zaghouan", "La Manouba", "Nabeul"],
  ARR3: ["Siliana", "Sousse", "Kasserine", "Kairouan", "Monastir", "Mahdia"],
  ARR4: ["Sidi Bouzid", "Sfax", "Tozeur", "Gafsa"],
  ARR5: ["Tataouine", "Gabès", "Kébili", "Médenine"],
};

export function getVisibleFields(values: any) {
  const visible = new Set<string>();

  // champs toujours visibles
  [
    "nom_site",
    "code",
    "adresse",
    "zone_gouvernementale",
    "gouvernorat",
    "location",
    "date_survey",
    "technologie",
    "type_installation",
    "cloture",
    "site_partage",
    "backhauling",
    "type_source_alimentation",
    "existence_tgbt",
    "existence_coffret_derivation",
  ].forEach((f) => visible.add(f));

  if (values.cloture === true) {
    visible.add("type_cloture");
  } else if (values.cloture === false) {
    visible.add("type_zone");
  }

  if (values.type_installation === "ROOFTOP") {
    [
      "nature_installation",
      "existence_echelle",
      "hauteur_immeuble",
      "nombre_etage",
      "largeur_escalier",
      "hauteur_rampe",
      "largeur_porte_principale",
      "largeur_porte_toit",
    ].forEach((f) => visible.add(f));
  }

  if (values.existence_echelle === true) {
    visible.add("type_echelle");
  }

  if (values.site_partage === true) {
    [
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
    ].forEach((f) => visible.add(f));
  }

  if (values.backhauling === "FIBRE_OPTIQUE") {
    [
      "type_fibre",
      "nombre_fo",
      "nombre_ports_tiroir",
      "nombre_ports_occupe",
      "site_rattachement",
    ].forEach((f) => visible.add(f));
  }

  const groupSources = [
    "GROUPE_ELECTROGENE",
    "HYBRIDE_STEG_GROUPE",
    "HYBRIDE_PV_GROUPE",
  ];
  const pvSources = [
    "PHOTOVOLTAIQUE",
    "HYBRIDE_STEG_PV",
    "HYBRIDE_PV_GROUPE",
  ];

  if (groupSources.includes(values.type_source_alimentation)) {
    [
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
    ].forEach((f) => visible.add(f));
  }

  if (pvSources.includes(values.type_source_alimentation)) {
    [
      "nombre_panneaux_pv",
      "surface_occupee_pv",
      "nombre_batteries_pv",
      "nombre_elements_par_batterie",
      "boite_jonction",
      "batfuse",
      "onduleur",
      "coffret_dc_48v",
    ].forEach((f) => visible.add(f));
  }

  if (values.existence_tgbt === true) {
    [
      "support_tgbt",
      "nombre_disjoncteur",
      "type_disjoncteur_principal",
      "calibre_disjoncteur_principal",
      "etat_coffret_tgbt",
    ].forEach((f) => visible.add(f));
  }

  if (values.existence_coffret_derivation === true) {
    [
      "nombre_disjoncteur_derivation",
      "type_disjoncteur_derivation",
      "calibre_disjoncteur_derivation",
      "destination_disjoncteur_derivation",
      "ajout_nouveau_coffret",
    ].forEach((f) => visible.add(f));
  }

  return visible;
}