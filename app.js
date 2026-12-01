import { genererTirage } from "./draw.js";
import { sendAssignmentEmail, DELAI_PAR_ENVOI_MS, estModeSimulation } from "./emailjs.js";

const state = {
  participants: [],
  couples: [],
  tirage: {
    statut: "aucun",
    attributions: null,
    emailsPrets: 0,
    statutsEnvoi: new Map()
  }
};

const VUES = ["participants", "tirage", "envoi", "fin"];
let editingId = null;
let participantSelectionneId = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function validerEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function escapeHtml(text) {
  return String(text === null || text === undefined ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function afficherVue(nom) {
  for (const vue of VUES) {
    const el = document.getElementById("vue-" + vue);
    if (el) {
      el.classList.toggle("cache", vue !== nom);
    }
  }
  if (nom === "participants") {
    requestAnimationFrame(dessinerCordelettes);
  }
  if (nom === "tirage") {
    majCompteurParticipants();
  }
}

function majBandeauSimulation() {
  const bandeau = document.getElementById("bandeau-simulation");
  if (bandeau) {
    bandeau.hidden = !estModeSimulation();
  }
}

// ---------------------------------------------------------------- Participants

function reinitialiserFormulaireParticipant() {
  document.getElementById("champ-prenom").value = "";
  document.getElementById("champ-nom").value = "";
  document.getElementById("champ-email").value = "";
  const bouton = document.getElementById("btn-ajouter-participant");
  if (bouton) bouton.textContent = "Ajouter";
  editingId = null;
}

function afficherMessageParticipants(texte, erreur) {
  const el = document.getElementById("message-participants");
  el.textContent = texte;
  el.hidden = false;
  el.classList.toggle("erreur", erreur);
}

function majListeParticipants() {
  const liste = document.getElementById("liste-participants");
  liste.innerHTML = "";
  if (state.participants.length === 0) {
    const vide = document.createElement("li");
    vide.className = "participant vide";
    vide.textContent = "Aucun participant pour le moment.";
    liste.appendChild(vide);
    requestAnimationFrame(dessinerCordelettes);
    return;
  }
  for (const p of state.participants) {
    const li = document.createElement("li");
    li.className = "participant" + (p.id === participantSelectionneId ? " selectionne" : "");
    li.dataset.participantId = p.id;
    li.innerHTML =
      '<span class="participant-nom">' +
      escapeHtml(p.prenom) +
      " " +
      escapeHtml(p.nom) +
      '</span><span class="participant-email">' +
      escapeHtml(p.email) +
      '</span><span class="actions"><button type="button" class="btn btn-tiny" data-action="modifier" data-id="' +
      p.id +
      '">Modifier</button><button type="button" class="btn btn-tiny" data-action="supprimer" data-id="' +
      p.id +
      '">Supprimer</button></span>';
    liste.appendChild(li);
  }
  requestAnimationFrame(dessinerCordelettes);
}

function majCompteurParticipants() {
  document.getElementById("compteur-participants").textContent = String(state.participants.length);
}

function invaliderTirage() {
  if (state.tirage.statut === "aucun") return;
  state.tirage = {
    statut: "aucun",
    attributions: null,
    emailsPrets: 0,
    statutsEnvoi: new Map()
  };
  const boutonEnvoi = document.getElementById("btn-continuer-tirage");
  if (boutonEnvoi) boutonEnvoi.hidden = true;
  const boutonTirage = document.getElementById("btn-lancer-tirage");
  if (boutonTirage) boutonTirage.hidden = false;
  const messageTirage = document.getElementById("message-tirage");
  if (messageTirage) messageTirage.hidden = true;
  const zoneDes = document.getElementById("zone-des");
  if (zoneDes) zoneDes.hidden = true;
  majListeStatutsEnvoi();
  majProgression(0, 0);
}

function demanderModificationParticipant(id) {
  const participant = state.participants.find((p) => p.id === id);
  if (!participant) return;
  editingId = id;
  document.getElementById("champ-prenom").value = participant.prenom;
  document.getElementById("champ-nom").value = participant.nom;
  document.getElementById("champ-email").value = participant.email;
  const bouton = document.getElementById("btn-ajouter-participant");
  if (bouton) bouton.textContent = "Enregistrer";
}

function ajouterOuModifierParticipant(event) {
  event.preventDefault();
  const prenom = document.getElementById("champ-prenom").value.trim();
  const nom = document.getElementById("champ-nom").value.trim();
  const email = document.getElementById("champ-email").value.trim();
  const message = document.getElementById("message-participants");
  message.hidden = true;

  if (!prenom) {
    afficherMessageParticipants("Le prénom est obligatoire.", true);
    return;
  }
  if (!nom) {
    afficherMessageParticipants("Le nom est obligatoire.", true);
    return;
  }
  if (!validerEmail(email)) {
    afficherMessageParticipants("Adresse e-mail invalide. Veuillez saisir une adresse valide.", true);
    return;
  }
  const emailNormalise = email.toLowerCase();
  const doublon = state.participants.find((p) => p.email.trim().toLowerCase() === emailNormalise);
  if (doublon && doublon.id !== editingId) {
    afficherMessageParticipants("Cette adresse e-mail est déjà utilisée par un participant.", true);
    return;
  }

  invaliderTirage();

  if (editingId) {
    const participant = state.participants.find((p) => p.id === editingId);
    if (participant) {
      participant.prenom = prenom;
      participant.nom = nom;
      participant.email = email;
    }
  } else {
    state.participants.push({ id: crypto.randomUUID(), prenom, nom, email });
  }

  reinitialiserFormulaireParticipant();
  majListeParticipants();
  majCompteurParticipants();
}

function supprimerParticipant(id) {
  invaliderTirage();
  state.participants = state.participants.filter((p) => p.id !== id);
  state.couples = state.couples.filter((c) => !(c.participantIds || []).includes(id));
  if (editingId === id) {
    reinitialiserFormulaireParticipant();
  }
  if (participantSelectionneId === id) participantSelectionneId = null;
  majListeParticipants();
  majCompteurParticipants();
}

// ------------------------------------------------------ Couples (cordelettes)

const COULEURS_CORDELETTES = [
  "#8A191D",
  "#AD864B",
  "#E1E0DF",
  "#325633",
  "#6E100F",
  "#c9b27e"
];

function couleurPourCouple(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return COULEURS_CORDELETTES[hash % COULEURS_CORDELETTES.length];
}

function gererClicParticipant(id) {
  if (participantSelectionneId === null) {
    participantSelectionneId = id;
    majListeParticipants();
    return;
  }
  if (participantSelectionneId === id) {
    participantSelectionneId = null;
    majListeParticipants();
    return;
  }
  const premier = participantSelectionneId;
  const dejaLie = state.couples.some((couple) => {
    const a = couple.participantIds[0];
    const b = couple.participantIds[1];
    return (a === premier && b === id) || (a === id && b === premier);
  });
  participantSelectionneId = null;
  if (dejaLie) {
    afficherMessageParticipants("Ces deux personnes sont déjà reliées.", true);
    majListeParticipants();
    return;
  }
  const p1 = state.participants.find((p) => p.id === premier);
  const p2 = state.participants.find((p) => p.id === id);
  if (!p1 || !p2) {
    majListeParticipants();
    return;
  }
  invaliderTirage();
  state.couples.push({ id: crypto.randomUUID(), participantIds: [premier, id] });
  majListeParticipants();
}

function supprimerLien(id) {
  invaliderTirage();
  state.couples = state.couples.filter((c) => c.id !== id);
  majListeParticipants();
}

function dessinerCordelettes() {
  const tableau = document.getElementById("tableau-participants");
  const svg = document.getElementById("svg-couples");
  if (!tableau || !svg) return;
  const rect = tableau.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  svg.setAttribute("viewBox", "0 0 " + rect.width + " " + rect.height);
  svg.innerHTML = "";
  const espace = "http://www.w3.org/2000/svg";

  for (const couple of state.couples) {
    const noeudA = tableau.querySelector('[data-participant-id="' + couple.participantIds[0] + '"]');
    const noeudB = tableau.querySelector('[data-participant-id="' + couple.participantIds[1] + '"]');
    if (!noeudA || !noeudB) continue;
    const a = noeudA.getBoundingClientRect();
    const b = noeudB.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - rect.left;
    const y1 = a.bottom - rect.top + 2;
    const x2 = b.left + b.width / 2 - rect.left;
    const y2 = b.bottom - rect.top + 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.hypot(dx, dy) || 1;
    const mou = Math.min(44, 26 + distance * 0.12);
    const d =
      "M " +
      x1 +
      " " +
      y1 +
      " C " +
      x1 +
      " " +
      (y1 + mou) +
      ", " +
      x2 +
      " " +
      (y2 + mou) +
      ", " +
      x2 +
      " " +
      y2;
    const couleur = couleurPourCouple(couple.id);

    const zoneClic = document.createElementNS(espace, "path");
    zoneClic.setAttribute("d", d);
    zoneClic.setAttribute("fill", "none");
    zoneClic.setAttribute("stroke", "transparent");
    zoneClic.setAttribute("stroke-width", "20");
    zoneClic.setAttribute("stroke-linecap", "round");
    zoneClic.setAttribute("class", "cordelette-hit");
    zoneClic.addEventListener("click", () => supprimerLien(couple.id));
    svg.appendChild(zoneClic);

    const ombre = document.createElementNS(espace, "path");
    ombre.setAttribute("d", d);
    ombre.setAttribute("fill", "none");
    ombre.setAttribute("stroke", "rgba(0, 0, 0, 0.28)");
    ombre.setAttribute("stroke-width", "7");
    ombre.setAttribute("stroke-linecap", "round");
    svg.appendChild(ombre);

    const corde = document.createElementNS(espace, "path");
    corde.setAttribute("d", d);
    corde.setAttribute("fill", "none");
    corde.setAttribute("stroke", couleur);
    corde.setAttribute("stroke-width", "5");
    corde.setAttribute("stroke-linecap", "round");
    corde.setAttribute("class", "cordelette");
    svg.appendChild(corde);

    const extremites = [
      [x1, y1],
      [x2, y2]
    ];
    for (const point of extremites) {
      const bout = document.createElementNS(espace, "circle");
      bout.setAttribute("cx", point[0]);
      bout.setAttribute("cy", point[1]);
      bout.setAttribute("r", "6");
      bout.setAttribute("fill", couleur);
      bout.setAttribute("stroke", "#fff");
      bout.setAttribute("stroke-width", "2");
      svg.appendChild(bout);
    }
  }
}

// -------------------------------------------------------------------- Tirage

function afficherMessageTirage(texte, erreur) {
  const el = document.getElementById("message-tirage");
  el.textContent = texte;
  el.hidden = false;
  el.classList.toggle("erreur", erreur);
}

const POSITIONS_PIPS = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [1, 3], [3, 1], [3, 3]],
  5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
  6: [[1, 1], [1, 3], [2, 1], [2, 3], [3, 1], [3, 3]]
};

