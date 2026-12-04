-- Étape 2 : flotte de véhicules des transporteurs

CREATE TABLE type_vehicule (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle     VARCHAR(80)  NOT NULL UNIQUE,
    description VARCHAR(255),
    actif       BOOLEAN      NOT NULL DEFAULT TRUE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO type_vehicule (libelle, description) VALUES
    ('Camionnette',     'Utilitaire léger, jusqu''à 3,5 t'),
    ('Fourgon',         'Colis et marchandises fermées'),
    ('Camion plateau',  'Palettes, matériaux de construction'),
    ('Camion bâché',    'Marchandises protégées des intempéries'),
    ('Frigorifique',    'Produits sous température dirigée'),
    ('Benne',           'Vrac : sable, gravier, céréales'),
    ('Citerne',         'Liquides et produits en vrac liquide'),
    ('Porte-conteneur', 'Conteneurs 20 et 40 pieds'),
    ('Semi-remorque',   'Gros volumes, longue distance');

CREATE TABLE vehicule (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    transporteur_id  BIGINT        NOT NULL,
    type_vehicule_id BIGINT        NOT NULL,
    immatriculation  VARCHAR(20)   NOT NULL UNIQUE,
    marque           VARCHAR(60),
    modele           VARCHAR(60),
    annee            INT,
    capacite_tonnes  DECIMAL(8, 2) NOT NULL,
    volume_m3        DECIMAL(8, 2),
    disponible       BOOLEAN       NOT NULL DEFAULT TRUE,
    cree_le          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vehicule_transporteur FOREIGN KEY (transporteur_id) REFERENCES utilisateur (id),
    CONSTRAINT fk_vehicule_type FOREIGN KEY (type_vehicule_id) REFERENCES type_vehicule (id),
    CONSTRAINT chk_vehicule_capacite CHECK (capacite_tonnes > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX idx_vehicule_transporteur ON vehicule (transporteur_id);

-- Un seul document actif par type et par véhicule (un nouvel envoi remplace l'ancien)
CREATE TABLE document_vehicule (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    vehicule_id     BIGINT       NOT NULL,
    type            VARCHAR(30)  NOT NULL,
    date_expiration DATE,
    nom_fichier     VARCHAR(255) NOT NULL,
    chemin_fichier  VARCHAR(255) NOT NULL,
    content_type    VARCHAR(100) NOT NULL,
    taille          BIGINT       NOT NULL,
    statut          VARCHAR(20)  NOT NULL DEFAULT 'EN_ATTENTE',
    motif_refus     VARCHAR(255),
    cree_le         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_document_vehicule FOREIGN KEY (vehicule_id) REFERENCES vehicule (id) ON DELETE CASCADE,
    CONSTRAINT uq_document_vehicule_type UNIQUE (vehicule_id, type),
    CONSTRAINT chk_document_type CHECK (type IN ('CARTE_GRISE', 'ASSURANCE', 'VISITE_TECHNIQUE')),
    CONSTRAINT chk_document_statut CHECK (statut IN ('EN_ATTENTE', 'VALIDE', 'REFUSE'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX idx_document_statut ON document_vehicule (statut);
