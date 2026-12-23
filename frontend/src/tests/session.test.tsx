import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { api, setSession } from "../api/client";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { ProtectedRoute } from "../auth/ProtectedRoute";
import type { AuthResponse, Role } from "../types";
import { simulerApi } from "./faussesReponses";

const session = (id: number, role: Role, nom: string) =>
  ({ token: `jeton-${id}`, message: null, utilisateur: { id, role, prenom: "Test", nom, statut: "ACTIF" } }) as AuthResponse;
const CLIENT = session(3, "CLIENT", "Client");
const TRANSPORTEUR = session(7, "TRANSPORTEUR", "Transporteur");
let cookie: AuthResponse | null;

/** Faux canal entre onglets : garde les messages envoyés et permet d'en recevoir. */
let recevoir: (m: unknown) => void;
const envoyes: unknown[] = [];
class FauxCanal {
  set onmessage(f: (e: { data: unknown }) => void) { recevoir = (data) => f({ data }); }
  postMessage(m: unknown) { envoyes.push(m); }
  close() {}
}

function Espace() {
  const { utilisateur, compteChange, deconnexion } = useAuth();
  return <p>{utilisateur!.role} {utilisateur!.nom} {compteChange ? "AVIS" : ""}<button onClick={deconnexion}>Quitter</button></p>;
}

async function ouvrirOnglet() {
  render(
    <MemoryRouter initialEntries={["/client"]}>
      <AuthProvider>
        <Routes>
          <Route path="/connexion" element={<p>Page de connexion</p>} />
          <Route element={<ProtectedRoute roles={["CLIENT"]} />}><Route path="/client" element={<Espace />} /></Route>
          <Route element={<ProtectedRoute roles={["TRANSPORTEUR"]} />}><Route path="/transporteur" element={<Espace />} /></Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>);
  await screen.findByText(/CLIENT Client/);
}

beforeEach(() => {
  setSession(null);
  envoyes.length = 0;
  cookie = CLIENT;
  vi.stubGlobal("BroadcastChannel", FauxCanal);
});

it("un autre compte au renouvellement : l'espace change et l'ancienne requête n'est pas rejouée", async () => {
  const appels = simulerApi(({ url, jeton }) => {
    if (url === "/auth/refresh") return cookie ? { data: cookie } : { status: 401 };
    return jeton === "Bearer jeton-3" && cookie === CLIENT ? { data: "ok" } : { status: 401 };
  });
  await ouvrirOnglet();
  cookie = TRANSPORTEUR; // connexion transporteur dans un autre onglet
  await act(async () => { await expect(api.post("/client/annonces", {})).rejects.toThrow(); });
  expect(await screen.findByText(/TRANSPORTEUR Transporteur AVIS/)).toBeTruthy();
  expect(appels.filter((a) => a.url === "/client/annonces")).toHaveLength(1);
});

it("un jeton expiré du même compte est renouvelé et la requête rejouée", async () => {
  let premier = true;
  simulerApi(({ url }) => {
    if (url === "/auth/refresh") return { data: cookie };
    if (premier) { premier = false; return { status: 401 }; }
    return { data: "ok" };
  });
  await ouvrirOnglet();
  await act(async () => { expect((await api.get("/client/annonces")).data).toBe("ok"); });
  expect(screen.getByText(/CLIENT Client/).textContent).not.toContain("AVIS");
});

it("la connexion d'un autre compte dans un autre onglet est prise en compte tout de suite", async () => {
  simulerApi(() => ({ data: cookie }));
  await ouvrirOnglet();
  cookie = TRANSPORTEUR;
  await act(async () => recevoir({ type: "connexion", utilisateurId: 7 }));
  expect(await screen.findByText(/TRANSPORTEUR Transporteur AVIS/)).toBeTruthy();
});

it("la déconnexion est partagée entre les onglets", async () => {
  simulerApi(({ url }) => (url === "/auth/refresh" ? { data: cookie } : {}));
  await ouvrirOnglet();
  await act(async () => recevoir({ type: "deconnexion" }));
  await waitFor(() => expect(screen.getByText("Page de connexion")).toBeTruthy());
  expect(envoyes).toEqual([]);
});

it("se déconnecter prévient les autres onglets", async () => {
  simulerApi(({ url }) => (url === "/auth/refresh" ? { data: cookie } : {}));
  await ouvrirOnglet();
  await act(async () => screen.getByText("Quitter").click());
  expect(envoyes).toEqual([{ type: "deconnexion" }]);
});