function dessinerFaceDe(element, valeur) {
  element.innerHTML = "";
  const positions = POSITIONS_PIPS[valeur] || POSITIONS_PIPS[1];
  for (const position of positions) {
    const pip = document.createElement("span");
    pip.className = "pip";
    pip.style.gridRow = String(position[0]);
    pip.style.gridColumn = String(position[1]);
    element.appendChild(pip);
  }
  element.dataset.face = String(valeur);
}

async function animationDes() {
  const zone = document.getElementById("zone-des");
  if (!zone) return;
  zone.hidden = false;
  const des = [document.getElementById("de-1"), document.getElementById("de-2")];
  for (const de of des) {
    if (!de) continue;
    dessinerFaceDe(de, 1 + Math.floor(Math.random() * 6));
    de.classList.remove("roule");
    void de.offsetWidth;
    de.classList.add("roule");
  }
  await sleep(1200);
  for (const de of des) {
    if (de) de.classList.remove("roule");
  }
}

async function lancerTirage() {
  const message = document.getElementById("message-tirage");
  message.hidden = true;
  const boutonEnvoi = document.getElementById("btn-continuer-tirage");
  if (boutonEnvoi) boutonEnvoi.hidden = true;
  const boutonTirage = document.getElementById("btn-lancer-tirage");

  if (state.participants.length < 3) {
    afficherMessageTirage("Au moins 3 participants sont nécessaires pour lancer un tirage.", true);
    return;
  }

  const emails = state.participants.map((p) => p.email.trim().toLowerCase());
  const emailsValides = emails.every((e) => validerEmail(e));
  if (!emailsValides) {
    afficherMessageTirage("Une adresse e-mail est invalide. Veuillez corriger les participants.", true);
    return;
  }
  const emailsUniques = new Set(emails).size === emails.length;
  if (!emailsUniques) {
    afficherMessageTirage("Des adresses e-mail dupliquées ont été détectées. Veuillez corriger les participants.", true);
    return;
  }

  // Le temps que les dés roulent avant de révéler le résultat.
  if (boutonTirage) boutonTirage.hidden = true;
  await animationDes();

  const resultat = genererTirage(state.participants, state.couples);

  if (!resultat.valide) {
    if (resultat.raison === "impossible") {
      afficherMessageTirage("Impossible de réaliser le tirage avec ces contraintes.", true);
    } else {
      afficherMessageTirage("Le tirage n’est pas possible avec les informations actuelles.", true);
    }
    if (boutonTirage) boutonTirage.hidden = false;
    return;
  }

  state.tirage.statut = "reussi";
  state.tirage.attributions = resultat.attributions;
  state.tirage.emailsPrets = state.participants.length;
  state.tirage.statutsEnvoi = new Map(state.participants.map((p) => [p.id, "en_attente"]));

  const nb = state.tirage.emailsPrets;
  const mot = nb > 1 ? "sont" : "est";
  afficherMessageTirage(
    "Tirage réussi. " + nb + " e-mail" + (nb > 1 ? "s" : "") + " " + mot + " prêts à être envoyés."
  );
  if (boutonEnvoi) boutonEnvoi.hidden = false;
}

