-- =====================================================================
-- Inscription client / transporteur selon le cahier des charges
-- (numéroté V4 : le numéro V3 reste réservé à l'étape flotte)
-- =====================================================================

-- ---------- 1. Comptes utilisateurs ----------

DROP INDEX idx_utilisateur_role_actif ON utilisateur;

ALTER TABLE utilisateur
    ADD COLUMN prenom            VARCHAR(60) NULL AFTER id,
    ADD COLUMN statut            VARCHAR(30) NULL,
    ADD COLUMN telephone_verifie BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN langue            VARCHAR(2)  NOT NULL DEFAULT 'fr',
    ADD COLUMN supprime_le       DATETIME    NULL;

-- Comptes existants : "Prénom Nom" est découpé en deux champs
UPDATE utilisateur
SET prenom = TRIM(SUBSTRING_INDEX(TRIM(nom), ' ', 1)),
    nom    = CASE
                 WHEN LOCATE(' ', TRIM(nom)) > 0 THEN TRIM(SUBSTRING(TRIM(nom), LOCATE(' ', TRIM(nom)) + 1))
                 ELSE TRIM(nom)
             END;

UPDATE utilisateur
SET statut = CASE
                 WHEN actif THEN 'ACTIF'
                 WHEN role = 'TRANSPORTEUR' THEN 'EN_ATTENTE_VALIDATION'
                 ELSE 'ACTIF'
             END,
    telephone_verifie = (telephone IS NOT NULL);

-- Profil des transporteurs existants (repris de l'ancien champ "entreprise")
CREATE TABLE profil_transporteur (
    utilisateur_id            BIGINT       PRIMARY KEY,
    adresse                   VARCHAR(255),
    ville                     VARCHAR(80),
    code_postal               VARCHAR(10),
    societe                   BOOLEAN      NOT NULL DEFAULT FALSE,
    raison_sociale            VARCHAR(150),
    matricule_fiscal          VARCHAR(30),
    registre_commerce         VARCHAR(50),
    fax                       VARCHAR(20),
    responsable_administratif VARCHAR(120),
    motif_refus               VARCHAR(255),
    valide_le                 DATETIME,
    CONSTRAINT fk_profil_transporteur_utilisateur
        FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO profil_transporteur (utilisateur_id, societe, raison_sociale)
SELECT id, entreprise IS NOT NULL, entreprise FROM utilisateur WHERE role = 'TRANSPORTEUR';

ALTER TABLE utilisateur
    DROP COLUMN actif,
    DROP COLUMN entreprise,
    MODIFY prenom VARCHAR(60)  NOT NULL,
    MODIFY nom    VARCHAR(100) NOT NULL,
    MODIFY email  VARCHAR(150) NULL,
    MODIFY statut VARCHAR(30)  NOT NULL,
    ADD CONSTRAINT uq_utilisateur_telephone UNIQUE (telephone),
    ADD CONSTRAINT chk_utilisateur_statut
        CHECK (statut IN ('EN_ATTENTE_OTP', 'EN_ATTENTE_VALIDATION', 'ACTIF', 'REFUSE', 'SUSPENDU'));

CREATE INDEX idx_utilisateur_role_statut ON utilisateur (role, statut);

-- ---------- 2. Listes de référence (français / arabe) ----------

CREATE TABLE gouvernorat (
    code   VARCHAR(20) PRIMARY KEY,
    nom_fr VARCHAR(40) NOT NULL,
    nom_ar VARCHAR(40) NOT NULL,
    ordre  INT         NOT NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO gouvernorat (code, nom_fr, nom_ar, ordre) VALUES
    ('TUNIS', 'Tunis', 'تونس', 1),
    ('ARIANA', 'Ariana', 'أريانة', 2),
    ('BEN_AROUS', 'Ben Arous', 'بن عروس', 3),
    ('MANOUBA', 'Manouba', 'منوبة', 4),
    ('NABEUL', 'Nabeul', 'نابل', 5),
    ('ZAGHOUAN', 'Zaghouan', 'زغوان', 6),
    ('BIZERTE', 'Bizerte', 'بنزرت', 7),
    ('BEJA', 'Béja', 'باجة', 8),
    ('JENDOUBA', 'Jendouba', 'جندوبة', 9),
    ('KEF', 'Le Kef', 'الكاف', 10),
    ('SILIANA', 'Siliana', 'سليانة', 11),
    ('SOUSSE', 'Sousse', 'سوسة', 12),
    ('MONASTIR', 'Monastir', 'المنستير', 13),
    ('MAHDIA', 'Mahdia', 'المهدية', 14),
    ('SFAX', 'Sfax', 'صفاقس', 15),
    ('KAIROUAN', 'Kairouan', 'القيروان', 16),
    ('KASSERINE', 'Kasserine', 'القصرين', 17),
    ('SIDI_BOUZID', 'Sidi Bouzid', 'سيدي بوزيد', 18),
    ('GABES', 'Gabès', 'قابس', 19),
    ('MEDENINE', 'Médenine', 'مدنين', 20),
    ('TATAOUINE', 'Tataouine', 'تطاوين', 21),
    ('GAFSA', 'Gafsa', 'قفصة', 22),
    ('TOZEUR', 'Tozeur', 'توزر', 23),
    ('KEBILI', 'Kébili', 'قبلي', 24);

CREATE TABLE categorie_vehicule (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(40)  NOT NULL UNIQUE,
    activite    VARCHAR(20)  NOT NULL,
    libelle_fr  VARCHAR(80)  NOT NULL,
    libelle_ar  VARCHAR(80)  NOT NULL,
    capacite_fr VARCHAR(60),
    capacite_ar VARCHAR(60),
    icone       VARCHAR(30)  NOT NULL,
    ordre       INT          NOT NULL,
    actif       BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_categorie_activite CHECK (activite IN ('MARCHANDISE', 'REMORQUAGE', 'DEMENAGEMENT', 'BUS'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO categorie_vehicule (code, activite, libelle_fr, libelle_ar, capacite_fr, capacite_ar, icone, ordre) VALUES
    ('FOURGONNETTE',          'MARCHANDISE',  'Fourgonnette / camionnette', 'شاحنة خفيفة',            'Jusqu''à 1,5 t',     'حتى 1.5 طن',      'fourgonnette', 1),
    ('PICKUP',                'MARCHANDISE',  'Pick-up',                    'بيك آب',                 'Jusqu''à 1 t',       'حتى 1 طن',        'pickup',       2),
    ('CAMION_MOYEN',          'MARCHANDISE',  'Camion moyen',               'شاحنة متوسطة',           '3,5 à 7 t',          'من 3.5 إلى 7 أطنان', 'camion',     3),
    ('PORTEUR',               'MARCHANDISE',  'Porteur bâché ou plateau',   'شاحنة كبيرة مغطاة أو مسطحة', '7 à 19 t',       'من 7 إلى 19 طنا', 'porteur',      4),
    ('SEMI_REMORQUE',         'MARCHANDISE',  'Semi-remorque',              'نصف مقطورة',             'Jusqu''à 25 t',      'حتى 25 طنا',      'semi',         5),
    ('FRIGORIFIQUE',          'MARCHANDISE',  'Camion frigorifique',        'شاحنة مبردة',            'Température dirigée', 'درجة حرارة مراقبة', 'frigo',      6),
    ('CITERNE',               'MARCHANDISE',  'Citerne',                    'صهريج',                  'Liquides et vrac',   'سوائل ومواد سائبة', 'citerne',     7),
    ('PORTE_ENGINS',          'MARCHANDISE',  'Porte-engins',               'ناقلة آليات',            'Engins et charges lourdes', 'آليات وحمولات ثقيلة', 'engins', 8),
    ('DEPANNEUSE_PLATEAU',    'REMORQUAGE',   'Dépanneuse plateau',         'شاحنة سحب مسطحة',        'Voitures et utilitaires', 'سيارات ومركبات خفيفة', 'depanneuse', 1),
    ('DEPANNEUSE_GRUE',       'REMORQUAGE',   'Dépanneuse à grue',          'شاحنة سحب برافعة',       'Remorquage par l''avant', 'سحب من الأمام',  'grue',         2),
    ('PORTE_VOITURES',        'REMORQUAGE',   'Porte-voitures',             'ناقلة سيارات',           '2 à 8 véhicules',    'من 2 إلى 8 سيارات', 'porte_voitures', 3),
    ('DEPANNEUSE_POIDS_LOURD','REMORQUAGE',   'Dépanneuse poids lourd',     'شاحنة سحب للوزن الثقيل', 'Camions et bus',     'شاحنات وحافلات',  'poids_lourd',  4),
    ('FOURGON_DEMENAGEMENT',  'DEMENAGEMENT', 'Fourgon de déménagement',    'شاحنة نقل أثاث صغيرة',   '12 à 20 m³',         'من 12 إلى 20 م³', 'fourgon',      1),
    ('CAMION_DEMENAGEMENT',   'DEMENAGEMENT', 'Camion de déménagement',     'شاحنة نقل أثاث كبيرة',   '20 à 40 m³',         'من 20 إلى 40 م³', 'demenagement', 2),
    ('CAMION_HAYON',          'DEMENAGEMENT', 'Camion avec hayon',          'شاحنة برافعة خلفية',     'Objets lourds',      'أغراض ثقيلة',     'hayon',        3),
    ('MONTE_MEUBLE',          'DEMENAGEMENT', 'Monte-meuble',               'رافعة أثاث',             'Étages élevés',      'طوابق عالية',     'monte_meuble', 4),
    ('MINIBUS',               'BUS',          'Minibus',                    'حافلة صغيرة',            '8 à 19 places',      'من 8 إلى 19 مقعدا', 'minibus',     1),
    ('MIDIBUS',               'BUS',          'Midibus',                    'حافلة متوسطة',           '20 à 35 places',     'من 20 إلى 35 مقعدا', 'midibus',    2),
    ('AUTOCAR',               'BUS',          'Autocar',                    'حافلة سياحية',           '36 à 60 places',     'من 36 إلى 60 مقعدا', 'autocar',    3),
    ('BUS_VIP',               'BUS',          'Bus VIP / grand tourisme',   'حافلة VIP',              'Confort premium',    'راحة فاخرة',      'vip',          4);

-- ---------- 3. Activités, zones et véhicules principaux du transporteur ----------

CREATE TABLE transporteur_activite (
    utilisateur_id BIGINT      NOT NULL,
    activite       VARCHAR(20) NOT NULL,
    PRIMARY KEY (utilisateur_id, activite),
    CONSTRAINT fk_transporteur_activite FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT chk_transporteur_activite CHECK (activite IN ('MARCHANDISE', 'REMORQUAGE', 'DEMENAGEMENT', 'BUS'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE transporteur_zone (
    utilisateur_id   BIGINT      NOT NULL,
    gouvernorat_code VARCHAR(20) NOT NULL,
    PRIMARY KEY (utilisateur_id, gouvernorat_code),
    CONSTRAINT fk_transporteur_zone_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT fk_transporteur_zone_gouvernorat FOREIGN KEY (gouvernorat_code) REFERENCES gouvernorat (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE transporteur_categorie (
    utilisateur_id BIGINT NOT NULL,
    categorie_id   BIGINT NOT NULL,
    PRIMARY KEY (utilisateur_id, categorie_id),
    CONSTRAINT fk_transporteur_categorie_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT fk_transporteur_categorie_categorie FOREIGN KEY (categorie_id) REFERENCES categorie_vehicule (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------- 4. Documents du transporteur (CIN, permis, autorisation, RC) ----------

CREATE TABLE document_transporteur (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id  BIGINT       NOT NULL,
    type            VARCHAR(30)  NOT NULL,
    date_expiration DATE,
    nom_fichier     VARCHAR(255) NOT NULL,
    chemin_fichier  VARCHAR(255) NOT NULL,
    content_type    VARCHAR(100) NOT NULL,
    taille          BIGINT       NOT NULL,
    statut          VARCHAR(20)  NOT NULL DEFAULT 'EN_ATTENTE',
    cree_le         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_document_transporteur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    CONSTRAINT uq_document_transporteur_type UNIQUE (utilisateur_id, type),
    CONSTRAINT chk_document_transporteur_type
        CHECK (type IN ('CIN', 'PERMIS', 'AUTORISATION_TRANSPORT', 'REGISTRE_COMMERCE')),
    CONSTRAINT chk_document_transporteur_statut CHECK (statut IN ('EN_ATTENTE', 'VALIDE', 'REFUSE'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------- 5. Codes de vérification SMS (OTP) ----------

CREATE TABLE otp_code (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    telephone  VARCHAR(20) NOT NULL,
    objet      VARCHAR(20) NOT NULL,
    code_hash  CHAR(64)    NOT NULL,
    expire_le  DATETIME    NOT NULL,
    tentatives INT         NOT NULL DEFAULT 0,
    utilise    BOOLEAN     NOT NULL DEFAULT FALSE,
    ip         VARCHAR(45),
    cree_le    DATETIME    NOT NULL,
    CONSTRAINT chk_otp_objet CHECK (objet IN ('INSCRIPTION', 'MOT_DE_PASSE'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX idx_otp_telephone ON otp_code (telephone, cree_le);
CREATE INDEX idx_otp_ip ON otp_code (ip, cree_le);
