<p align="center">
  <img src="frontend/public/logo.png" alt="Transigo" width="140" />
</p>

<h1 align="center">Transigo</h1>
<p align="center">Plateforme de mise en relation, en Tunisie et en Europe, entre clients (particuliers, entreprises) et transporteurs professionnels : marchandise, déménagement, remorquage, location de bus.</p>

---

## Feuille de route

| # | Étape | Contenu | État |
|---|---|---|---|
| 1 | Socle | Authentification JWT + refresh token, rôles | ✅ |
| 2 | Inscription | Client en 4 étapes, transporteur en 5 étapes, code SMS, dossier transporteur, validation admin, FR/EN | ✅ |
| 3 | **Flotte** | Véhicules par activité (catégorie, capacité, équipements), plaque contrôlée par pays, certificat d'immatriculation / assurance / contrôle technique, alertes d'expiration, un véhicule complet exigé pour valider le compte | ✅ |
| 4 | **Annonces** | Modèle commun + 4 formulaires (fret, déménagement, remorquage, bus), carte OpenStreetMap, distance et durée, fil des transporteurs filtré par flotte et zones, expiration automatique | ✅ |
| 5 | **Offres et confirmation** | Offres (prix, date, véhicule, message), comparaison, confirmation en un clic, coordonnées révélées, portefeuille et commission paramétrable (0 % au lancement) | ✅ |
| 6 | Suivi et avis | Statuts de la course ✅ (confirmée → en cours → livrée → clôturée) ; notation du transporteur à venir | En partie |
| 7 | Notifications | Dans l'application ✅ (cloche, diffusion ciblée des nouvelles annonces) ; push et SMS à venir | En partie |
| 8 | Back-office et finitions | Modération des annonces, soldes, support, pages publiques (accueil, contact, confidentialité, conditions, suppression de compte) ✅ ; listes administrables, statistiques, PWA à venir | En partie |

Phase 2 : suivi GPS en temps réel, preuve de livraison, lettre de voiture PDF, paiement en ligne, annonces récurrentes, estimation de prix.

## Étape 2 : inscription

| Parcours | Étapes |
|---|---|
| **Client** | Profil (prénom, nom) → Identifiants (téléphone, email facultatif, mot de passe) → Code SMS → Compte créé |
| **Transporteur** | Activités (une ou plusieurs) → Véhicule(s) par activité → Informations pro (adresse et pays, pays desservis et régions, société : raison sociale + identifiant fiscal, champs facultatifs) → Identifiants → Code SMS |

- **Code SMS (OTP)** : 6 chiffres, valable 5 minutes, 5 essais ; 5 SMS par jour et par numéro, 2 minutes entre deux envois.
- **En développement, aucun SMS n'est envoyé : le code s'affiche dans la console du backend**, dans un encadré `SMS (mode développement)`.
- **Connexion** par téléphone ou email, onglets Client / Transporteur, mot de passe oublié par code SMS, blocage après 10 échecs en 15 minutes.
- **Transporteur** : après le code SMS, il accède à *Mon dossier* pour envoyer sa pièce d'identité, son permis, sa licence de transport (et l'extrait du registre du commerce s'il est une société). Son compte reste « en attente » jusqu'à la validation par l'administrateur.
- **Administrateur** : liste des transporteurs par statut, examen du dossier, validation ou refus motivé.
- **International** : Tunisie, 27 pays de l'UE, Royaume-Uni, Suisse, Norvège (table `pays`, activable par l'administrateur).
  - Téléphone mobile de tout pays, choisi avec son indicatif, validé par libphonenumber et stocké au format E.164.
  - Identifiant fiscal selon le pays : matricule fiscal (Tunisie), n° de TVA intracommunautaire (UE), identifiant libre ailleurs.
  - Zones desservies : des pays, précisés par régions quand elles existent (gouvernorats tunisiens).
  - Le pays de chaque utilisateur est enregistré (il servira pour la devise : TND, EUR…).