// -------------------------------------------------------------------- Envoi

function afficherMessageEnvoi(texte, erreur) {
  const el = document.getElementById("message-envoi");
  if (!el) return;
  el.textContent = texte;
  el.hidden = false;
  el.classList.toggle("erreur", erreur);
}

function majProgression(envoyes, total) {
  const barre = document.getElementById("barre-progression");
  const texte = document.getElementById("texte-progression");
  const pourcentage = total > 0 ? Math.round((envoyes / total) * 100) : 0;
  if (barre) barre.style.width = pourcentage + "%";
  if (texte) {
    texte.textContent = envoyes + "/" + total + " e-mail" + (total > 1 ? "s" : "") + " envoyé" + (envoyes > 1 ? "s" : "");
  }
}

function libelleStatut(statut) {
  switch (statut) {
    case "envoye":
      return "Envoyé";
    case "echec":
      return "Échec";
    case "a_renvoyer":
      return "À renvoyer";
    case "en_attente":
    default:
      return "En attente";
  }
}

function majListeStatutsEnvoi() {
  const liste = document.getElementById("liste-statuts-envoi");
  liste.innerHTML = "";
  if (state.tirage.statutsEnvoi.size === 0) {
    const vide = document.createElement("li");
    vide.className = "participant vide";
    vide.textContent = "Aucun e-mail en attente.";
    liste.appendChild(vide);
    return;
  }
  for (const p of state.participants) {
    const statut = state.tirage.statutsEnvoi.get(p.id) || "en_attente";
    const li = document.createElement("li");
    li.className = "participant";
    li.innerHTML =
      '<span class="participant-info">' +
      escapeHtml(p.prenom) +
      " " +
      escapeHtml(p.nom) +
      " : <strong>" +
      libelleStatut(statut) +
      "</strong></span>";
    liste.appendChild(li);
  }
}

