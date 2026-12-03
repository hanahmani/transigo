import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute, RedirectionAccueil } from "./auth/ProtectedRoute";
import { AppLayout } from "./components/AppLayout";
import Connexion from "./pages/auth/Connexion";
import InscriptionClient from "./pages/auth/InscriptionClient";
import InscriptionTransporteur from "./pages/auth/InscriptionTransporteur";
import MotDePasseOublie from "./pages/auth/MotDePasseOublie";
import ClientDashboard from "./pages/ClientDashboard";
import TransporteurDashboard from "./pages/TransporteurDashboard";
import MonDossier from "./pages/transporteur/MonDossier";
import MesVehicules from "./pages/transporteur/MesVehicules";
import VehiculeNouveau from "./pages/transporteur/VehiculeNouveau";
import VehiculeDetail from "./pages/transporteur/VehiculeDetail";
import Transporteurs from "./pages/admin/Transporteurs";
import TransporteurDetail from "./pages/admin/TransporteurDetail";
import DocumentsEnAttente from "./pages/admin/DocumentsEnAttente";
import TypesVehicule from "./pages/admin/TypesVehicule";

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
            </Route>
          </Route>

          {/* Transporteur : le dossier est accessible avant la validation, le reste exige un compte validé */}
          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/transporteur/dossier" element={<MonDossier />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} actif />}>
            <Route element={<AppLayout />}>
              <Route path="/transporteur" element={<TransporteurDashboard />} />
              <Route path="/transporteur/vehicules" element={<MesVehicules />} />
              <Route path="/transporteur/vehicules/nouveau" element={<VehiculeNouveau />} />
              <Route path="/transporteur/vehicules/:id" element={<VehiculeDetail />} />
            </Route>
          </Route>

          {/* Administrateur */}
          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<Transporteurs />} />
              <Route path="/admin/transporteurs/:id" element={<TransporteurDetail />} />
              <Route path="/admin/documents" element={<DocumentsEnAttente />} />
              <Route path="/admin/types-vehicule" element={<TypesVehicule />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
