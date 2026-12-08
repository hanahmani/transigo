-- =====================================================================
-- Étape 3 : flotte rattachée aux activités et aux catégories de véhicule
-- =====================================================================

-- ---------- 1. Véhicule : catégorie, pays, places, suppression réversible ----------

ALTER TABLE vehicule
    ADD COLUMN categorie_id BIGINT     NULL AFTER transporteur_id,
    ADD COLUMN pays_code    CHAR(2)    NOT NULL DEFAULT 'TN' AFTER categorie_id,
    ADD COLUMN nb_places    INT        NULL AFTER volume_m3,
    ADD COLUMN supprime_le  DATETIME   NULL;

-- Reprise des véhicules existants : ancien type -> catégorie la plus proche
UPDATE vehicule v
JOIN type_vehicule t ON t.id = v.type_vehicule_id
SET v.categorie_id = (
    SELECT c.id FROM categorie_vehicule c WHERE c.code = CASE t.libelle
        WHEN 'Camionnette'     THEN 'FOURGONNETTE'
        WHEN 'Fourgon'         THEN 'FOURGONNETTE'
        WHEN 'Camion plateau'  THEN 'PORTEUR'
        WHEN 'Camion bâché'    THEN 'PORTEUR'
        WHEN 'Benne'           THEN 'PORTEUR'
        WHEN 'Frigorifique'    THEN 'FRIGORIFIQUE'
        WHEN 'Citerne'         THEN 'CITERNE'
        WHEN 'Porte-conteneur' THEN 'SEMI_REMORQUE'
        WHEN 'Semi-remorque'   THEN 'SEMI_REMORQUE'
        ELSE 'CAMION_MOYEN'
    END);

UPDATE vehicule SET categorie_id = (SELECT id FROM categorie_vehicule WHERE code = 'CAMION_MOYEN')
WHERE categorie_id IS NULL;

-- Le pays du véhicule est, par défaut, celui de son transporteur
UPDATE vehicule v JOIN utilisateur u ON u.id = v.transporteur_id SET v.pays_code = u.pays_code;

-- L'ancienne liste de types est remplacée par les catégories de l'inscription
ALTER TABLE vehicule DROP FOREIGN KEY fk_vehicule_type;
ALTER TABLE vehicule DROP COLUMN type_vehicule_id;
DROP TABLE type_vehicule;

-- La capacité dépend de l'activité (tonnes, m³ ou places) : elle devient facultative en base
ALTER TABLE vehicule DROP CHECK chk_vehicule_capacite;

-- Une même plaque peut exister dans deux pays ; l'unicité (pays + plaque, parmi les véhicules
-- non supprimés) est contrôlée par l'application, à cause de la suppression réversible
ALTER TABLE vehicule DROP INDEX immatriculation;

ALTER TABLE vehicule
    MODIFY categorie_id    BIGINT        NOT NULL,
    MODIFY capacite_tonnes DECIMAL(8, 2) NULL,
    ADD CONSTRAINT fk_vehicule_categorie FOREIGN KEY (categorie_id) REFERENCES categorie_vehicule (id),
    ADD CONSTRAINT fk_vehicule_pays FOREIGN KEY (pays_code) REFERENCES pays (code),
    ADD CONSTRAINT chk_vehicule_capacite CHECK (capacite_tonnes IS NULL OR capacite_tonnes > 0),
    ADD CONSTRAINT chk_vehicule_volume CHECK (volume_m3 IS NULL OR volume_m3 > 0),
    ADD CONSTRAINT chk_vehicule_places CHECK (nb_places IS NULL OR nb_places > 0);

CREATE INDEX idx_vehicule_immatriculation ON vehicule (pays_code, immatriculation);

-- ---------- 2. Équipements du véhicule ----------

CREATE TABLE vehicule_equipement (
    vehicule_id BIGINT      NOT NULL,
    equipement  VARCHAR(30) NOT NULL,
    PRIMARY KEY (vehicule_id, equipement),
    CONSTRAINT fk_vehicule_equipement FOREIGN KEY (vehicule_id) REFERENCES vehicule (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- ---------- 3. Documents du véhicule : libellés internationaux ----------

ALTER TABLE document_vehicule DROP CHECK chk_document_type;

UPDATE document_vehicule SET type = 'CERTIFICAT_IMMATRICULATION' WHERE type = 'CARTE_GRISE';
UPDATE document_vehicule SET type = 'CONTROLE_TECHNIQUE' WHERE type = 'VISITE_TECHNIQUE';

ALTER TABLE document_vehicule
    ADD CONSTRAINT chk_document_type
        CHECK (type IN ('CERTIFICAT_IMMATRICULATION', 'ASSURANCE', 'CONTROLE_TECHNIQUE'));