async function envoyerEmaux() {
  const participants = state.participants;
  const total = participants.length;
  const attributions = state.tirage.attributions;
  state.tirage.statut = "envoi_en_cours";
  const messageEnvoi = document.getElementById("message-envoi");
  if (messageEnvoi) messageEnvoi.hidden = true;

  let envoyes = 0;
  for (const participant of participants) {
    state.tirage.statutsEnvoi.set(participant.id, "en_attente");
    majListeStatutsEnvoi();

    const destinataireId = attributions ? attributions.get(participant.id) : null;
    const destinataire = state.participants.find((p) => p.id === destinataireId) || null;

    const resultat = await sendAssignmentEmail(participant, destinataire);
    state.tirage.statutsEnvoi.set(participant.id, resultat.statut);
    envoyes += 1;
    majProgression(envoyes, total);
    if (envoyes < total) {
      await sleep(DELAI_PAR_ENVOI_MS);
    }
  }

  const tousEnvoyes = state.participants.every((p) => state.tirage.statutsEnvoi.get(p.id) === "envoye");
  if (tousEnvoyes) {
    state.tirage.statut = "envoi_termine";
    document.getElementById("message-fin").textContent = "Tous les e-mails ont été envoyés.";
    afficherVue("fin");
    lancerConfettis();
  } else {
    const echecs = state.participants.filter(
      (p) => state.tirage.statutsEnvoi.get(p.id) !== "envoye"
    ).length;
    afficherMessageEnvoi(
      echecs +
        " e-mail" +
        (echecs > 1 ? "s" : "") +
        " n’" +
        (echecs > 1 ? "ont" : "a") +
        " pas pu être envoyé" +
        (echecs > 1 ? "s" : "") +
        ". Vérifiez la configuration EmailJS puis cliquez sur « Renvoyer uniquement les échecs ».",
      true
    );
  }
}

