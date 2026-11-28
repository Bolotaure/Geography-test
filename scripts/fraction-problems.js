// Fraction word problems (in French) for Wizard's Quiz Academy.
// Every number is drawn from a seeded generator and every answer is
// computed here, so a question can never carry a wrong answer.
// Run directly to write ../fractions-fr.js.
"use strict";

const fs = require("fs");
const path = require("path");

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = rng(20261128);
const pick = arr => arr[Math.floor(R() * arr.length)];
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Proper fractions a/b already in lowest terms.
// minA = 2 when the fraction is the subject of a plural verb ("Les 3/4 sont ...").
function frac(dens, minA = 1) {
  for (;;) {
    const b = pick(dens);
    if (b - 1 < minA) continue;
    const a = int(minA, b - 1);
    if (gcd(a, b) === 1) return [a, b];
  }
}
const F = ([a, b]) => `${a}/${b}`;
// French number formatting: 1 200 (narrow no-break space).
const N = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const of = (n, [a, b]) => { if ((n * a) % b) throw new Error("not whole"); return (n * a) / b; };
const multipleOf = (b, lo, hi) => { const k = int(Math.ceil(lo / b), Math.floor(hi / b)); return k * b; };

const NAMES = ["Léa", "Hugo", "Inès", "Nathan", "Chloé", "Malik", "Zoé", "Théo", "Jade", "Adam", "Lina", "Noah", "Sami", "Emma", "Yanis", "Rose", "Lucas", "Maya", "Élias", "Nour"];
const ASTRO = ["la commandante Vega", "le capitaine Orion", "l'astronaute Mira", "l'ingénieur Kepler", "la pilote Nova", "le docteur Sirius"];
const MONTHS30 = ["avril", "juin", "septembre", "novembre"];
const two = () => { const a = pick(NAMES); let b = pick(NAMES); while (b === a) b = pick(NAMES); return [a, b]; };

