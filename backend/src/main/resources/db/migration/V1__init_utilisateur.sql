-- Étape 1 : comptes utilisateurs (admin, client/expéditeur, transporteur)
CREATE TABLE utilisateur (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom          VARCHAR(100) NOT NULL,
    email        VARCHAR(150) NOT NULL UNIQUE,
    telephone    VARCHAR(20),
    entreprise   VARCHAR(150),
    mot_de_passe VARCHAR(255) NOT NULL,
    role         VARCHAR(20)  NOT NULL,
    actif        BOOLEAN      NOT NULL DEFAULT FALSE,
    cree_le      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_utilisateur_role CHECK (role IN ('ADMIN', 'CLIENT', 'TRANSPORTEUR'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX idx_utilisateur_role_actif ON utilisateur (role, actif);
