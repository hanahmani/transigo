import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute, RedirectionAccueil } from "./auth/ProtectedRoute";
import { AppLayout } from "./components/AppLayout";
import Connexion from "./pages/auth/Connexion";
import InscriptionClient from "./pages/auth/InscriptionClient";
import InscriptionTransporteur from "./pages/auth/InscriptionTransporteur";
import MotDePasseOublie from "./pages/auth/MotDePasseOublie";
import ClientDashboard from "./pages/ClientDashboard";
import MesAnnonces from "./pages/client/MesAnnonces";
import Demandes from "./pages/transporteur/Demandes";

// Pages avec carte : chargées à la demande (Leaflet n'alourdit pas le reste de l'application)
const NouvelleAnnonce = lazy(() => import("./pages/client/NouvelleAnnonce"));
const AnnonceDetail = lazy(() => import("./pages/client/AnnonceDetail"));
const DemandeDetail = lazy(() => import("./pages/transporteur/DemandeDetail"));
import TransporteurDashboard from "./pages/TransporteurDashboard";
import MonDossier from "./pages/transporteur/MonDossier";
import MesVehicules from "./pages/transporteur/MesVehicules";
import VehiculeNouveau from "./pages/transporteur/VehiculeNouveau";
import VehiculeDetail from "./pages/transporteur/VehiculeDetail";
import Transporteurs from "./pages/admin/Transporteurs";
import TransporteurDetail from "./pages/admin/TransporteurDetail";
import DocumentsEnAttente from "./pages/admin/DocumentsEnAttente";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Pages publiques */}
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Navigate to="/inscription/client" replace />} />
          <Route path="/inscription/client" element={<InscriptionClient />} />
          <Route path="/inscription/transporteur" element={<InscriptionTransporteur />} />
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<RedirectionAccueil />} />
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
            </Route>
          </Route>

          {/* Administrateur */}
          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<Transporteurs />} />
              <Route path="/admin/transporteurs/:id" element={<TransporteurDetail />} />
              <Route path="/admin/documents" element={<DocumentsEnAttente />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