async function demanderEtEnvoyer() {
  const nb = state.tirage.emailsPrets;
  if (nb < 1) {
    return;
  }
  const confirme = window.confirm("Confirmez-vous l’envoi des " + nb + " e-mails ?");
  if (!confirme) {
    return;
  }
  await envoyerEmaux();
}

async function renvoyerEchecs() {
  const echecs = state.participants.filter((p) => {
    const statut = state.tirage.statutsEnvoi.get(p.id);
    return statut === "echec" || statut === "a_renvoyer";
  });
  if (echecs.length === 0) {
    return;
  }
  for (const participant of echecs) {
    const destinataireId = state.tirage.attributions ? state.tirage.attributions.get(participant.id) : null;
    const destinataire = state.participants.find((p) => p.id === destinataireId) || null;
    const resultat = await sendAssignmentEmail(participant, destinataire);
    state.tirage.statutsEnvoi.set(participant.id, resultat.statut);
    majListeStatutsEnvoi();
    await sleep(DELAI_PAR_ENVOI_MS);
  }
}

// ----------------------------------------------------------------------- Fin

function confirmerEffacementTirage() {
  const confirme = window.confirm("Effacer définitivement le tirage ? Cette action est irréversible.");
  if (!confirme) {
    return;
  }
  state.tirage = {
    statut: "aucun",
    attributions: null,
    emailsPrets: 0,
    statutsEnvoi: new Map()
  };
  const boutonTirage = document.getElementById("btn-lancer-tirage");
  if (boutonTirage) boutonTirage.hidden = false;
  const boutonEnvoi = document.getElementById("btn-continuer-tirage");
  if (boutonEnvoi) boutonEnvoi.hidden = true;
  const zoneDes = document.getElementById("zone-des");
  if (zoneDes) zoneDes.hidden = true;
  afficherVue("participants");
}

// ------------------------------------------------------------------ Festif

function demarrerNeige() {
  const conteneur = document.createElement("div");
  conteneur.id = "neige";
  document.body.appendChild(conteneur);
  const nombreDeFlocon = 40;
  for (let i = 0; i < nombreDeFlocon; i++) {
    const flocon = document.createElement("div");
    flocon.className = "flocon";
    flocon.style.left = Math.random() * 100 + "%";
    flocon.style.width = (4 + Math.random() * 6).toFixed(1) + "px";
    flocon.style.height = flocon.style.width;
    flocon.style.opacity = (0.4 + Math.random() * 0.6).toFixed(2);
    flocon.style.animationDuration = (6 + Math.random() * 8).toFixed(2) + "s";
    flocon.style.animationDelay = (Math.random() * 10).toFixed(2) + "s";
    conteneur.appendChild(flocon);
  }
}

function demarrerEtoiles() {
  const conteneur = document.createElement("div");
  conteneur.id = "etoiles";
  document.body.appendChild(conteneur);
  const nombre = 30;
  for (let i = 0; i < nombre; i++) {
    const etoile = document.createElement("div");
    etoile.className = "etoile";
    etoile.style.left = Math.random() * 100 + "%";
    etoile.style.top = Math.random() * 100 + "%";
    etoile.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
    etoile.style.opacity = (0.4 + Math.random() * 0.6).toFixed(2);
    conteneur.appendChild(etoile);
  }
}

