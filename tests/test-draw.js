import { genererTirage } from "../draw.js";

const conteneur = document.getElementById("resultats");

function afficherLigne(nom, reussi) {
  const p = document.createElement("p");
  p.className = "test-resultat";
  p.textContent = nom + " : " + (reussi ? "Test réussi" : "Test échoué");
  conteneur.appendChild(p);
}

function verifier(nom, condition) {
  afficherLigne(nom, condition === true);
}

function creerParticipant(id, prenom, nom, email) {
  return { id: id, prenom: prenom, nom: nom, email: email };
}

function test1ParticipantsSansCouple() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr")
  ];
  const resultat = genererTirage(participants, []);
  verifier("Test 1 - Trois participants sans couple : tirage valide", resultat.valide === true);
  if (resultat.valide) {
    verifier("Test 1 - Trois participants sans couple : bijection respectée", resultat.attributions.size === 3);
    verifier(
      "Test 1 - Trois participants sans couple : pas d'auto-attribution",
      participants.every((p) => resultat.attributions.get(p.id) !== p.id)
    );
  }
}

function test2QuatreParticipantsAvecCouple() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr"),
    creerParticipant("p4", "Gabriel", "Petit", "gabriel.petit@example.fr")
  ];
  const couples = [{ id: "c1", participantIds: ["p2", "p3"] }];
  const resultat = genererTirage(participants, couples);
  verifier("Test 2 - Quatre participants avec un couple : tirage valide", resultat.valide === true);
  if (resultat.valide) {
    verifier(
      "Test 2 - Quatre participants avec un couple : le couple ne se tire pas mutuellement",
      resultat.attributions.get("p2") !== "p3" && resultat.attributions.get("p3") !== "p2"
    );
  }
}

function test3SixParticipantsAvecDeuxCouples() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr"),
    creerParticipant("p4", "Gabriel", "Petit", "gabriel.petit@example.fr"),
    creerParticipant("p5", "Manon", "Roux", "manon.roux@example.fr"),
    creerParticipant("p6", "Lucas", "Moreau", "lucas.moreau@example.fr")
  ];
  const couples = [
    { id: "c1", participantIds: ["p1", "p2"] },
    { id: "c2", participantIds: ["p3", "p4"] }
  ];
  const resultat = genererTirage(participants, couples);
  verifier("Test 3 - Six participants avec deux couples : tirage valide", resultat.valide === true);
}

function test4CasImpossible() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr")
  ];
  const couples = [{ id: "c1", participantIds: ["p1", "p2"] }];
  const resultat = genererTirage(participants, couples);
  verifier("Test 4 - Cas impossible : aucun tirage possible", resultat.valide === false && resultat.raison === "impossible");
}

function test5Bijection() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr"),
    creerParticipant("p4", "Gabriel", "Petit", "gabriel.petit@example.fr")
  ];
  const resultat = genererTirage(participants, []);
  verifier("Test 5 - Vérification de la bijection : taille correcte", resultat.valide && resultat.attributions.size === 4);
}

function test6PasAutoAttribution() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr")
  ];
  const resultat = genererTirage(participants, []);
  let ok = resultat.valide;
  if (ok) {
    for (const p of participants) {
      if (resultat.attributions.get(p.id) === p.id) ok = false;
    }
  }
  verifier("Test 6 - Vérification de l'absence d'auto-attribution", ok);
}

function test7PasConjoint() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr")
  ];
  const couples = [{ id: "c1", participantIds: ["p1", "p2"] }];
  const resultat = genererTirage(participants, couples);
  let ok = true;
  if (resultat.valide) {
    if (resultat.attributions.get("p1") === "p2") ok = false;
    if (resultat.attributions.get("p2") === "p1") ok = false;
  }
  verifier("Test 7 - Vérification de l'absence d'attribution entre conjoints (les deux sens)", ok);
}

function test8TiragesDoubles() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr"),
    creerParticipant("p4", "Gabriel", "Petit", "gabriel.petit@example.fr"),
    creerParticipant("p5", "Manon", "Roux", "manon.roux@example.fr"),
    creerParticipant("p6", "Lucas", "Moreau", "lucas.moreau@example.fr")
  ];
  const r1 = genererTirage(participants, []);
  const r2 = genererTirage(participants, []);
  const different =
    r1.valide &&
    r2.valide &&
    JSON.stringify(Array.from(r1.attributions.entries())) !== JSON.stringify(Array.from(r2.attributions.entries()));
  verifier("Test 8 - Deux tirages successifs donnent des résultats différents", different);
}

function test9Repetitions() {
  const participants = [
    creerParticipant("p1", "Emma", "Martin", "emma.martin@example.fr"),
    creerParticipant("p2", "Louis", "Bernard", "louis.bernard@example.fr"),
    creerParticipant("p3", "Chloé", "Durand", "chloe.durand@example.fr"),
    creerParticipant("p4", "Gabriel", "Petit", "gabriel.petit@example.fr"),
    creerParticipant("p5", "Manon", "Roux", "manon.roux@example.fr"),
    creerParticipant("p6", "Lucas", "Moreau", "lucas.moreau@example.fr")
  ];
  const couples = [
    { id: "c1", participantIds: ["p1", "p2"] },
    { id: "c2", participantIds: ["p3", "p4"] }
  ];
  let ok = true;
  for (let i = 0; i < 200; i++) {
    const resultat = genererTirage(participants, couples);
    if (!resultat.valide) {
      ok = false;
      break;
    }
    if (resultat.attributions.size !== 6) ok = false;
    const recipients = new Set();
    for (const p of participants) {
      const destinataireId = resultat.attributions.get(p.id);
      if (destinataireId === undefined) ok = false;
      if (destinataireId === p.id) ok = false;
      if (recipients.has(destinataireId)) ok = false;
      recipients.add(destinataireId);
    }
  }
  verifier("Test 9 - Vérification de 200 tirages répétés sans violation", ok);
}

function lancerTests() {
  test1ParticipantsSansCouple();
  test2QuatreParticipantsAvecCouple();
  test3SixParticipantsAvecDeuxCouples();
  test4CasImpossible();
  test5Bijection();
  test6PasAutoAttribution();
  test7PasConjoint();
  test8TiragesDoubles();
  test9Repetitions();
}

document.addEventListener("DOMContentLoaded", lancerTests);
