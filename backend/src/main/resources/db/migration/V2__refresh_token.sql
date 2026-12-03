-- Refresh tokens : seul le hachage SHA-256 est stocké, jamais le token lui-même
CREATE TABLE refresh_token (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    utilisateur_id BIGINT    NOT NULL,
    token_hash     CHAR(64)  NOT NULL UNIQUE,
    expire_le      DATETIME  NOT NULL,
    revoque        BOOLEAN   NOT NULL DEFAULT FALSE,
    cree_le        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refresh_token_utilisateur
        FOREIGN KEY (utilisateur_id) REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE INDEX idx_refresh_token_utilisateur ON refresh_token (utilisateur_id);
