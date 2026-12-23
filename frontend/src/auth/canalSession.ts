/** Connexions et déconnexions annoncées aux autres onglets du navigateur (ils partagent le même cookie de session). */
export type MessageSession = { type: "connexion"; utilisateurId: number } | { type: "deconnexion" };

const NOM = "transigo-session";

export function ecouterSession(recevoir: (m: MessageSession) => void): { envoyer: (m: MessageSession) => void; fermer: () => void } {
  if (typeof BroadcastChannel === "undefined") return { envoyer: () => undefined, fermer: () => undefined };
  const canal = new BroadcastChannel(NOM);
  canal.onmessage = (e: MessageEvent<MessageSession>) => recevoir(e.data);
  return { envoyer: (m) => canal.postMessage(m), fermer: () => canal.close() };
}
