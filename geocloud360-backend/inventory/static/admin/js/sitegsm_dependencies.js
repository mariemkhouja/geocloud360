document.addEventListener("DOMContentLoaded", function () {
    const mapping = {
        zone_gouvernementale: {
            type: "options",
            target: "gouvernorat",
            values: {
                ARR1: ["Bizerte", "Béja", "Jendouba", "Le Kef"],
                ARR2: ["Tunis", "Ariana", "Ben Arous", "Zaghouan", "La Manouba", "Nabeul"],
                ARR3: ["Siliana", "Sousse", "Kasserine", "Kairouan", "Monastir", "Mahdia"],
                ARR4: ["Sidi Bouzid", "Sfax", "Tozeur", "Gafsa"],
                ARR5: ["Tataouine", "Gabès", "Kébili", "Médenine"]
            }
        },

        cloture: {
            type: "visibility",
            rules: {
                true: {
                    show: ["type_cloture"],
                    hide: ["type_zone"]
                },
                false: {
                    show: ["type_zone"],
                    hide: ["type_cloture"]
                }
            }
        },

        type_installation: {
            type: "visibility",
            rules: {
                GREENFIELD: {
                    show: [],
                    hide: [
                        "nature_installation",
                        "existence_echelle",
                        "type_echelle",
                        "hauteur_immeuble",
                        "nombre_etage",
                        "largeur_escalier",
                        "hauteur_rampe",
                        "largeur_porte_principale",
                        "largeur_porte_toit"
                    ]
                },
                ROOFTOP: {
                    show: [
                        "nature_installation",
                        "existence_echelle",
                        "hauteur_immeuble",
                        "nombre_etage",
                        "largeur_escalier",
                        "hauteur_rampe",
                        "largeur_porte_principale",
                        "largeur_porte_toit"
                    ],
                    hide: []
                }
            }
        },

        existence_echelle: {
            type: "visibility",
            rules: {
                true: {
                    show: ["type_echelle"],
                    hide: []
                },
                false: {
                    show: [],
                    hide: ["type_echelle"]
                }
            }
        },

        site_partage: {
            type: "visibility",
            rules: {
                true: {
                    show: [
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
                        "invite_03_nom_site"
                    ],
                    hide: []
                },
                false: {
                    show: [],
                    hide: [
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
                        "invite_03_nom_site"
                    ]
                }
            }
        },

        backhauling: {
            type: "visibility",
            rules: {
                FIBRE_OPTIQUE: {
                    show: [
                        "type_fibre",
                        "nombre_fo",
                        "nombre_ports_tiroir",
                        "nombre_ports_occupe",
                        "site_rattachement"
                    ],
                    hide: []
                },
                FAISCEAU_HERTZIEN: {
                    show: [],
                    hide: [
                        "type_fibre",
                        "nombre_fo",
                        "nombre_ports_tiroir",
                        "nombre_ports_occupe",
                        "site_rattachement"
                    ]
                }
            }
        },

        type_source_alimentation: {
            type: "complex_visibility",
            apply: function(value) {
                const groupFields = [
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
                    "hauteur_groupe"
                ];

                const pvFields = [
                    "nombre_panneaux_pv",
                    "surface_occupee_pv",
                    "nombre_batteries_pv",
                    "nombre_elements_par_batterie",
                    "boite_jonction",
                    "batfuse",
                    "onduleur",
                    "coffret_dc_48v"
                ];

                const groupValues = ["GROUPE_ELECTROGENE", "HYBRIDE_STEG_GROUPE", "HYBRIDE_PV_GROUPE"];
                const pvValues = ["PHOTOVOLTAIQUE", "HYBRIDE_STEG_PV", "HYBRIDE_PV_GROUPE"];

                toggleFields(groupFields, groupValues.includes(value));
                toggleFields(pvFields, pvValues.includes(value));
            }
        },

        existence_tgbt: {
            type: "visibility",
            rules: {
                true: {
                    show: [
                        "support_tgbt",
                        "nombre_disjoncteur",
                        "type_disjoncteur_principal",
                        "calibre_disjoncteur_principal",
                        "etat_coffret_tgbt"
                    ],
                    hide: []
                },
                false: {
                    show: [],
                    hide: [
                        "support_tgbt",
                        "nombre_disjoncteur",
                        "type_disjoncteur_principal",
                        "calibre_disjoncteur_principal",
                        "etat_coffret_tgbt"
                    ]
                }
            }
        },

        existence_coffret_derivation: {
            type: "visibility",
            rules: {
                true: {
                    show: [
                        "nombre_disjoncteur_derivation",
                        "type_disjoncteur_derivation",
                        "calibre_disjoncteur_derivation",
                        "destination_disjoncteur_derivation",
                        "ajout_nouveau_coffret"
                    ],
                    hide: []
                },
                false: {
                    show: [],
                    hide: [
                        "nombre_disjoncteur_derivation",
                        "type_disjoncteur_derivation",
                        "calibre_disjoncteur_derivation",
                        "destination_disjoncteur_derivation",
                        "ajout_nouveau_coffret"
                    ]
                }
            }
        }
    };

    function getField(fieldName) {
        return document.getElementById(`id_${fieldName}`);
    }

    function getFieldRow(fieldName) {
        const el = getField(fieldName);
        if (!el) return null;
        return el.closest(".form-row") || el.closest(".fieldBox") || el.closest(".form-group") || el.parentElement;
    }

    function toggleFields(fieldNames, show) {
        fieldNames.forEach(name => {
            const row = getFieldRow(name);
            if (row) {
                row.style.display = show ? "" : "none";
            }
        });
    }

    function updateOptions(sourceField, config) {
        const sourceEl = getField(sourceField);
        const targetEl = getField(config.target);
        if (!sourceEl || !targetEl) return;

        const selectedValue = sourceEl.value;
        const options = config.values[selectedValue] || [];
        const currentValue = targetEl.value;

        targetEl.innerHTML = "";
        const emptyOption = document.createElement("option");
        emptyOption.value = "";
        emptyOption.textContent = "---------";
        targetEl.appendChild(emptyOption);

        options.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt;
            option.textContent = opt;
            if (opt === currentValue) option.selected = true;
            targetEl.appendChild(option);
        });
    }

    function updateVisibility(sourceField, config) {
        const sourceEl = getField(sourceField);
        if (!sourceEl) return;

        let value;
        if (sourceEl.type === "checkbox") {
            value = String(sourceEl.checked);
        } else {
            value = sourceEl.value;
        }

        const rule = config.rules[value];
        if (!rule) return;

        toggleFields(rule.show || [], true);
        toggleFields(rule.hide || [], false);
    }

    function bindDependency(sourceField, config) {
        const sourceEl = getField(sourceField);
        if (!sourceEl) return;

        const handler = () => {
            if (config.type === "options") {
                updateOptions(sourceField, config);
            } else if (config.type === "visibility") {
                updateVisibility(sourceField, config);
            } else if (config.type === "complex_visibility") {
                config.apply(sourceEl.value);
            }
        };

        sourceEl.addEventListener("change", handler);
        handler();
    }

    Object.entries(mapping).forEach(([sourceField, config]) => {
        bindDependency(sourceField, config);
    });
});