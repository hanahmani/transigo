import { api } from "./client";
import type { Notification } from "../types";

/** Événement envoyé après une lecture : la cloche et la page se mettent à jour ensemble (detail : id, ou null pour toutes). */
export const NOTIFICATIONS_LUES = "transigo:notifications-lues";
const annoncerLecture = (id: number | null) => window.dispatchEvent(new CustomEvent(NOTIFICATIONS_LUES, { detail: id }));

export const notificationsApi = {
  lister: () => api.get<{ notifications: Notification[]; nonLues: number }>("/notifications").then((r) => r.data),
  nonLues: () => api.get<{ nonLues: number }>("/notifications/non-lues").then((r) => r.data.nonLues),
  marquerLue: (id: number) => api.patch(`/notifications/${id}/lue`).then(() => annoncerLecture(id)),
  toutMarquerLu: () => api.patch("/notifications/tout-lu").then(() => annoncerLecture(null)),
};