function lancerConfettis() {
  let conteneur = document.getElementById("confettis");
  if (conteneur) {
    conteneur.innerHTML = "";
  } else {
    conteneur = document.createElement("div");
    conteneur.id = "confettis";
    document.body.appendChild(conteneur);
  }
  const couleurs = ["#8A191D", "#325633", "#AD864B", "#E1E0DF", "#6E100F"];
  const nombre = 160;

  // Dimensions de la fenêtre (valeurs de repli si indisponibles).
  const largeur =
    window.innerWidth ||
    (document.documentElement && document.documentElement.clientWidth) ||
    1200;
  const hauteur =
    window.innerHeight ||
    (document.documentElement && document.documentElement.clientHeight) ||
    800;

  for (let i = 0; i < nombre; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";

    // Alternance : canon de gauche puis canon de droite.
    const depuisLaGauche = i % 2 === 0;
    const taille = 6 + Math.random() * 8;
    piece.style.width = taille.toFixed(1) + "px";
    piece.style.height = (taille * (0.8 + Math.random() * 0.9)).toFixed(1) + "px";
    piece.style.background = couleurs[Math.floor(Math.random() * couleurs.length)];

    // Trajectoire parabolique réelle (x linéaire, y soumis à la gravité).
    const xDepart = depuisLaGauche ? -12 : largeur + 12;
    const portee = (0.35 + Math.random() * 0.55) * largeur;
    const xArrivee = xDepart + (depuisLaGauche ? portee : -portee);
    const yDepart = hauteur + 24;
    const ySommet = hauteur * (0.1 + Math.random() * 0.32);
    const duree = 2.8 + Math.random() * 1.4;
    const tempsSommet = duree * (0.3 + Math.random() * 0.12);

    const distanceMontee = yDepart - ySommet;
    const gravite = (2 * distanceMontee) / (tempsSommet * tempsSommet);
    const vitesseVerticale = -gravite * tempsSommet;
    const vitesseHorizontale = (xArrivee - xDepart) / duree;
    const rotation = (Math.random() < 0.5 ? 1 : -1) * (360 + Math.random() * 900);
    const delai = Math.random() * 0.4;

    const images = [];
    const etapes = 24;
    for (let pas = 0; pas <= etapes; pas++) {
      const t = (pas / etapes) * duree;
      const x = xDepart + vitesseHorizontale * t;
      const y = yDepart + vitesseVerticale * t + 0.5 * gravite * t * t;
      const angle = rotation * (t / duree);
      images.push({
        offset: pas / etapes,
        transform:
          "translate3d(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px, 0) rotate(" + angle.toFixed(1) + "deg)"
      });
    }

    piece.style.transform = images[0].transform;
    conteneur.appendChild(piece);

    if (typeof piece.animate === "function") {
      piece.animate(images, {
        duration: duree * 1000,
        delay: delai * 1000,
        easing: "linear",
        fill: "both"
      });
    }
  }
}

// --------------------------------------------------------------------- Init

function init() {
  document.getElementById("btn-continuer-participants").addEventListener("click", () => afficherVue("tirage"));
  document.getElementById("btn-continuer-tirage").addEventListener("click", () => {
    majProgression(0, state.tirage.emailsPrets);
    majListeStatutsEnvoi();
    afficherVue("envoi");
  });
  document.getElementById("btn-retour-tirage").addEventListener("click", () => afficherVue("participants"));
  document.getElementById("btn-retour-envoi").addEventListener("click", () => afficherVue("tirage"));
  document.getElementById("btn-retour-fin").addEventListener("click", () => afficherVue("envoi"));

  const formulaire = document.getElementById("formulaire-participant");
  formulaire.addEventListener("submit", ajouterOuModifierParticipant);
  document.getElementById("btn-lancer-tirage").addEventListener("click", lancerTirage);
  document.getElementById("btn-envoyer").addEventListener("click", demanderEtEnvoyer);
  document.getElementById("btn-renvoyer-echecs").addEventListener("click", renvoyerEchecs);
  document.getElementById("btn-effacer-tirage").addEventListener("click", confirmerEffacementTirage);

  document.getElementById("liste-participants").addEventListener("click", (event) => {
    const bouton = event.target.closest("button");
    if (bouton) {
      const id = bouton.dataset.id;
      const action = bouton.dataset.action;
      if (action === "modifier") demanderModificationParticipant(id);
      if (action === "supprimer") supprimerParticipant(id);
      return;
    }
    const noeud = event.target.closest("[data-participant-id]");
    if (!noeud) return;
    gererClicParticipant(noeud.dataset.participantId);
  });

  window.addEventListener("resize", () => {
    requestAnimationFrame(dessinerCordelettes);
  });

  majBandeauSimulation();
  demarrerEtoiles();
  demarrerNeige();
  majListeParticipants();
  majListeStatutsEnvoi();
  afficherVue("participants");
}

init();
