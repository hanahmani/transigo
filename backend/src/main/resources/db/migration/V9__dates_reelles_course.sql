-- Début et livraison réels d'une course (NULL pour les courses antérieures : la date réelle n'est pas connue).
ALTER TABLE annonce
    ADD COLUMN demarree_le DATETIME(6) NULL,
    ADD COLUMN livree_le   DATETIME(6) NULL;
