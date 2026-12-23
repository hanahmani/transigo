import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute, RedirectionAccueil } from "./auth/ProtectedRoute";
import { AppLayout } from "./components/AppLayout";
import { LimiteErreur } from "./components/LimiteErreur";
import { pageDifferee } from "./utils/chargement";
import Connexion from "./pages/auth/Connexion";
import InscriptionClient from "./pages/auth/InscriptionClient";
import InscriptionTransporteur from "./pages/auth/InscriptionTransporteur";
import MotDePasseOublie from "./pages/auth/MotDePasseOublie";
import ClientDashboard from "./pages/ClientDashboard";
import MesAnnonces from "./pages/client/MesAnnonces";
import Demandes from "./pages/transporteur/Demandes";

// Pages avec carte : chargées à la demande (Leaflet n'alourdit pas le reste de l'application)
const NouvelleAnnonce = pageDifferee(() => import("./pages/client/NouvelleAnnonce"));
const AnnonceDetail = pageDifferee(() => import("./pages/client/AnnonceDetail"));
const DemandeDetail = pageDifferee(() => import("./pages/transporteur/DemandeDetail"));
import TransporteurDashboard from "./pages/TransporteurDashboard";
import MonDossier from "./pages/transporteur/MonDossier";
import MesVehicules from "./pages/transporteur/MesVehicules";
import VehiculeNouveau from "./pages/transporteur/VehiculeNouveau";
import VehiculeDetail from "./pages/transporteur/VehiculeDetail";
import Transporteurs from "./pages/admin/Transporteurs";
import TransporteurDetail from "./pages/admin/TransporteurDetail";
import DocumentsEnAttente from "./pages/admin/DocumentsEnAttente";
import AdminAnnonces from "./pages/admin/Annonces";
import AdminSoldes from "./pages/admin/Soldes";
import AdminSupport from "./pages/admin/Support";
import MesOffres from "./pages/transporteur/MesOffres";
import Portefeuille from "./pages/transporteur/Portefeuille";
import Notifications from "./pages/Notifications";
import Accueil from "./pages/public/Accueil";
import Introuvable from "./pages/public/Introuvable";
import Contact from "./pages/public/Contact";
import PageLegale from "./pages/public/PageLegale";
import SuppressionCompte from "./pages/public/SuppressionCompte";
import { PublicLayout } from "./components/PublicLayout";

export default function App() {
  return (
    <BrowserRouter>
      <LimiteErreur>
      <AuthProvider>
        <Routes>
          {/* Pages publiques */}
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Navigate to="/inscription/client" replace />} />
          <Route path="/inscription/client" element={<InscriptionClient />} />
          <Route path="/inscription/transporteur" element={<InscriptionTransporteur />} />
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />

          {/* Pages publiques : accueil, demande sans compte, contact, pages légales */}
          <Route path="/" element={<Accueil />} />
          <Route path="/publier" element={<PublicLayout><div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            <LimiteErreur><Suspense fallback={null}><NouvelleAnnonce /></Suspense></LimiteErreur></div></PublicLayout>} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/confidentialite" element={<PageLegale page="confidentialite" />} />
          <Route path="/conditions" element={<PageLegale page="conditions" />} />
          <Route path="/suppression-compte" element={<SuppressionCompte />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/espace" element={<RedirectionAccueil />} />
            <Route element={<AppLayout />}>
              <Route path="/notifications" element={<Notifications />} />
            </Route>
          </Route>

          {/* Client */}
          <Route element={<ProtectedRoute roles={["CLIENT"]} actif />}>
            <Route element={<AppLayout />}>
              <Route path="/client" element={<ClientDashboard />} />
              <Route path="/client/annonces" element={<MesAnnonces />} />
              <Route path="/client/annonces/nouvelle" element={<NouvelleAnnonce />} />
              <Route path="/client/annonces/:id" element={<AnnonceDetail />} />
            </Route>
          </Route>

          {/* Transporteur : le dossier et la flotte sont accessibles avant la validation
              (un véhicule avec ses documents est exigé pour valider le compte) ; le reste exige un compte validé */}
          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/transporteur/dossier" element={<MonDossier />} />
              <Route path="/transporteur/vehicules" element={<MesVehicules />} />
              <Route path="/transporteur/vehicules/nouveau" element={<VehiculeNouveau />} />
              <Route path="/transporteur/vehicules/:id" element={<VehiculeDetail />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} actif />}>
            <Route element={<AppLayout />}>
              <Route path="/transporteur" element={<TransporteurDashboard />} />
              <Route path="/transporteur/demandes" element={<Demandes />} />
              <Route path="/transporteur/demandes/:id" element={<DemandeDetail />} />
              <Route path="/transporteur/offres" element={<MesOffres />} />
              <Route path="/transporteur/portefeuille" element={<Portefeuille />} />
            </Route>
          </Route>

          {/* Administrateur */}
          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<Transporteurs />} />
              <Route path="/admin/transporteurs/:id" element={<TransporteurDetail />} />
              <Route path="/admin/documents" element={<DocumentsEnAttente />} />
              <Route path="/admin/annonces" element={<AdminAnnonces />} />
              <Route path="/admin/soldes" element={<AdminSoldes />} />
              <Route path="/admin/support" element={<AdminSupport />} />
            </Route>
          </Route>

          <Route path="*" element={<Introuvable />} />
        </Routes>
      </AuthProvider>
      </LimiteErreur>
    </BrowserRouter>
  );
}
