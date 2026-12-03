import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute, RedirectionAccueil } from "./auth/ProtectedRoute";
import { AppLayout } from "./components/AppLayout";
import Connexion from "./pages/Connexion";
import Inscription from "./pages/Inscription";
import ClientDashboard from "./pages/ClientDashboard";
import TransporteurDashboard from "./pages/TransporteurDashboard";
import AdminDashboard from "./pages/AdminDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Inscription />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<RedirectionAccueil />} />
          </Route>

          <Route element={<ProtectedRoute roles={["CLIENT"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/client" element={<ClientDashboard />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/transporteur" element={<TransporteurDashboard />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
