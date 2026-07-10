import api from "./api";

export interface UserMini {
  id: number;
  email?: string;
  nom_complet?: string;
  role?: string;
}

export interface Message {
  id: number;
  expediteur: number | UserMini;
  destinataire: number | UserMini;
  expediteur_name?: string;
  destinataire_name?: string;
  contenu: string;
  site?: number | null;
  rectif?: number | null;
  lu: boolean;
  created_at: string;
}

export interface CreateMessagePayload {
  destinataire: number;
  contenu: string;
  site?: number | null;
  rectif?: number | null;
}

export const getMessages = () => {
  return api.get<Message[]>("/messages/");
};

export const sendMessage = (payload: CreateMessagePayload) => {
  return api.post<Message>("/messages/", payload);
};

export const markMessageAsRead = (id: number) => {
  return api.patch<Message>(`/messages/${id}/read/`);
};

export const getUsersForMessages = () => {
  return api.get<UserMini[]>("/users/");
};