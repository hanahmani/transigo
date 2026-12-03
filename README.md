<p align="center">
  <img src="frontend/public/logo.png" alt="Transigo" width="140" />
</p>

<h1 align="center">Transigo</h1>
<p align="center">Plateforme de transport et de gestion du fret — mise en relation des expéditeurs et des transporteurs.</p>

---

## Étape 1 : socle (ce dépôt)

| Fonctionnalité | État |
|---|---|
| Inscription client / transporteur | ✅ |
| Connexion avec JWT (15 min) + refresh token (7 jours, rotation) | ✅ |
| Rôles ADMIN, CLIENT, TRANSPORTEUR et routes protégées | ✅ |
| Validation des transporteurs par l'administrateur | ✅ |
| Compte administrateur créé au premier démarrage | ✅ |
| Documentation Swagger de l'API | ✅ |
| Tableaux de bord par rôle (squelettes) | ✅ |

## Stack technique

- **Backend** : Java 21, Spring Boot 3.4, Spring Security, JWT (jjwt), Spring Data JPA, Flyway
- **Base de données** : MySQL 8.4
- **Frontend** : React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios
- **Conteneurs** : Docker Compose

## Prérequis

- JDK 21 et Maven 3.9 (ou IntelliJ IDEA, qui inclut Maven)
- Node.js 20 ou plus
- Docker Desktop

## Démarrage en développement

```bash
# 1. Base de données (MySQL + Adminer)
cp .env.example .env
docker compose up -d

# 2. Backend  ->  http://localhost:8080
cd backend
mvn spring-boot:run

# 3. Frontend ->  http://localhost:5173   (dans un autre terminal)
cd frontend
npm install
npm run dev
```

> Si le port 3306 est déjà utilisé (XAMPP, WAMP ou MySQL installé localement), arrêtez ce MySQL ou changez le port dans `docker-compose.yml`.

### Tout lancer dans Docker

```bash
docker compose --profile full up -d --build
```

## Accès

| Service | URL |
|---|---|
| Application | http://localhost:5173 |
| API | http://localhost:8080/api |
| Swagger | http://localhost:8080/swagger-ui.html |
| Adminer (base de données) | http://localhost:8081 — serveur `mysql`, utilisateur `transigo`, mot de passe `transigo123` |

**Compte administrateur par défaut** : `admin@transigo.tn` / `Admin@2026` (à changer via `.env`).

## API de l'étape 1

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/inscription` | Public |
| POST | `/api/auth/connexion` | Public |
| POST | `/api/auth/refresh` | Cookie de refresh |
| POST | `/api/auth/deconnexion` | Cookie de refresh |
| GET | `/api/utilisateurs/moi` | Connecté |
| GET | `/api/admin/transporteurs/en-attente` | ADMIN |
| PUT | `/api/admin/utilisateurs/{id}/valider` | ADMIN |

## Sécurité de l'authentification

- **JWT d'accès** valable 15 minutes, gardé **en mémoire** côté frontend (jamais dans localStorage).
- **Refresh token** valable 7 jours, dans un **cookie HttpOnly** (`SameSite=Strict`, limité à `/api/auth`) : le JavaScript ne peut pas le lire.
- En base, seul le **hachage SHA-256** du refresh token est stocké.
- **Rotation** : chaque renouvellement révoque l'ancien token et en délivre un nouveau.
- **Détection de vol** : si un token déjà utilisé est présenté à nouveau, toutes les sessions de l'utilisateur sont fermées.
- Le frontend renouvelle le JWT automatiquement sur une erreur 401, puis rejoue la requête.
- En production : `REFRESH_COOKIE_SECURE=true` (HTTPS obligatoire).

## Scénario de test

1. Créez un compte **Expéditeur** : vous êtes connecté directement.
2. Créez un compte **Transporteur** : le compte est en attente.
3. Essayez de vous connecter avec le transporteur : la connexion est refusée.
4. Connectez-vous en **admin** et validez le transporteur.
5. Le transporteur peut maintenant se connecter.
6. Rechargez la page (F5) : vous restez connecté grâce au refresh token.
7. Déconnectez-vous puis rechargez : vous revenez à l'écran de connexion.

## Structure

```
transigo/
├── backend/
│   └── src/main/java/tn/transigo/
│       ├── auth/          inscription, connexion, JWT
│       ├── utilisateur/   entité, repository, profil
│       ├── admin/         validation des comptes
│       └── commun/        sécurité, Swagger, gestion des erreurs
│   └── src/main/resources/db/migration/   scripts Flyway (V1, V2, ...)
├── frontend/
│   └── src/
│       ├── api/           client Axios + JWT
│       ├── auth/          contexte d'authentification, routes protégées
│       ├── components/    mise en page
│       └── pages/         connexion, inscription, tableaux de bord
└── docker-compose.yml
```

## Règles du projet

- Toute modification de la base passe par un **nouveau** script Flyway (`V2__...sql`). Ne jamais modifier un script déjà exécuté.
- Les contrôleurs renvoient des **DTO**, jamais les entités JPA.
- Une branche par fonctionnalité : `feature/flotte`, `feature/demandes`, etc.

## Feuille de route

1. ✅ Socle : authentification, rôles, profils
2. Flotte de véhicules
3. Demandes de transport
4. Offres tarifaires
5. Réservations et cycle des statuts (MVP)
6. Suivi GPS, factures PDF, notifications, tableaux de bord
