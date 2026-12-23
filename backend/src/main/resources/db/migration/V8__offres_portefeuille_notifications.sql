-- Parité fonctionnelle : offres, portefeuille transporteur, notifications, support,
-- véhicules souhaités multiples sur une annonce, modération et suppression de compte.

-- ---------- Annonce : plusieurs types de véhicule souhaités ----------
CREATE TABLE annonce_categorie (
    annonce_id   BIGINT NOT NULL,
    categorie_id BIGINT NOT NULL,
    PRIMARY KEY (annonce_id, categorie_id),
    CONSTRAINT fk_annonce_categorie_annonce   FOREIGN KEY (annonce_id)   REFERENCES annonce (id) ON DELETE CASCADE,
    CONSTRAINT fk_annonce_categorie_categorie FOREIGN KEY (categorie_id) REFERENCES categorie_vehicule (id)
);
INSERT INTO annonce_categorie (annonce_id, categorie_id)
    SELECT id, categorie_id FROM annonce WHERE categorie_id IS NOT NULL;
ALTER TABLE annonce DROP FOREIGN KEY fk_annonce_categorie;
ALTER TABLE annonce DROP COLUMN categorie_id;

-- Retrait d'une annonce par l'administrateur (motif visible par le client)
ALTER TABLE annonce ADD COLUMN motif_moderation VARCHAR(500) NULL;

-- ---------- Offres des transporteurs ----------
CREATE TABLE offre (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    annonce_id       BIGINT        NOT NULL,
    transporteur_id  BIGINT        NOT NULL,
    vehicule_id      BIGINT        NOT NULL,
    prix             DECIMAL(10, 2) NOT NULL,
    devise           CHAR(3)       NOT NULL,
    date_proposee    DATE          NOT NULL,
    heure_proposee   TIME          NULL,
    message          VARCHAR(500)  NULL,
    statut           VARCHAR(20)   NOT NULL,
    commission       DECIMAL(10, 2) NULL,
    cree_le          DATETIME(6)   NOT NULL,
    modifiee_le      DATETIME(6)   NOT NULL,
    repondue_le      DATETIME(6)   NULL,
    CONSTRAINT fk_offre_annonce      FOREIGN KEY (annonce_id)      REFERENCES annonce (id),
    CONSTRAINT fk_offre_transporteur FOREIGN KEY (transporteur_id) REFERENCES utilisateur (id),
    CONSTRAINT fk_offre_vehicule     FOREIGN KEY (vehicule_id)     REFERENCES vehicule (id),
    CONSTRAINT uk_offre_annonce_transporteur UNIQUE (annonce_id, transporteur_id),
    CONSTRAINT chk_offre_statut CHECK (statut IN ('ENVOYEE', 'ACCEPTEE', 'REFUSEE', 'RETIREE', 'EXPIREE', 'ANNULEE')),
    CONSTRAINT chk_offre_prix CHECK (prix > 0),
    INDEX idx_offre_transporteur (transporteur_id, statut)
);

-- ---------- Portefeuille (solde prépayé) des transporteurs, un par devise ----------
CREATE TABLE portefeuille (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    transporteur_id  BIGINT         NOT NULL,
    devise           CHAR(3)        NOT NULL,
    solde            DECIMAL(12, 2) NOT NULL DEFAULT 0,
    CONSTRAINT fk_portefeuille_transporteur FOREIGN KEY (transporteur_id) REFERENCES utilisateur (id),
    CONSTRAINT uk_portefeuille UNIQUE (transporteur_id, devise)
);

CREATE TABLE mouvement_portefeuille (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    portefeuille_id  BIGINT         NOT NULL,
    type             VARCHAR(20)    NOT NULL,
    montant          DECIMAL(12, 2) NOT NULL,
    solde_apres      DECIMAL(12, 2) NOT NULL,
    offre_id         BIGINT         NULL,
    auteur_id        BIGINT         NULL,
    reference        VARCHAR(100)   NULL,
    motif            VARCHAR(255)   NULL,
    cree_le          DATETIME(6)    NOT NULL,
    CONSTRAINT fk_mouvement_portefeuille FOREIGN KEY (portefeuille_id) REFERENCES portefeuille (id),
    CONSTRAINT fk_mouvement_offre        FOREIGN KEY (offre_id)        REFERENCES offre (id),
    CONSTRAINT fk_mouvement_auteur       FOREIGN KEY (auteur_id)       REFERENCES utilisateur (id),
    CONSTRAINT chk_mouvement_type CHECK (type IN ('RECHARGE', 'COMMISSION', 'REMBOURSEMENT', 'AJUSTEMENT')),
    INDEX idx_mouvement_portefeuille (portefeuille_id, cree_le)
);

-- ---------- Notifications dans l'application ----------
CREATE TABLE notification (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id  BIGINT       NOT NULL,
    type            VARCHAR(40)  NOT NULL,
    donnees         JSON         NOT NULL,
    lien            VARCHAR(255) NULL,
    lue             BOOLEAN      NOT NULL DEFAULT FALSE,
    cree_le         DATETIME(6)  NOT NULL,
    CONSTRAINT fk_notification_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE,
    INDEX idx_notification_utilisateur (utilisateur_id, lue, cree_le)
);

-- ---------- Messages au support (formulaire de contact) ----------
CREATE TABLE message_support (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id  BIGINT        NULL,
    nom             VARCHAR(120)  NOT NULL,
    contact         VARCHAR(150)  NOT NULL,
    sujet           VARCHAR(30)   NOT NULL,
    message         VARCHAR(2000) NOT NULL,
    statut          VARCHAR(20)   NOT NULL DEFAULT 'NOUVEAU',
    note_admin      VARCHAR(1000) NULL,
    cree_le         DATETIME(6)   NOT NULL,
    traite_le       DATETIME(6)   NULL,
    CONSTRAINT fk_message_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE SET NULL,
    CONSTRAINT chk_message_sujet CHECK (sujet IN ('QUESTION', 'PROBLEME_TECHNIQUE', 'COMPTE', 'RECHARGE_SOLDE', 'SIGNALEMENT', 'AUTRE')),
    CONSTRAINT chk_message_statut CHECK (statut IN ('NOUVEAU', 'TRAITE')),
    INDEX idx_message_statut (statut, cree_le)
);

-- ---------- Suppression de compte à la demande de l'utilisateur ----------
ALTER TABLE utilisateur DROP CHECK chk_utilisateur_statut;
ALTER TABLE utilisateur ADD CONSTRAINT chk_utilisateur_statut
    CHECK (statut IN ('EN_ATTENTE_OTP', 'EN_ATTENTE_VALIDATION', 'ACTIF', 'REFUSE', 'SUSPENDU', 'SUPPRIME'));
