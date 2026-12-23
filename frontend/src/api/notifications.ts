import { api } from "./client";
import type { Notification } from "../types";

export const notificationsApi = {
  lister: () => api.get<{ notifications: Notification[]; nonLues: number }>("/notifications").then((r) => r.data),
  nonLues: () => api.get<{ nonLues: number }>("/notifications/non-lues").then((r) => r.data.nonLues),
  marquerLue: (id: number) => api.patch(`/notifications/${id}/lue`),
  toutMarquerLu: () => api.patch("/notifications/tout-lu"),
};