// Each template returns { story, prompt, answer, unit, wrongs, steps, space }.
const T = {
  // ---------- Apprentice ----------
  partOf() {
    const c = pick([
      { s: (n, f) => `Une classe compte ${N(n)} élèves. Les ${f} d'entre eux mangent à la cantine.`, q: "Combien d'élèves mangent à la cantine ?", u: "élèves", lo: 12, hi: 36 },
      { s: (n, f) => `La station spatiale Hélios porte ${N(n)} panneaux solaires. Les ${f} sont tournés vers le Soleil.`, q: "Combien de panneaux sont tournés vers le Soleil ?", u: "panneaux", lo: 24, hi: 120, space: true },
      { s: (n, f) => `Un robot a roulé ${N(n)} km sur Mars. Les ${f} de ce trajet étaient au fond d'un cratère.`, q: "Combien de kilomètres a-t-il roulé dans le cratère ?", u: "km", lo: 20, hi: 90, space: true },
      { s: (n, f) => `Une bibliothèque possède ${N(n)} livres. Les ${f} sont des bandes dessinées.`, q: "Combien de bandes dessinées possède-t-elle ?", u: "livres", lo: 60, hi: 480 },
      { s: (n, f) => `Le réservoir d'une fusée contient ${N(n)} litres de carburant. Les ${f} sont brûlés pendant le décollage.`, q: "Combien de litres sont brûlés au décollage ?", u: "litres", lo: 600, hi: 3600, space: true },
      { s: (n, f) => `Une boulangerie a préparé ${N(n)} croissants. Les ${f} ont été vendus avant midi.`, q: "Combien de croissants ont été vendus avant midi ?", u: "croissants", lo: 40, hi: 180 },
    ]);
    const f = frac([3, 4, 5, 6, 8, 10], 2); const n = multipleOf(f[1], c.lo, c.hi); const ans = of(n, f);
    return { story: c.s(n, F(f)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
      wrongs: [n / f[1], n - ans, n * f[0], ans + f[1]],
      steps: [`Les ${F(f)} de ${N(n)} : ${N(n)} ÷ ${f[1]} × ${f[0]} = ${N(ans)}.`] };
  },
  whatsLeft() {
    const name = pick(NAMES);
    const c = pick([
      { s: (n, f) => `${name} a ${N(n)} billes. ${name} en donne les ${f} à ses amis.`, q: `Combien de billes reste-t-il à ${name} ?`, u: "billes", lo: 20, hi: 90 },
      { s: (n, f) => `Un vaisseau emporte ${N(n)} kg de nourriture. L'équipage en mange les ${f} pendant le voyage.`, q: "Combien de kilogrammes reste-t-il à l'arrivée ?", u: "kg", lo: 60, hi: 360, space: true },
      { s: (n, f) => `Une astronaute doit mener ${N(n)} expériences à bord de la station. Elle en a déjà terminé les ${f}.`, q: "Combien d'expériences lui reste-t-il à faire ?", u: "expériences", lo: 12, hi: 60, space: true },
      { s: (n, f) => `Un pot contient ${N(n)} bonbons. Les ${f} ont été mangés pendant la fête.`, q: "Combien de bonbons reste-t-il dans le pot ?", u: "bonbons", lo: 24, hi: 120 },
      { s: (n, f) => `Un randonneur doit parcourir ${N(n)} km. Il a déjà marché les ${f} du chemin.`, q: "Combien de kilomètres lui reste-t-il ?", u: "km", lo: 12, hi: 48 },
    ]);
    const f = frac([3, 4, 5, 6, 8], 2); const n = multipleOf(f[1], c.lo, c.hi); const part = of(n, f); const ans = n - part;
    return { story: c.s(n, F(f)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
      wrongs: [part, n / f[1], n - f[0], ans + n / f[1]],
      steps: [`Les ${F(f)} de ${N(n)} : ${N(n)} ÷ ${f[1]} × ${f[0]} = ${N(part)}.`, `Il reste ${N(n)} − ${N(part)} = ${N(ans)}.`] };
  },
  wholeFromPart() {
    const name = pick(NAMES);
    const c = pick([
      { s: (p, f) => `${name} a lu les ${f} de son roman, soit ${N(p)} pages.`, q: "Combien de pages compte le roman ?", u: "pages" },
      { s: (p, f) => `Les ${f} des satellites d'une constellation sont déjà en orbite, soit ${N(p)} satellites.`, q: "Combien de satellites compte la constellation ?", u: "satellites", space: true },
      { s: (p, f) => `Une sonde a parcouru les ${f} de la distance jusqu'à un astéroïde, soit ${N(p)} millions de km.`, q: "Quelle est la distance totale, en millions de km ?", u: "millions de km", space: true },
      { s: (p, f) => `Les ${f} des élèves d'une école font partie d'un club de sport, soit ${N(p)} élèves.`, q: "Combien d'élèves compte l'école ?", u: "élèves" },
      { s: (p, f) => `${name} a déjà économisé ${N(p)} $, ce qui représente les ${f} du prix d'un vélo.`, q: "Combien coûte le vélo ?", u: "$" },
    ]);
    const f = frac([3, 4, 5, 6, 8], 2); const total = multipleOf(f[1], 30, 400); const p = of(total, f);
    return { story: c.s(p, F(f)), prompt: c.q, answer: total, unit: c.u, space: c.space,
      wrongs: [p * f[1], (p / f[0]), p + total / f[1], Math.round((p * f[0]) / f[1])],
      steps: [`Les ${F(f)} valent ${N(p)}, donc 1/${f[1]} vaut ${N(p)} ÷ ${f[0]} = ${N(p / f[0])}.`, `Le tout vaut ${N(p / f[0])} × ${f[1]} = ${N(total)}.`] };
  },
  ratePart() {
    const name = pick(NAMES); const m = pick(MONTHS30);
    const c = pick([
      { s: (r, f) => `${name} gagne ${N(r)} $ par jour en promenant des chiens. En ${m} (30 jours), ${name} travaille les ${f} des jours.`, q: `Combien d'argent gagne ${name} en ${m} ?`, u: "$", r: [12, 45] },
      { s: (r, f) => `Un télescope spatial prend ${N(r)} photos par nuit. En ${m} (30 nuits), il observe le ciel pendant les ${f} des nuits.`, q: `Combien de photos prend-il en ${m} ?`, u: "photos", r: [20, 90], space: true },
      { s: (r, f) => `Une imprimante 3D de la base lunaire fabrique ${N(r)} pièces par jour. En ${m} (30 jours), elle fonctionne les ${f} des jours.`, q: `Combien de pièces fabrique-t-elle en ${m} ?`, u: "pièces", r: [6, 30], space: true },
    ]);
    const f = frac([2, 3, 5, 6, 10]); const r = int(c.r[0], c.r[1]); const days = of(30, f); const ans = r * days;
    return { story: c.s(r, F(f)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
      wrongs: [r * 30, r * f[0], ans + r, r * (30 - days)],
      steps: [`Les ${F(f)} de 30 jours : 30 ÷ ${f[1]} × ${f[0]} = ${days} jours.`, `${days} × ${N(r)} = ${N(ans)}.`] };
  },

  // ---------- Scholar ----------
  restOfRest() {
    const name = pick(NAMES);
    const c = pick([
      { s: (n, f1, f2) => `${name} a ${N(n)} $. ${name} dépense les ${f1} pour un jeu, puis les ${f2} de ce qui reste pour un livre.`, q: `Combien d'argent reste-t-il à ${name} ?`, u: "$" },
      { s: (n, f1, f2) => `Une fusée emporte ${N(n)} litres d'eau. L'équipage en utilise les ${f1} pendant l'aller, puis les ${f2} de ce qui reste sur la Lune.`, q: "Combien de litres reste-t-il pour le retour ?", u: "litres", space: true },
      { s: (n, f1, f2) => `Un fermier récolte ${N(n)} kg de pommes. Il vend les ${f1} au marché, puis fait de la compote avec les ${f2} du reste.`, q: "Combien de kilogrammes de pommes lui reste-t-il ?", u: "kg" },
      { s: (n, f1, f2) => `Une base sur Mars produit ${N(n)} kg d'oxygène. Les ${f1} servent à respirer, puis on met en réserve les ${f2} de ce qui reste.`, q: "Combien de kilogrammes d'oxygène ne sont pas encore utilisés ?", u: "kg", space: true },
    ]);
    for (;;) {
      const f1 = frac([3, 4, 5], 2); const f2 = frac([2, 3, 4, 5]);
      const n = multipleOf(f1[1] * f2[1], 60, 900); const s1 = of(n, f1); const r1 = n - s1;
      if (r1 % f2[1]) continue; const s2 = of(r1, f2); const ans = r1 - s2;
      const wrongTotal = n - s1 - (n * f2[0]) / f2[1];
      return { story: c.s(n, F(f1), F(f2)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
        wrongs: [r1, s2, wrongTotal, s1],
        steps: [`Les ${F(f1)} de ${N(n)} = ${N(s1)}. Il reste ${N(n)} − ${N(s1)} = ${N(r1)}.`, `Les ${F(f2)} de ${N(r1)} = ${N(s2)}. Il reste ${N(r1)} − ${N(s2)} = ${N(ans)}.`] };
    }
  },
  twoPrices() {
    const c = pick([
      { s: (n, f, p1, p2) => `Une salle de concert compte ${N(n)} places. Les ${f} sont des places VIP à ${N(p1)} $, les autres sont des places normales à ${N(p2)} $. Toutes les places sont vendues.`, q: "Quel est le montant total des recettes ?", u: "$" },
      { s: (n, f, p1, p2) => `Une navette touristique compte ${N(n)} sièges. Les ${f} sont en classe Orbite à ${N(p1)} $ et les autres en classe Comète à ${N(p2)} $. Tous les sièges sont vendus.`, q: "Quel est le montant total des ventes ?", u: "$", space: true },
      { s: (n, f, p1, p2) => `Un planétarium vend ${N(n)} billets en une journée. Les ${f} sont des billets adultes à ${N(p1)} $, les autres des billets enfants à ${N(p2)} $.`, q: "Combien d'argent le planétarium a-t-il gagné ?", u: "$", space: true },
    ]);
    const f = frac([3, 4, 5, 6], 2); const n = multipleOf(f[1], 40, 300);
    const p2 = int(4, 15) * 5; const p1 = p2 + int(2, 10) * 5;
    const a = of(n, f); const b = n - a; const ans = a * p1 + b * p2;
    return { story: c.s(n, F(f), p1, p2), prompt: c.q, answer: ans, unit: c.u, space: c.space,
      wrongs: [n * p1, a * p1, b * p2 + a * p2, n * (p1 + p2) / 2 | 0],
      steps: [`Places à ${N(p1)} $ : les ${F(f)} de ${N(n)} = ${N(a)}. Les autres : ${N(n)} − ${N(a)} = ${N(b)}.`, `${N(a)} × ${N(p1)} + ${N(b)} × ${N(p2)} = ${N(a * p1)} + ${N(b * p2)} = ${N(ans)}.`] };
  },
  twoClients() {
    const name = pick(NAMES); const m = pick(MONTHS30);
    const c = pick([
      { s: (r, f1, f2) => `${name} facture ${N(r)} $ par jour pour garder des animaux. En ${m} (30 jours), ${name} travaille pour un premier client les ${f1} des jours, et pour un second client les ${f2} des jours.`, q: `Combien d'argent ${name} gagne-t-il en ${m} ?`.replace(" gagne-t-il", " gagne au total"), u: "$" },
      { s: (r, f1, f2) => `Une ingénieure spatiale gagne ${N(r)} $ par jour de mission. En ${m} (30 jours), elle passe les ${f1} des jours sur la station et les ${f2} des jours au centre de contrôle.`, q: `Combien gagne-t-elle en ${m} ?`, u: "$", space: true },
    ]);
    for (;;) {
      const f1 = frac([3, 5, 6, 10]); const f2 = frac([3, 5, 6, 10]);
      const d1 = of(30, f1), d2 = of(30, f2); if (d1 + d2 >= 30 || F(f1) === F(f2)) continue;
      const r = int(20, 60); const ans = r * (d1 + d2);
      return { story: c.s(r, F(f1), F(f2)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
        wrongs: [r * d1, r * d2, r * 30, r * (30 - d1 - d2)],
        steps: [`Premier : les ${F(f1)} de 30 = ${d1} jours. Second : les ${F(f2)} de 30 = ${d2} jours.`, `${d1} + ${d2} = ${d1 + d2} jours, et ${d1 + d2} × ${N(r)} = ${N(ans)}.`] };
    }
  },
  compare() {
    const [A, B] = two();
    const c = pick([
      { s: (n, f1, f2) => `Une collection compte ${N(n)} cailloux lunaires. ${A} en a classé les ${f1} et ${B} les ${f2}.`, q: `Combien de cailloux ${A} a-t-il classés de plus que ${B} ?`.replace(" a-t-il", " a"), u: "cailloux", space: true },
      { s: (n, f1, f2) => `Sur un parcours de ${N(n)} m, ${A} a couru les ${f1} et ${B} les ${f2}.`, q: `Combien de mètres ${A} a couru de plus que ${B} ?`, u: "m" },
      { s: (n, f1, f2) => `Un champ d'astéroïdes contient ${N(n)} rochers. La sonde Alpha en a photographié les ${f1} et la sonde Bêta les ${f2}.`, q: "Combien de rochers la sonde Alpha a-t-elle photographiés de plus que la sonde Bêta ?", u: "rochers", space: true },
    ]);
    for (;;) {
      const f1 = frac([3, 4, 5, 6, 8]); const f2 = frac([3, 4, 5, 6, 8]);
      if (f1[0] * f2[1] <= f2[0] * f1[1]) continue;
      const l = f1[1] * f2[1] / gcd(f1[1], f2[1]); const n = multipleOf(l, 60, 960);
      const x = of(n, f1), y = of(n, f2); const ans = x - y;
      return { story: c.s(n, F(f1), F(f2)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
        wrongs: [x, y, x + y, n - x],
        steps: [`Les ${F(f1)} de ${N(n)} = ${N(x)} et les ${F(f2)} de ${N(n)} = ${N(y)}.`, `${N(x)} − ${N(y)} = ${N(ans)}.`] };
    }
  },

  // ---------- Archmage ----------
  saveSpend() {
    const name = pick(NAMES); const m = pick(MONTHS30);
    const c = pick([
      { s: (r, f1, f2, sv) => `${name} facture ${N(r)} $ par jour pour garder des animaux. En ${m} (30 jours), ${name} a travaillé pour un premier client les ${f1} des jours et pour un second les ${f2} des jours. ${name} a économisé ${sv} de ses gains et dépensé le reste.`, q: `Combien d'argent ${name} a-t-il dépensé ?`.replace(" a-t-il dépensé", " a dépensé"), u: "$" },
      { s: (r, f1, f2, sv) => `Une pilote d'essai reçoit ${N(r)} $ par jour de vol. En ${m} (30 jours), elle vole les ${f1} des jours avec la fusée Aurore et les ${f2} des jours avec la fusée Zénith. Elle épargne ${sv} de ce qu'elle gagne et dépense le reste.`, q: "Combien d'argent a-t-elle dépensé ?", u: "$", space: true },
    ]);
    for (;;) {
      const f1 = frac([3, 5, 6, 10]); const f2 = frac([3, 5, 6, 10]); const sv = frac([3, 4, 5]);
      const d1 = of(30, f1), d2 = of(30, f2); if (d1 + d2 >= 30 || F(f1) === F(f2)) continue;
      const r = int(15, 60); const earn = r * (d1 + d2); if (earn % sv[1]) continue;
      const saved = of(earn, sv); const ans = earn - saved;
      return { story: c.s(r, F(f1), F(f2), "les " + F(sv)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
        wrongs: [saved, earn, r * 30 - (r * 30 * sv[0]) / sv[1], ans + r],
        steps: [`Jours : les ${F(f1)} de 30 = ${d1} et les ${F(f2)} de 30 = ${d2}, soit ${d1 + d2} jours.`, `Gains : ${d1 + d2} × ${N(r)} = ${N(earn)}.`, `Épargne : les ${F(sv)} de ${N(earn)} = ${N(saved)}. Dépensé : ${N(earn)} − ${N(saved)} = ${N(ans)}.`] };
    }
  },
  partialSales() {
    const c = pick([
      { s: (n, f, p1, p2, fa, fb) => `Un petit théâtre compte ${N(n)} places. Les ${f} sont des places premium à ${N(p1)} $, les autres des places standard à ${N(p2)} $. Pour une représentation, les ${fa} des places premium et les ${fb} des places standard ont été vendues.`, q: "Quel a été le montant total des recettes ?", u: "$" },
      { s: (n, f, p1, p2, fa, fb) => `La station Céleste propose ${N(n)} cabines aux touristes de l'espace. Les ${f} sont des suites panoramiques à ${N(p1)} $ la nuit, les autres des cabines simples à ${N(p2)} $. Une nuit, les ${fa} des suites et les ${fb} des cabines simples sont occupées.`, q: "Quel est le montant total des recettes de cette nuit ?", u: "$", space: true },
      { s: (n, f, p1, p2, fa, fb) => `Un cinéma compte ${N(n)} fauteuils. Les ${f} sont des fauteuils 4D à ${N(p1)} $, les autres des fauteuils classiques à ${N(p2)} $. Pour la séance du soir, les ${fa} des fauteuils 4D et les ${fb} des fauteuils classiques sont vendus.`, q: "Combien d'argent le cinéma a-t-il encaissé ?", u: "$" },
    ]);
    for (;;) {
      const f = frac([3, 4, 5], 2); const fa = frac([2, 3, 4, 5]); const fb = frac([3, 4, 5, 6]);
      const n = multipleOf(f[1], 80, 400); const a = of(n, f); const b = n - a;
      if (a % fa[1] || b % fb[1]) continue;
      const p2 = int(4, 14) * 5; const p1 = p2 + int(2, 9) * 5;
      const sa = of(a, fa), sb = of(b, fb); const ans = sa * p1 + sb * p2;
      return { story: c.s(n, F(f), p1, p2, F(fa), F(fb)), prompt: c.q, answer: ans, unit: c.u, space: c.space,
        wrongs: [a * p1 + b * p2, sa * p1 + sb * p1, sa * p2 + sb * p1, sa * p1],
        steps: [`Premium : les ${F(f)} de ${N(n)} = ${N(a)} ; standard : ${N(n)} − ${N(a)} = ${N(b)}.`, `Vendues : les ${F(fa)} de ${N(a)} = ${N(sa)} et les ${F(fb)} de ${N(b)} = ${N(sb)}.`, `${N(sa)} × ${N(p1)} + ${N(sb)} × ${N(p2)} = ${N(sa * p1)} + ${N(sb * p2)} = ${N(ans)}.`] };
    }
  },
  threeFriends() {
    const [A, B] = two(); let C = pick(NAMES); while (C === A || C === B) C = pick(NAMES);
    const c = pick([
      { s: (f, x, cc) => `Trois amis ont participé à une collecte de fonds. ${A} a récolté les ${f} de la somme totale. ${B} a récolté ${N(x)} $ de plus que ${C}. ${C} a récolté ${N(cc)} $.`, q: "Combien ont-ils récolté au total ?", u: "$" },
      { s: (f, x, cc) => `Trois astronautes ramassent des échantillons de roche sur Mars. ${A} en ramasse les ${f} du total. ${B} en ramasse ${N(x)} de plus que ${C}, qui en ramasse ${N(cc)}.`, q: "Combien d'échantillons ont-ils ramassés au total ?", u: "échantillons", space: true },
      { s: (f, x, cc) => `Trois télescopes ont repéré des étoiles filantes en une nuit. Le premier en a repéré les ${f} du total. Le deuxième en a repéré ${N(x)} de plus que le troisième, qui en a repéré ${N(cc)}.`, q: "Combien d'étoiles filantes ont été repérées en tout ?", u: "étoiles filantes", space: true },
    ]);
    for (;;) {
      const f = frac([3, 4, 5, 7]); const total = multipleOf(f[1], 60, 3000);
      const rest = total - of(total, f); const cc = int(Math.ceil(rest * 0.15), Math.floor(rest * 0.42)); const x = rest - 2 * cc;
      if (x <= 0) continue; const b = cc + x;
      return { story: c.s(F(f), x, cc), prompt: c.q, answer: total, unit: c.u, space: c.space,
        wrongs: [b + cc, b + cc + x, of(total, f) + b, rest + cc],
        steps: [`Le deuxième : ${N(cc)} + ${N(x)} = ${N(b)}. Avec le troisième : ${N(b)} + ${N(cc)} = ${N(rest)}.`, `Ces deux parts valent ${f[1] - f[0]}/${f[1]} du total (le reste après les ${F(f)}).`, `1/${f[1]} = ${N(rest)} ÷ ${f[1] - f[0]} = ${N(rest / (f[1] - f[0]))}, total = ${N(rest / (f[1] - f[0]))} × ${f[1]} = ${N(total)}.`] };
    }
  },
  backwards() {
    const c = pick([
      { s: (f1, f2, p) => `Au décollage, une fusée brûle les ${f1} de son carburant. En orbite, elle utilise les ${f2} de ce qui reste. Il lui reste alors ${N(p)} litres.`, q: "Combien de litres de carburant avait-elle au départ ?", u: "litres", space: true },
      { s: (f1, f2, p) => `${pick(NAMES)} dépense les ${f1} de son argent de poche pour un cadeau, puis les ${f2} de ce qui reste au cinéma. Il reste ${N(p)} $.`, q: "Combien d'argent de poche y avait-il au départ ?", u: "$" },
      { s: (f1, f2, p) => `Un astronaute a déjà fait les ${f1} de sa sortie dans l'espace, puis les ${f2} du temps qui restait. Il lui reste ${N(p)} minutes.`, q: "Combien de minutes dure la sortie complète ?", u: "minutes", space: true },
    ]);
    const f1 = frac([3, 4, 5]); const f2 = frac([2, 3, 4]);
    const start = multipleOf(f1[1] * f2[1], 60, 1200); const r1 = start - of(start, f1); const p = r1 - of(r1, f2);
    return { story: c.s(F(f1), F(f2), p), prompt: c.q, answer: start, unit: c.u, space: c.space,
      wrongs: [r1, p * f2[1], p + of(start, f1), start + p],
      steps: [`Avant la 2e étape il y avait ${N(p)} ÷ ${f2[1] - f2[0]} × ${f2[1]} = ${N(r1)}.`, `Au départ : ${N(r1)} ÷ ${f1[1] - f1[0]} × ${f1[1]} = ${N(start)}.`] };
  },
};

const LEVELS = [
  { level: "apprentice", count: 35, kinds: ["partOf", "whatsLeft", "wholeFromPart", "ratePart"] },
  { level: "scholar", count: 35, kinds: ["restOfRest", "twoPrices", "twoClients", "compare", "whatsLeft"] },
  { level: "archmage", count: 30, kinds: ["saveSpend", "partialSales", "threeFriends", "backwards", "restOfRest"] },
];

// French articles for unit fractions: "les 1/5" -> "le 1/5", "les 1/2" -> "la moitié".
function grammar(t) {
  return t
    .replace(/\b([Ll])es 1\/2\b/g, (m, l) => (l === "L" ? "La" : "la") + " moitié")
    .replace(/\b([Ll])es 1\/(\d+)/g, (m, l, d) => l + "e 1/" + d)
    .replace(/ ([?!:;])/g, "\u202f$1");
}
function choicesFor(q) {
  const out = [q.answer];
  const floor = Math.max(2, Math.ceil(q.answer / 25));
  for (const w of q.wrongs) if (Number.isInteger(w) && w >= floor && !out.includes(w)) out.push(w);
  const nudges = [10, -10, q.answer >= 100 ? 100 : 5, q.answer >= 100 ? -100 : -5, 20, 2];
  for (const d of nudges) { if (out.length >= 4) break; const v = q.answer + d; if (v > 0 && !out.includes(v)) out.push(v); }
  return out.slice(0, 4);
}
function shuffle(a) { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }

function buildFractionQuestions() {
  R = rng(20261128); // same bank on every run
  const out = []; const seen = new Set(); let id = 1;
  for (const L of LEVELS) {
    let prevKind = "", made = 0, spaceCount = 0, guard = 0;
    while (made < L.count && guard++ < 5000) {
      let kind = L.kinds[made % L.kinds.length];
      if (kind === prevKind) kind = L.kinds[(made + 1) % L.kinds.length];
      const q = T[kind]();
      if (!q.space && spaceCount < Math.ceil((made + 1) / 3) && R() < 0.6) continue; // about a third in space
      if (seen.has(q.story)) continue;
      seen.add(q.story);
      if (q.space) spaceCount += 1;
      const values = choicesFor(q);
      if (values.length !== 4) continue;
      const unit = q.unit === "$" ? " $" : " " + q.unit;
      const fmt = v => N(v) + unit;
      const answer = fmt(q.answer);
      out.push({
        id: "FQ" + String(id++).padStart(3, "0"),
        story: grammar(q.story),
        prompt: grammar(q.prompt),
        ask: "Choisis la bonne réponse.",
        choices: shuffle(values).map(fmt),
        answer,
        explain: grammar(q.steps.join(" ")) + ` Réponse : ${answer}.`,
        level: L.level,
        space: !!q.space,
        kind,
      });
      prevKind = kind; made += 1;
    }
    if (made < L.count) throw new Error("could not build " + L.level);
  }
  return out;
}

function checkBank(qs) {
  if (qs.length !== 100) throw new Error("need 100, got " + qs.length);
  qs.forEach(q => {
    if (new Set(q.choices).size !== 4 || !q.choices.includes(q.answer)) throw new Error(q.id + " choices");
    if (!q.explain.includes(q.answer)) throw new Error(q.id + " explain");
  });
  if ("space" in qs[0]) {
    const space = qs.filter(q => q.space).length;
    if (space < 25 || space > 50) throw new Error("space questions: " + space);
  }
}

function serialize(qs) {
  const body = qs.map(q => `  ${JSON.stringify({ id: q.id, story: q.story, prompt: q.prompt, ask: q.ask, choices: q.choices, answer: q.answer, explain: q.explain, level: q.level })}`).join(",\n");
  return `// Fraction word problems for Wizard's Quiz Academy (in French).
// Generated by scripts/fraction-problems.js — do not edit by hand.
window.FRACTIONS_FR = [
${body}
];
`;
}

function main() {
  const qs = buildFractionQuestions();
  checkBank(qs);
  fs.writeFileSync(path.join(__dirname, "..", "fractions-fr.js"), serialize(qs));
  const by = (k) => qs.reduce((m, q) => (m[q[k]] = (m[q[k]] || 0) + 1, m), {});
  console.log("wrote fractions-fr.js", qs.length, by("level"), by("kind"), "space", qs.filter(q => q.space).length);
}

module.exports = { buildFractionQuestions, serialize, checkBank };
if (require.main === module) main();
