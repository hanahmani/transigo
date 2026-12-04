-- =====================================================================
-- Ouverture à l'international : Tunisie + Europe, français / anglais
-- =====================================================================

-- ---------- 1. Pays ----------

CREATE TABLE pays (
    code      CHAR(2)     PRIMARY KEY,           -- ISO 3166-1 alpha-2
    nom_fr    VARCHAR(60) NOT NULL,
    nom_en    VARCHAR(60) NOT NULL,
    indicatif VARCHAR(6)  NOT NULL,              -- indicatif téléphonique, ex. +216
    devise    CHAR(3)     NOT NULL,              -- ISO 4217, pour les prix des prochaines étapes
    ue        BOOLEAN     NOT NULL DEFAULT FALSE,
    ordre     INT         NOT NULL,
    actif     BOOLEAN     NOT NULL DEFAULT TRUE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO pays (code, nom_fr, nom_en, indicatif, devise, ue, ordre) VALUES
    ('TN', 'Tunisie',          'Tunisia',         '+216', 'TND', FALSE, 1),
    ('FR', 'France',           'France',          '+33',  'EUR', TRUE,  2),
    ('IT', 'Italie',           'Italy',           '+39',  'EUR', TRUE,  3),
    ('DE', 'Allemagne',        'Germany',         '+49',  'EUR', TRUE,  4),
    ('ES', 'Espagne',          'Spain',           '+34',  'EUR', TRUE,  5),
    ('BE', 'Belgique',         'Belgium',         '+32',  'EUR', TRUE,  6),
    ('NL', 'Pays-Bas',         'Netherlands',     '+31',  'EUR', TRUE,  7),
    ('CH', 'Suisse',           'Switzerland',     '+41',  'CHF', FALSE, 8),
    ('GB', 'Royaume-Uni',      'United Kingdom',  '+44',  'GBP', FALSE, 9),
    ('PT', 'Portugal',         'Portugal',        '+351', 'EUR', TRUE,  10),
    ('LU', 'Luxembourg',       'Luxembourg',      '+352', 'EUR', TRUE,  11),
    ('AT', 'Autriche',         'Austria',         '+43',  'EUR', TRUE,  12),
    ('IE', 'Irlande',          'Ireland',         '+353', 'EUR', TRUE,  13),
    ('MT', 'Malte',            'Malta',           '+356', 'EUR', TRUE,  14),
    ('GR', 'Grèce',            'Greece',          '+30',  'EUR', TRUE,  15),
    ('PL', 'Pologne',          'Poland',          '+48',  'PLN', TRUE,  16),
    ('CZ', 'Tchéquie',         'Czechia',         '+420', 'CZK', TRUE,  17),
    ('SK', 'Slovaquie',        'Slovakia',        '+421', 'EUR', TRUE,  18),
    ('HU', 'Hongrie',          'Hungary',         '+36',  'HUF', TRUE,  19),
    ('SI', 'Slovénie',         'Slovenia',        '+386', 'EUR', TRUE,  20),
    ('HR', 'Croatie',          'Croatia',         '+385', 'EUR', TRUE,  21),
    ('RO', 'Roumanie',         'Romania',         '+40',  'RON', TRUE,  22),
    ('BG', 'Bulgarie',         'Bulgaria',        '+359', 'BGN', TRUE,  23),
    ('DK', 'Danemark',         'Denmark',         '+45',  'DKK', TRUE,  24),
    ('SE', 'Suède',            'Sweden',          '+46',  'SEK', TRUE,  25),
    ('FI', 'Finlande',         'Finland',         '+358', 'EUR', TRUE,  26),
    ('NO', 'Norvège',          'Norway',          '+47',  'NOK', FALSE, 27),
    ('EE', 'Estonie',          'Estonia',         '+372', 'EUR', TRUE,  28),
    ('LV', 'Lettonie',         'Latvia',          '+371', 'EUR', TRUE,  29),
    ('LT', 'Lituanie',         'Lithuania',       '+370', 'EUR', TRUE,  30),
    ('CY', 'Chypre',           'Cyprus',          '+357', 'EUR', TRUE,  31);

-- ---------- 2. Régions (pour l'instant : les 24 gouvernorats tunisiens) ----------

CREATE TABLE region (
    code      VARCHAR(30) PRIMARY KEY,
    pays_code CHAR(2)     NOT NULL,
    nom_fr    VARCHAR(60) NOT NULL,
    nom_en    VARCHAR(60) NOT NULL,
    ordre     INT         NOT NULL,
    CONSTRAINT fk_region_pays FOREIGN KEY (pays_code) REFERENCES pays (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO region (code, pays_code, nom_fr, nom_en, ordre)
SELECT code, 'TN', nom_fr, nom_fr, ordre FROM gouvernorat;

UPDATE region SET nom_en = 'Beja' WHERE code = 'BEJA';
UPDATE region SET nom_en = 'Kef' WHERE code = 'KEF';
UPDATE region SET nom_en = 'Gabes' WHERE code = 'GABES';
UPDATE region SET nom_en = 'Medenine' WHERE code = 'MEDENINE';
UPDATE region SET nom_en = 'Kebili' WHERE code = 'KEBILI';

-- ---------- 3. Zones desservies : des pays, éventuellement précisés par régions ----------

CREATE TABLE transporteur_pays (
    utilisateur_id BIGINT  NOT NULL,
    pays_code      CHAR(2) NOT NULL,
    PRIMARY KEY (utilisateur_id, pays_code),
    CONSTRAINT fk_transporteur_pays_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT fk_transporteur_pays_pays FOREIGN KEY (pays_code) REFERENCES pays (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE transporteur_region (
    utilisateur_id BIGINT      NOT NULL,
    region_code    VARCHAR(30) NOT NULL,
    PRIMARY KEY (utilisateur_id, region_code),
    CONSTRAINT fk_transporteur_region_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT fk_transporteur_region_region FOREIGN KEY (region_code) REFERENCES region (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Reprise des transporteurs existants : Tunisie, avec leurs gouvernorats
INSERT INTO transporteur_pays (utilisateur_id, pays_code)
SELECT DISTINCT utilisateur_id, 'TN' FROM transporteur_zone;

INSERT INTO transporteur_region (utilisateur_id, region_code)
SELECT utilisateur_id, gouvernorat_code FROM transporteur_zone;

-- Les 24 gouvernorats cochés signifiaient "toute la Tunisie" : aucune région = tout le pays
DELETE tr FROM transporteur_region tr
JOIN (SELECT utilisateur_id FROM transporteur_zone GROUP BY utilisateur_id HAVING COUNT(*) = 24) tous
  ON tous.utilisateur_id = tr.utilisateur_id;

DROP TABLE transporteur_zone;
DROP TABLE gouvernorat;

-- ---------- 4. Pays de l'utilisateur et du transporteur ----------

ALTER TABLE utilisateur
    ADD COLUMN pays_code CHAR(2) NOT NULL DEFAULT 'TN' AFTER telephone,
    ADD CONSTRAINT fk_utilisateur_pays FOREIGN KEY (pays_code) REFERENCES pays (code);

UPDATE utilisateur SET langue = 'fr' WHERE langue NOT IN ('fr', 'en');

ALTER TABLE profil_transporteur
    CHANGE COLUMN matricule_fiscal identifiant_fiscal VARCHAR(30),
    ADD COLUMN pays_code CHAR(2) NOT NULL DEFAULT 'TN' AFTER code_postal,
    ADD CONSTRAINT fk_profil_transporteur_pays FOREIGN KEY (pays_code) REFERENCES pays (code);

-- ---------- 5. Catégories de véhicule en anglais ----------

ALTER TABLE categorie_vehicule
    ADD COLUMN libelle_en  VARCHAR(80) NULL AFTER libelle_ar,
    ADD COLUMN capacite_en VARCHAR(60) NULL AFTER capacite_ar;

UPDATE categorie_vehicule SET libelle_en = 'Small van',               capacite_en = 'Up to 1.5 t'       WHERE code = 'FOURGONNETTE';
UPDATE categorie_vehicule SET libelle_en = 'Pickup truck',            capacite_en = 'Up to 1 t'         WHERE code = 'PICKUP';
UPDATE categorie_vehicule SET libelle_en = 'Medium truck',            capacite_en = '3.5 to 7 t'        WHERE code = 'CAMION_MOYEN';
UPDATE categorie_vehicule SET libelle_en = 'Curtainsider or flatbed', capacite_en = '7 to 19 t'         WHERE code = 'PORTEUR';
UPDATE categorie_vehicule SET libelle_en = 'Semi-trailer',            capacite_en = 'Up to 25 t'        WHERE code = 'SEMI_REMORQUE';
UPDATE categorie_vehicule SET libelle_en = 'Refrigerated truck',      capacite_en = 'Temperature controlled' WHERE code = 'FRIGORIFIQUE';
UPDATE categorie_vehicule SET libelle_en = 'Tanker',                  capacite_en = 'Liquids and bulk'  WHERE code = 'CITERNE';
UPDATE categorie_vehicule SET libelle_en = 'Low loader',              capacite_en = 'Machinery and heavy loads' WHERE code = 'PORTE_ENGINS';
UPDATE categorie_vehicule SET libelle_en = 'Flatbed tow truck',       capacite_en = 'Cars and vans'     WHERE code = 'DEPANNEUSE_PLATEAU';
UPDATE categorie_vehicule SET libelle_en = 'Wheel-lift tow truck',    capacite_en = 'Front towing'      WHERE code = 'DEPANNEUSE_GRUE';
UPDATE categorie_vehicule SET libelle_en = 'Car transporter',         capacite_en = '2 to 8 vehicles'   WHERE code = 'PORTE_VOITURES';
UPDATE categorie_vehicule SET libelle_en = 'Heavy-duty tow truck',    capacite_en = 'Trucks and buses'  WHERE code = 'DEPANNEUSE_POIDS_LOURD';
UPDATE categorie_vehicule SET libelle_en = 'Removal van',             capacite_en = '12 to 20 m³'       WHERE code = 'FOURGON_DEMENAGEMENT';
UPDATE categorie_vehicule SET libelle_en = 'Removal truck',           capacite_en = '20 to 40 m³'       WHERE code = 'CAMION_DEMENAGEMENT';
UPDATE categorie_vehicule SET libelle_en = 'Truck with tail lift',    capacite_en = 'Heavy items'       WHERE code = 'CAMION_HAYON';
UPDATE categorie_vehicule SET libelle_en = 'Furniture lift',          capacite_en = 'Upper floors'      WHERE code = 'MONTE_MEUBLE';
UPDATE categorie_vehicule SET libelle_en = 'Minibus',                 capacite_en = '8 to 19 seats'     WHERE code = 'MINIBUS';
UPDATE categorie_vehicule SET libelle_en = 'Midibus',                 capacite_en = '20 to 35 seats'    WHERE code = 'MIDIBUS';
UPDATE categorie_vehicule SET libelle_en = 'Coach',                   capacite_en = '36 to 60 seats'    WHERE code = 'AUTOCAR';
UPDATE categorie_vehicule SET libelle_en = 'VIP / luxury coach',      capacite_en = 'Premium comfort'   WHERE code = 'BUS_VIP';

UPDATE categorie_vehicule SET libelle_en = libelle_fr WHERE libelle_en IS NULL;
ALTER TABLE categorie_vehicule MODIFY libelle_en VARCHAR(80) NOT NULL;

-- ---------- 6. Documents du transporteur : libellés internationaux ----------

ALTER TABLE document_transporteur DROP CHECK chk_document_transporteur_type;

UPDATE document_transporteur SET type = 'PIECE_IDENTITE' WHERE type = 'CIN';
UPDATE document_transporteur SET type = 'LICENCE_TRANSPORT' WHERE type = 'AUTORISATION_TRANSPORT';

ALTER TABLE document_transporteur
    ADD CONSTRAINT chk_document_transporteur_type
        CHECK (type IN ('PIECE_IDENTITE', 'PERMIS', 'LICENCE_TRANSPORT', 'REGISTRE_COMMERCE'));