- **Langues** : français et anglais (bouton en haut des écrans de connexion et d'inscription ; langue du navigateur par défaut). L'arabe pourra être ajouté plus tard.

## Stack technique

- **Backend** : Java 21, Spring Boot 3.4, Spring Security, JWT (jjwt), Spring Data JPA, Flyway
- **Base de données** : MySQL 8.4
- **Frontend** : React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, i18next, libphonenumber-js, Lucide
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

### Tests

```bash
cd backend
mvn test

cd frontend
npm test
```

### Tout lancer dans Docker

```bash
docker compose --profile full up -d --build
docker compose logs -f backend     # pour lire les codes SMS en développement
```

## Accès

| Service | URL |
|---|---|
| Application | http://localhost:5173 |
| API | http://localhost:8080/api |
| Swagger | http://localhost:8080/swagger-ui.html |
| Adminer (base de données) | http://localhost:8081 — serveur `mysql`, utilisateur `transigo`, mot de passe `transigo123` |

**Compte administrateur par défaut** : `admin@transigo.tn` / `Admin@2026` (à changer via `.env`). Il se connecte avec son email.

## API

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/inscription/client` | Public |
| POST | `/api/auth/inscription/transporteur` | Public |
| POST | `/api/auth/inscription/renvoyer-code` | Public |
| POST | `/api/auth/inscription/verifier` | Public |
| POST | `/api/auth/connexion` | Public (téléphone ou email) |
| POST | `/api/auth/mot-de-passe/demande` | Public |
| POST | `/api/auth/mot-de-passe/reinitialiser` | Public |
| POST | `/api/auth/refresh` · `/api/auth/deconnexion` | Cookie de refresh |
| GET | `/api/referentiel/pays` · `/regions` · `/categories-vehicule` | Public |
| GET | `/api/utilisateurs/moi` | Connecté |
| GET | `/api/transporteur/dossier` | TRANSPORTEUR |
| POST / DELETE | `/api/transporteur/dossier/documents` | TRANSPORTEUR |
| GET | `/api/documents-transporteur/{id}/fichier` | Propriétaire ou ADMIN |
| GET | `/api/admin/transporteurs?statut=…&page=…` | ADMIN |
| GET | `/api/admin/transporteurs/{id}` | ADMIN |
| PUT | `/api/admin/transporteurs/{id}/valider` · `/refuser` | ADMIN |
| GET / POST | `/api/transporteur/vehicules` | TRANSPORTEUR (avant et après validation) |
| GET / PUT / DELETE | `/api/transporteur/vehicules/{id}` | TRANSPORTEUR (DELETE = retrait réversible) |
| PATCH | `/api/transporteur/vehicules/{id}/disponibilite` | TRANSPORTEUR |
| POST / DELETE | `/api/transporteur/vehicules/{id}/documents` | TRANSPORTEUR |
| GET | `/api/documents/{id}/fichier` | Propriétaire ou ADMIN |
| GET | `/api/admin/documents/en-attente` | ADMIN |
| PUT | `/api/admin/documents/{id}/valider` · `/refuser` | ADMIN |
| POST | `/api/client/annonces` | CLIENT (compte actif) |
| GET | `/api/client/annonces?onglet=OUVERTES\|CONFIRMEES\|TERMINEES\|ARCHIVEES&page=…` | CLIENT |
| GET | `/api/client/annonces/{id}` | CLIENT (propriétaire) |
| PATCH | `/api/client/annonces/{id}/annuler` | CLIENT (propriétaire) — aussi une course confirmée non commencée |
| GET | `/api/client/annonces/{id}/offres` | CLIENT (propriétaire) |
| PATCH | `/api/client/offres/{id}/accepter` | CLIENT (compte actif) |
| PATCH | `/api/client/annonces/{id}/cloturer` | CLIENT (propriétaire) |
| GET / PUT | `/api/transporteur/annonces/{id}/offre` | TRANSPORTEUR (compte validé) : voir / envoyer ou modifier son offre |
| GET | `/api/transporteur/offres?onglet=EN_ATTENTE\|ACCEPTEES\|AUTRES` | TRANSPORTEUR (compte validé) |
| PATCH | `/api/transporteur/offres/{id}/retirer` · `/demarrer` · `/livrer` | TRANSPORTEUR (compte validé) |
| GET | `/api/transporteur/portefeuille` | TRANSPORTEUR |
| GET | `/api/notifications` · `/non-lues` ; PATCH `/{id}/lue` · `/tout-lu` | Connecté |
| POST | `/api/public/contact` | Public |
| POST | `/api/moi/suppression` | Connecté (mot de passe exigé) |
| GET / PATCH | `/api/admin/annonces` · `/{id}/retirer` | ADMIN |
| GET / POST | `/api/admin/portefeuilles` · `/{transporteurId}` · `/{transporteurId}/mouvements` | ADMIN |
| GET / PATCH | `/api/admin/support` · `/{id}/traiter` | ADMIN |
| GET | `/api/transporteur/annonces?activite=…&dateMax=…&distanceMax=…&page=…` | TRANSPORTEUR (compte validé) |
| GET | `/api/transporteur/annonces/info` · `/{id}` | TRANSPORTEUR (compte validé) |

## Statuts d'un compte

```
EN_ATTENTE_OTP ──code SMS──► ACTIF (client)
                     └─────► EN_ATTENTE_VALIDATION (transporteur) ──admin──► ACTIF
                                                                    └──────► REFUSE ──nouveau document──► EN_ATTENTE_VALIDATION
```

Une inscription jamais vérifiée est supprimée après 24 h. Les routes métier des prochaines étapes exigeront un compte `ACTIF` (autorité `COMPTE_ACTIF`).

## Sécurité

- **JWT d'accès** de 15 minutes, gardé en mémoire côté frontend ; **refresh token** de 7 jours dans un cookie HttpOnly, avec rotation et détection de vol.
- Codes SMS et refresh tokens stockés uniquement sous forme de **hachage SHA-256**.
- Limitation des envois de SMS (par numéro et par adresse IP) et des tentatives de connexion.
- Fichiers : formats PDF/JPG/PNG/WEBP vérifiés sur leur contenu réel, 5 Mo maximum, stockés dans `backend/uploads/` (exclu de Git).
- En production : `REFRESH_COOKIE_SECURE=true` (HTTPS obligatoire) et `SMS_FOURNISSEUR` = le fournisseur SMS choisi.

## Scénario de test

1. **Client** : *Créer un compte client* → prénom, nom, pays → téléphone (choisissez l'indicatif, ex. +33 6 12 34 56 78) et mot de passe → copiez le code affiché dans la console du backend → vous arrivez sur votre espace.
2. **Transporteur** : *Créer un compte transporteur* → choisissez *Transport de marchandise* et *Remorquage* → un véhicule pour chacune → informations pro (choisissez la France comme pays, cochez « société » et testez un n° de TVA invalide ; cochez « Toute l'Union européenne » et quelques gouvernorats tunisiens) → identifiants → code SMS.
3. Vous arrivez sur *Mon dossier* : envoyez la pièce d'identité, le permis et la licence de transport.
3b. *Ma flotte* → *Ajouter un véhicule* : seules les catégories de vos activités sont proposées. Choisissez une dépanneuse : le formulaire demande la charge remorquable et propose treuil / plateau. Testez une plaque française au mauvais format (ex. `123 TU 4567` avec le pays France) → refusée. Envoyez ensuite les trois documents du véhicule.
4. **Admin** (`admin@transigo.tn`) : *Transporteurs* → *Examiner* → ouvrez les documents → **Refuser** avec un motif.
5. **Transporteur** : le motif s'affiche ; remplacez un document → le dossier repasse « en vérification ».
6. **Admin** : **Valider le compte** (impossible tant qu'aucun véhicule n'a ses trois documents) → le transporteur accède à son tableau de bord. *Documents* : validez ou refusez les documents de véhicule.
7. Testez les limites : redemander un code avant 2 minutes, saisir 5 codes faux, *Mot de passe oublié*.
8. Cliquez sur **English** en haut des écrans de connexion : l'interface passe en anglais.
9. **Client** : *Mes annonces* → *Nouvelle demande* → *Fret et marchandises*. Tapez « Sfax » puis « Tunis » et choisissez dans les suggestions (ou cliquez sur la carte) : l'itinéraire, la distance et la durée s'affichent. *Demain*, palettes, 2 t → **Publier**.
10. Essayez aussi *Remorquage* → *Dépannage sur place* (un seul lieu, bouton « Ma position ») et *Location de bus* en aller-retour (heure obligatoire, retour après le départ).
11. **Transporteur validé** (avec un véhicule de marchandise de 7 t ou plus, documents validés, Tunisie dans ses zones) : *Demandes* → l'annonce apparaît ; une annonce de 10 t n'apparaît pas pour un camion de 7 t.
12. **Client** : annulez l'annonce → elle passe dans l'onglet *Annulées et expirées* et disparaît du fil du transporteur.

### Offres, portefeuille et notifications

- Le client compare les offres (prix, date, véhicule, ancienneté et courses terminées du transporteur) et en confirme une : les autres sont refusées, les deux parties voient alors leurs numéros de téléphone.
- Commission : `COMMISSION_TAUX` (en %, **0 par défaut** = offre de lancement ; 10 avec `mvn spring-boot:run`, voir `application-dev.yml`). Les textes de l'accueil, de l'inscription, du portefeuille et des conditions suivent le taux réel. Elle est débitée du portefeuille du transporteur à la confirmation et rendue si le client annule. Sans paiement en ligne, l'admin enregistre les recharges dans *Soldes* (avec la référence du paiement).
- Une nouvelle annonce ne notifie que les transporteurs compatibles (activité, pays, charge ou places, types de véhicule souhaités).
- Un visiteur peut remplir une demande sur `/publier` sans compte : elle est gardée dans l'onglet, puis publiée automatiquement après son inscription.
- Coordonnées de l'éditeur (pages Contact, Confidentialité, Conditions) : `frontend/src/config/editeur.ts` ou variables `VITE_EDITEUR_*`. Les textes légaux (`frontend/src/contenu/legal.ts`) sont des modèles **à faire relire par un juriste**.

### Cartographie

Carte, recherche d'adresse et itinéraire utilisent les services publics d'OpenStreetMap (tuiles, Nominatim, OSRM), sans clé d'API. Ils conviennent au développement ; en production, utilisez vos propres instances ou un fournisseur payant via `VITE_GEOCODEUR_URL` et `VITE_ITINERAIRE_URL` (fichier `frontend/.env`). Si l'itinéraire n'est pas calculable, le serveur enregistre une distance estimée (vol d'oiseau + 30 %).

La carte (`frontend/src/components/carte/`) propose plusieurs modes, configurés dans `couches.ts` :

| Mode | Source | Condition |
|---|---|---|
| Plan | OpenStreetMap | — |
| Satellite | Esri World Imagery + libellés Esri | compte ArcGIS pour un usage commercial |
| Relief | OpenTopoMap | — |
| Trafic | TomTom Traffic Flow (temps réel) | `VITE_TOMTOM_KEY` (sinon le mode est désactivé et l'explique) |
| Transports | ÖPNVKarte | — |
| Vélo | CyclOSM | — |
| Plus | Humanitaire (HOT), Topographique (Esri) ; surcouches voies ferrées (OpenRailwayMap), balisage (OpenSeaMap), incidents (TomTom) | incidents : clé TomTom |

Composants : `InteractiveMap` (carte, couches, recherche, coordonnées, erreurs de tuiles), `MapLayerSelector` (barre de choix avec miniatures), `MapControls` (zoom, position, recentrage, plein écran). Le mode choisi est mémorisé ; changer de mode conserve la position et le zoom. Pour ajouter un fournisseur : une entrée dans `couches.ts` et son libellé dans `i18n` (`carte.modes`).

## Structure

```
transigo/
├── backend/src/main/java/tn/transigo/
│   ├── auth/            connexion, inscription, mot de passe oublié, JWT, refresh token
│   │   └── otp/         codes SMS, envoi (console en développement)
│   ├── utilisateur/     comptes et statuts
│   ├── transporteur/    profil, dossier et documents du transporteur
│   ├── referentiel/     pays, régions, activités, catégories de véhicule (FR/EN)
│   ├── admin/           validation des transporteurs
│   └── commun/          sécurité, stockage des fichiers, validations (téléphone international, identifiant fiscal), erreurs
├── backend/src/main/resources/db/migration/   scripts Flyway
├── frontend/src/
│   ├── i18n/            traductions français / anglais
│   ├── api/             appels à l'API
│   ├── auth/            session, routes protégées
│   ├── components/      mise en page, composants d'inscription (étapes, champs, code SMS)
│   └── pages/           auth/, transporteur/, admin/, tableaux de bord
└── docker-compose.yml
```

## Règles du projet

- Toute modification de la base passe par un **nouveau** script Flyway. Ne jamais modifier un script déjà exécuté. (Dernier script : V8, offres, portefeuille, notifications, support.)
- Les contrôleurs renvoient des **DTO**, jamais les entités JPA.
- Une branche par étape : `feature/inscription`, `feature/flotte`, `feature/annonces`…
