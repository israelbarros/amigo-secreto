import { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY } from "./config.js";

export const DELAI_PAR_ENVOI_MS = 1500;

export function estModeSimulation() {
  const nonConfigure =
    !EMAILJS_PUBLIC_KEY ||
    !EMAILJS_SERVICE_ID ||
    !EMAILJS_TEMPLATE_ID ||
    EMAILJS_PUBLIC_KEY === "VOTRE_CLE_PUBLIQUE";
  return nonConfigure;
}

function obtenirClientEmailJS() {
  const client = typeof window !== "undefined" ? window.emailjs : null;
  if (client && typeof client.send === "function") {
    return client;
  }
  return null;
}

export async function sendAssignmentEmail(participant, destinataire) {
  if (estModeSimulation()) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { statut: "envoye" };
  }

  const client = obtenirClientEmailJS();
  if (!client) {
    return { statut: "echec" };
  }

  try {
    await client.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      {
        prenom_donneur: participant.prenom,
        email_destinataire: participant.email,
        prenom_destinataire: destinataire ? destinataire.prenom : "",
        nom_destinataire: destinataire ? destinataire.nom : ""
      },
      { publicKey: EMAILJS_PUBLIC_KEY }
    );
    return { statut: "envoye" };
  } catch (erreur) {
    return { statut: "echec" };
  }
}
