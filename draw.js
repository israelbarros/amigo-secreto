// draw.js

function construireConjoints(couples) {
  const conjoints = new Map();
  for (const couple of couples) {
    if (!couple || !Array.isArray(couple.participantIds) || couple.participantIds.length !== 2) {
      continue;
    }
    const idA = couple.participantIds[0];
    const idB = couple.participantIds[1];
    if (!conjoints.has(idA)) conjoints.set(idA, []);
    if (!conjoints.get(idA).includes(idB)) conjoints.get(idA).push(idB);
    if (!conjoints.has(idB)) conjoints.set(idB, []);
    if (!conjoints.get(idB).includes(idA)) conjoints.get(idB).push(idA);
  }
  return conjoints;
}

function destinatairesAutorises(participant, participants, conjoints) {
  const conjointsIds = conjoints.get(participant.id) || [];
  const autorises = [];
  for (const p of participants) {
    if (p.id === participant.id) continue;
    if (conjointsIds.includes(p.id)) continue;
    autorises.push(p.id);
  }
  return autorises;
}

function fisherYates(ids) {
  const tableau = [...ids];
  for (let i = tableau.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const valeurTemp = tableau[i];
    tableau[i] = tableau[j];
    tableau[j] = valeurTemp;
  }
  return tableau;
}

function attributionEstValide(attribution, participants, conjoints) {
  const recipients = new Set();
  for (const participant of participants) {
    const destinataireId = attribution.get(participant.id);
    if (destinataireId === undefined) return false;
    if (destinataireId === participant.id) return false;
    const conjointsIds = conjoints.get(participant.id) || [];
    if (conjointsIds.includes(destinataireId)) return false;
    if (recipients.has(destinataireId)) return false;
    recipients.add(destinataireId);
  }
  return recipients.size === participants.length;
}

export function genererTirage(participants, couples) {
  // 1. Validation des préconditions.
  if (!Array.isArray(participants) || participants.length === 0) {
    return { valide: false, raison: "preconditions" };
  }
  const ids = participants.map((p) => p.id);
  if (ids.length !== new Set(ids).size) {
    return { valide: false, raison: "preconditions" };
  }
  const emails = participants.map((p) => String(p.email || "").trim().toLowerCase());
  const emailsValides = emails.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (!emailsValides) {
    return { valide: false, raison: "preconditions" };
  }
  if (new Set(emails).size !== emails.length) {
    return { valide: false, raison: "preconditions" };
  }
  for (const p of participants) {
    if (!p.prenom || !p.nom) {
      return { valide: false, raison: "preconditions" };
    }
  }
  for (const couple of couples) {
    if (!couple || !Array.isArray(couple.participantIds) || couple.participantIds.length !== 2) {
      return { valide: false, raison: "preconditions" };
    }
    if (couple.participantIds[0] === couple.participantIds[1]) {
      return { valide: false, raison: "preconditions" };
    }
  }

  const conjoints = construireConjoints(couples);

  // 2. Vérification de faisabilité avant toute tentative.
  for (const participant of participants) {
    const autorises = destinatairesAutorises(participant, participants, conjoints);
    if (autorises.length === 0) {
      return { valide: false, raison: "impossible" };
    }
  }

  // 3 à 5. Tentatives de permutations Fisher-Yates + validation complète.
  const idsTries = participants.map((p) => p.id);
  for (let tentative = 0; tentative < 1000; tentative++) {
    const ordre = fisherYates(idsTries);
    const attribution = new Map();
    for (let i = 0; i < idsTries.length; i++) {
      attribution.set(idsTries[i], ordre[i]);
    }
    if (attributionEstValide(attribution, participants, conjoints)) {
      return { valide: true, attributions: attribution };
    }
  }

  // 8. Aucune solution trouvée.
  return { valide: false, raison: "impossible" };
}
