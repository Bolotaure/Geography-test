// Checks the three question banks: counts, unique choices, and that each
// correct answer is one of the four choices. Logic answers are recomputed
// from the rules in logic-rules.js, so a hand-edited wrong answer fails.
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { buildLogicQuestions, serializeLogic, assertConsistent } = require("./logic-rules");
const { buildConjugationQuestions, serializeConj } = require("./conjugation-rules");
const { buildAll, serialize } = require("./geo-questions");

const root = path.join(__dirname, "..");
const errors = [];
function fail(msg) { errors.push(msg); }

function exampleUsesWord(sentence, word) {
  const esc = String(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(?<![\\p{L}\\p{N}])" + esc + "(?![\\p{L}\\p{N}])", "iu").test(String(sentence));
}
function foldForm(s) {
  return String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
function formMap(items) {
  const m = new Map();
  (items || []).forEach(q => {
    [q.word, ...(q.choices || [])].forEach(w => {
      if (!w) return;
      const k = foldForm(w);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(q.id + " " + w);
    });
  });
  return m;
}

function loadWindow(file) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), ctx, { filename: file });
  return ctx.window;
}

function checkBank(name, items, fields) {
  if (!Array.isArray(items)) return fail(name + " is not an array");
  if (items.length !== 100) fail(name + " has " + items.length + " items, expected 100");
  const ids = new Set();
  const prompts = new Set();
  items.forEach((q, i) => {
    const where = name + "[" + i + "] " + (q && q.id);
    if (!q || typeof q !== "object") return fail(where + " is not an object");
    fields.forEach(f => {
      if (q[f] == null || q[f] === "") fail(where + " missing " + f);
    });
    if (ids.has(q.id)) fail(where + " duplicate id");
    ids.add(q.id);
    const choices = q.choices;
    if (!Array.isArray(choices) || choices.length !== 4) fail(where + " needs 4 choices");
    else {
      const norm = choices.map(c => String(c).trim());
      if (norm.some(c => c === "")) fail(where + " has an empty choice");
      if (new Set(norm).size !== 4) fail(where + " choices are not unique: " + norm.join(" | "));
      if (!norm.includes(String(q.answer).trim())) fail(where + " answer is not among the choices");
      if (norm.includes(String(q.word || "").trim())) fail(where + " lists the prompt word as a choice");
    }
    if (q.word) {
      if (prompts.has(q.word)) fail(where + " duplicate prompt " + q.word);
      prompts.add(q.word);
      if (q.word === q.answer) fail(where + " answer equals the prompt");
      if (!String(q.gloss).includes(q.answer)) fail(where + " gloss does not name the answer");
      if (!q.example || String(q.example).trim().length < 12) fail(where + " example missing or too short");
      else if (!exampleUsesWord(q.example, q.word)) fail(where + " example does not use the prompt word");
    }
  });
}

// Extra synonyms that must not sneak in as a second correct choice.
const CLUSTERS = [
  ["ephemeral", "transitory", "fleeting", "momentary", "transient"],
  ["ubiquitous", "omnipresent", "ever-present", "widespread"],
  ["laconic", "terse", "curt"],
  ["succinct", "concise", "pithy", "brief"],
  ["verbose", "prolix", "wordy", "long-winded"],
  ["loquacious", "garrulous", "talkative", "voluble"],
  ["erudite", "scholarly", "learned"],
  ["pragmatic", "practical"],
  ["ambiguous", "equivocal", "vague"],
  ["benevolent", "kindhearted", "kindly"],
  ["candid", "forthright", "frank"],
  ["assiduous", "diligent", "sedulous"],
  ["industrious", "sedulous", "hardworking"],
  ["meticulous", "painstaking", "fastidious", "finicky"],
  ["resilient", "hardy", "tough"],
  ["tenacious", "dogged", "persistent"],
  ["chronic", "persistent", "lingering"],
  ["lucid", "intelligible", "clear"],
  ["abstruse", "esoteric", "recondite"],
  ["recondite", "obscure", "arcane"],
  ["arcane", "mysterious", "esoteric"],
  ["prolific", "productive", "fruitful"],
  ["nascent", "emerging", "budding"],
  ["obsolete", "outmoded", "outdated"],
  ["arduous", "strenuous", "laborious"],
  ["magnanimous", "generous"],
  ["parsimonious", "miserly", "stingy"],
  ["voracious", "ravenous", "insatiable"],
  ["zealous", "fervent", "ardent"],
  ["apathetic", "indifferent", "unconcerned"],
  ["cogent", "convincing", "persuasive"],
  ["eloquent", "articulate", "fluent"],
  ["redundant", "superfluous", "unnecessary"],
  ["profound", "deep"],
  ["superficial", "shallow"],
  ["impartial", "unbiased", "neutral"],
  ["partisan", "biased", "prejudiced"],
  ["clandestine", "covert", "secret", "furtive", "surreptitious"],
  ["overt", "undisguised", "open"],
  ["exorbitant", "excessive"],
  ["meager", "scanty", "sparse", "scattered"],
  ["copious", "abundant", "plentiful"],
  ["pellucid", "transparent", "limpid"],
  ["perpetual", "everlasting", "endless"],
  ["intermittent", "sporadic"],
  ["dire", "desperate", "dreadful"],
  ["benign", "harmless"],
  ["malignant", "virulent"],
  ["innocuous", "inoffensive", "harmless"],
  ["pernicious", "harmful", "destructive"],
  ["salutary", "wholesome", "beneficial"],
  ["deleterious", "injurious", "harmful"],
  ["noxious", "toxic", "poisonous"],
  ["robust", "sturdy", "strong"],
  ["frail", "fragile", "delicate"],
  ["feeble", "infirm", "weak"],
  ["vigorous", "hearty", "energetic"],
  ["lethargic", "torpid", "sluggish"],
  ["indolent", "slothful", "lazy"],
  ["boisterous", "rowdy", "raucous"],
  ["desolate", "bleak", "barren"],
  ["serene", "peaceful", "calm"],
  ["turbulent", "tumultuous", "chaotic"],
  ["placid", "tranquil", "calm"],
  ["irate", "incensed", "furious"],
  ["jovial", "merry", "jolly"],
  ["morose", "gloomy", "sullen"],
  ["sanguine", "optimistic"],
  ["cynical", "distrustful"],
  ["credulous", "gullible"],
  ["skeptical", "doubtful"],
  ["dubious", "questionable", "doubtful"],
  ["inevitable", "unavoidable"],
  ["contingent", "dependent"],
  ["autonomous", "independent"],
  ["subordinate", "secondary"],
  ["paramount", "supreme"],
  ["trivial", "trifling", "insignificant"],
  ["crucial", "essential", "vital"],
  ["pivotal", "decisive"],
  ["peripheral", "marginal"],
  ["intrinsic", "inherent"],
  ["extrinsic", "external"],
  ["innate", "inborn"],
  ["hereditary", "inherited"],
  ["unprecedented", "unheard-of"],
  ["banal", "trite", "hackneyed", "stale"],
  ["innovative", "inventive"],
  ["conventional", "traditional"],
  ["radical", "extreme"],
  ["moderate", "temperate"],
  ["taciturn", "reserved"],
  ["bombastic", "pompous"],
  ["ostentatious", "flamboyant", "showy"],
  ["altruiste", "désintéressé"],
  ["austère", "dépouillé"],
  ["opiniâtre", "entêté"],
  ["désuet", "périmé"],
  ["bavard", "volubile", "loquace"],
  ["pingre", "ladre", "avare"],
  ["prodigue", "dépensier"],
  ["honnête", "intègre"],
  ["fourbe", "perfide"],
  ["patient", "persévérant"],
  ["fébrile", "agité"],
  ["tapageur", "bruyant"],
  ["feutré", "discret"],
  ["colossal", "immense"],
  ["infime", "minuscule"],
  ["vaillant", "courageux"],
  ["couard", "lâche", "poltron", "pusillanime"],
  ["orgueilleux", "hautain"],
  ["effacé", "discret"],
  ["infortuné", "malheureux"],
  ["passager", "provisoire"],
  ["limpide", "cristallin"],
  ["manifeste", "évident"],
  ["dérisoire", "négligeable"],
  ["prohibitif", "démesuré"],
  ["objectif", "équitable"],
  ["acerbe", "mordant"],
  ["salubre", "sain"],
  ["chétif", "malingre"],
  ["nonchalant", "paresseux"],
  ["chahuteur", "agité"],
  ["irascible", "colérique"],
  ["courroucé", "furieux"],
  ["guilleret", "enjoué"],
  ["renfrogné", "maussade"],
  ["allègre", "joyeux"],
  ["fugace", "évanescent"],
  ["répandu", "omniprésent"],
  ["lapidaire", "bref"],
  ["terre-à-terre", "réaliste"],
  ["ingénu", "naïf"],
  ["appliqué", "studieux"],
  ["minutieux", "pointilleux"],
  ["coriace", "résistant"],
  ["verbeux", "diffus"],
  ["abscons", "nébuleux"],
  ["fécond", "fructueux"],
  ["embryonnaire", "naissant"],
  ["harassant", "exténuant"],
  ["clément", "indulgent"],
  ["occulte", "caché"],
  ["plantureux", "opulent"],
  ["clairsemé", "dispersé"],
  ["sempiternel", "incessant"],
  ["épisodique", "occasionnel"],
  ["lancinant", "obsédant"],
  ["funeste", "néfaste"],
  ["bienfaisant", "profitable"],
  ["nocif", "nuisible"],
  ["costaud", "solide"],
  ["fluet", "grêle"],
  ["alerte", "éveillé"],
  ["assoupi", "ensommeillé"],
  ["besogneux", "laborieux"],
  ["paisible", "calme"],
  ["flegmatique", "impassible"],
  ["inéluctable", "imparable"],
  ["tributaire", "assujetti"],
  ["émancipé", "affranchi"],
  ["accessoire", "subsidiaire"],
  ["primordial", "capital"],
  ["insignifiant", "mineur"],
  ["majeur", "vital"],
  ["péremptoire", "catégorique"],
  ["latéral", "annexe"],
  ["foncier", "constitutif"],
  ["adventice", "surajouté"],
  ["natif", "congénital"],
  ["atavique", "ancestral"],
  ["probant", "concluant"],
  ["inédit", "inouï"],
  ["quelconque", "rebattu"],
  ["éculé", "usé"],
  ["novateur", "pionnier"],
  ["convenu", "classique"],
  ["mesuré", "raisonnable"],
  ["hermétique", "impénétrable"],
  ["sibyllin", "énigmatique"],
  ["taiseux", "renfermé"],
  ["ampoulé", "grandiloquent"],
  ["voyant", "tape-à-l'œil"],
  ["assommant", "barbant"],
  ["actuel", "présent"],
  ["sympathique", "aimable"],
  ["versatile", "changeant"],
  ["tendancieux", "orienté"],
  ["velléitaire", "irrésolu"],
  ["pléonastique", "superfétatoire"],
  ["atrabilaire", "acariâtre"],
];

function checkClusters(items) {
  items.forEach(q => {
    CLUSTERS.forEach(cluster => {
      const set = new Set(cluster);
      if (!set.has(q.word) && !set.has(q.answer)) return;
      const hits = q.choices.filter(c => set.has(c) && c !== q.answer);
      if (hits.length) fail(q.id + " distractor is also a synonym: " + hits.join(", ") + " (answer " + q.answer + ")");
    });
  });
}

const win = loadWindow("vocab-en.js");
const wfr = loadWindow("vocab-fr.js");
const wlogic = loadWindow("logic.js");
const wconj = loadWindow("conj-fr.js");
const enLex = require(path.join(root, "vocab-en-lex.js"));
const frLex = require(path.join(root, "vocab-fr-lex.js"));
checkBank("VOCAB_EN", win.VOCAB_EN, ["id", "word", "answer", "choices", "gloss", "example"]);
checkBank("VOCAB_FR", wfr.VOCAB_FR, ["id", "word", "answer", "choices", "gloss", "example"]);
checkBank("LOGIC", wlogic.LOGIC_QUESTIONS, ["id", "seq", "answer", "choices", "explain", "level"]);
checkBank("CONJ_FR", wconj.CONJ_FR, ["id", "prompt", "ask", "answer", "choices", "explain"]);
checkClusters([].concat(win.VOCAB_EN || [], wfr.VOCAB_FR || []));

function checkLex(name, bank, lex) {
  (bank || []).forEach(q => {
    q.choices.forEach(word => {
      const entry = lex[word];
      if (!entry) return fail(name + " " + q.id + " choice has no lexicon entry: " + word);
      if (!entry.def || String(entry.def).trim().length < 12) fail(name + " " + word + " definition is missing or too short");
      if (!entry.ex || String(entry.ex).trim().length < 12) fail(name + " " + word + " example is missing or too short");
    });
  });
}
checkLex("EN", win.VOCAB_EN, enLex);
checkLex("FR", wfr.VOCAB_FR, frLex);

const frForms = formMap(wfr.VOCAB_FR);
formMap(win.VOCAB_EN).forEach((where, key) => {
  if (frForms.has(key)) fail("EN/FR share a word: " + key + " (" + where.join(", ") + " | " + frForms.get(key).join(", ") + ")");
});

function stem(s) {
  return foldForm(s).replace(/[^a-z]/g, "");
}
const COGNATE_TAILS = /^(e|es|ous|eux|euse|ique|iste|ate|etic|al|el|if|ive|ent|ant|ing|eur|eux)?$/;
function obviousCognate(a, b) {
  if (!a || !b || a.length < 5 || b.length < 5) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.startsWith(short) && long.length - short.length <= 3 && short.length >= 6) return true;
  let i = 0;
  const n = Math.min(a.length, b.length);
  while (i < n && a[i] === b[i]) i++;
  const ta = a.slice(i), tb = b.slice(i);
  if (i >= 6 && ta.length <= 4 && tb.length <= 4) return true;
  return i >= 5 && COGNATE_TAILS.test(ta) && COGNATE_TAILS.test(tb);
}
function taughtForms(items) {
  const out = [];
  (items || []).forEach(q => {
    [q.word, q.answer].forEach(w => {
      if (w) out.push({ id: q.id, w, s: stem(w) });
    });
  });
  return out;
}
taughtForms(win.VOCAB_EN).forEach(en => {
  taughtForms(wfr.VOCAB_FR).forEach(fr => {
    if (obviousCognate(en.s, fr.s)) fail("EN/FR cognate: " + en.id + " " + en.w + " ~ " + fr.id + " " + fr.w);
  });
});

const logic = wlogic.LOGIC_QUESTIONS || [];
logic.forEach(q => {
  if (!Array.isArray(q.seq) || q.seq.length < 5) fail(q.id + " sequence shorter than 5");
  if (q.seq.some(n => !Number.isInteger(n))) fail(q.id + " non-integer term");
  if (!Number.isInteger(Number(q.answer))) fail(q.id + " non-integer answer");
  if (!String(q.explain).includes(String(q.answer))) fail(q.id + " explanation omits the answer");
  if (!["apprentice", "scholar", "archmage"].includes(q.level)) fail(q.id + " bad level");
});
const seqs = new Set(logic.map(q => (q.seq || []).join(",")));
if (seqs.size !== logic.length) fail("duplicate logic sequences");

let built;
try {
  built = buildLogicQuestions();
  assertConsistent(built);
} catch (e) {
  fail("logic rules failed: " + e.message);
}
if (built) {
  const expected = serializeLogic(built);
  const actual = fs.readFileSync(path.join(root, "logic.js"), "utf8");
  if (actual !== expected) fail("logic.js does not match scripts/logic-rules.js — regenerate it");
  const positions = {};
  built.forEach(q => {
    const i = q.choices.indexOf(q.answer);
    positions[i] = (positions[i] || 0) + 1;
  });
  if (Object.keys(positions).length < 3) fail("correct answers are not spread across the four choices");
}

const conj = wconj.CONJ_FR || [];
conj.forEach(q => {
  if (!String(q.explain).includes(String(q.answer))) fail(q.id + " explanation omits the answer");
});
let builtConj;
try { builtConj = buildConjugationQuestions(); }
catch (e) { fail("conjugation rules failed: " + e.message); }
if (builtConj) {
  const expected = serializeConj(builtConj);
  const actual = fs.readFileSync(path.join(root, "conj-fr.js"), "utf8");
  if (actual !== expected) fail("conj-fr.js does not match scripts/conjugation-rules.js — regenerate it");
}

function lessonOf(q, i) { return q.lesson || Math.floor(i / 5) + 1; }
function checkLessons(name, items) {
  if (!items || items.length !== 100) return fail(name + " needs 100 questions");
  const buckets = {};
  let prev = 0;
  items.forEach((q, i) => {
    const n = lessonOf(q, i);
    const group = Math.floor(i / 5) + 1;
    if (n !== group) fail(name + " " + q.id + " belongs to lesson " + n + " but sits in group " + group);
    if (n < prev) fail(name + " lesson order went backwards at " + q.id);
    prev = n;
    buckets[n] = (buckets[n] || 0) + 1;
  });
  for (let n = 1; n <= 20; n++) if (buckets[n] !== 5) fail(name + " lesson " + n + " has " + (buckets[n] || 0) + " questions");
}
checkLessons("VOCAB_EN", win.VOCAB_EN);
checkLessons("VOCAB_FR", wfr.VOCAB_FR);
checkLessons("LOGIC", logic);
checkLessons("CONJ", conj);

// Fraction word problems: regenerate and compare, then the usual lesson checks.
const { buildFractionQuestions, serialize: serializeFractions, checkBank: checkFractions } = require("./fraction-problems");
const wfrac = loadWindow("fractions-fr.js");
const fracs = wfrac.FRACTIONS_FR || [];
try {
  checkFractions(fracs);
  if (serializeFractions(buildFractionQuestions()) !== fs.readFileSync(path.join(root, "fractions-fr.js"), "utf8")) fail("fractions-fr.js does not match scripts/fraction-problems.js — regenerate it");
} catch (e) { fail("fraction problems: " + e.message); }
checkLessons("FRACTIONS", fracs);

const levelRank = { apprentice: 1, scholar: 2, archmage: 3 };
let logicPrev = 0;
logic.forEach(q => {
  const rank = levelRank[q.level] || 0;
  if (rank < logicPrev) fail(q.id + " is easier than the question before it");
  logicPrev = rank;
});
const { groupOf, verbFromQuestion } = require("./conjugation-rules");
if (groupOf("partir") !== 3 || groupOf("aller") !== 3) fail("partir and aller are 3rd group");
if (groupOf("finir") !== 2 || groupOf("parler") !== 1) fail("finir is 2nd group and parler is 1st");
let expectGroup = 1;
let prevVerb = "";
const tenseKinds = new Set();
conj.forEach((q, i) => {
  const verb = verbFromQuestion(q);
  if (!verb) fail(q.id + " has no verb");
  const g = groupOf(verb);
  const lesson = Math.floor(i / 5) + 1;
  if (g !== expectGroup) fail(q.id + " lesson " + lesson + " group " + g + " but the cycle expects " + expectGroup);
  if (verb === prevVerb) fail(q.id + " repeats the verb " + verb);
  prevVerb = verb;
  expectGroup = expectGroup === 3 ? 1 : expectGroup + 1;
  const p = q.prompt;
  if (/passé composé/.test(p)) tenseKinds.add("pc");
  else if (/imparfait/.test(p)) tenseKinds.add("imparfait");
  else if (/futur/.test(p)) tenseKinds.add("futur");
  else if (/présent/.test(p)) tenseKinds.add("present");
  else if (/infinitif/i.test(p)) tenseKinds.add("infinitif");
  else if (/[Pp]articipe/.test(p)) tenseKinds.add("pp");
});
["pc", "imparfait", "futur", "present", "infinitif", "pp"].forEach(k => {
  if (!tenseKinds.has(k)) fail("conjugation is missing tense " + k);
});
for (let n = 1; n < 20; n++) {
  const left = verbFromQuestion(conj[n * 5 - 1]);
  const right = verbFromQuestion(conj[n * 5]);
  const lg = groupOf(left);
  const rg = groupOf(right);
  if (rg !== (lg === 3 ? 1 : lg + 1)) fail("lesson " + n + " / " + (n + 1) + " boundary breaks the group cycle");
}
function tenseOfPrompt(p) {
  if (/passé composé/.test(p)) return "pc";
  if (/imparfait/.test(p)) return "imp";
  if (/futur/.test(p)) return "fut";
  if (/présent/.test(p)) return "pre";
  if (/infinitif/i.test(p)) return "inf";
  if (/[Pp]articipe/.test(p)) return "pp";
  return "other";
}
let prevConjTense = "";
conj.forEach((q, i) => {
  const tense = tenseOfPrompt(q.prompt);
  if (i > 0 && tense === prevConjTense) fail(q.id + " repeats tense " + tense);
  prevConjTense = tense;
});
for (let n = 1; n <= 20; n++) {
  const kinds = new Set(conj.slice((n - 1) * 5, n * 5).map(q => tenseOfPrompt(q.prompt)));
  if (kinds.size < 3) fail("conjugation lesson " + n + " uses only " + [...kinds].join(", "));
}

let geo;
try { geo = buildAll(); }
catch (e) { fail("geography facts failed: " + e.message); }
if (geo) {
  [["US_QUESTIONS", "us-questions.js", geo.us], ["FR_QUESTIONS", "fr-questions.js", geo.fr], ["JP_QUESTIONS", "jp-questions.js", geo.jp]].forEach(([name, file, items]) => {
    checkLessons(name, items);
    const expected = serialize(name, items);
    const actual = fs.readFileSync(path.join(root, file), "utf8");
    if (actual !== expected) fail(file + " does not match scripts/geo-questions.js — regenerate it");
    items.forEach(q => {
      if (q.kind === "mcq") {
        if (!Array.isArray(q.choices) || q.choices.length !== 4) fail(q.id + " needs 4 choices");
        else if (new Set(q.choices).size !== 4) fail(q.id + " choices are not unique");
        else if (!q.choices.includes(q.answer)) fail(q.id + " answer is not among the choices");
      }
    });
  });
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  function placeIds(constName) {
    const m = html.match(new RegExp("const " + constName + " = \\[([\\s\\S]*?)\\];"));
    if (!m) { fail("missing " + constName); return new Set(); }
    return new Set([...m[1].matchAll(/\["(\d+)"/g)].map(x => x[1]));
  }
  const pages = { us: placeIds("US_STATES"), fr: placeIds("FR_REGIONS"), jp: placeIds("JP_PREFS") };
  [["us", geo.us], ["fr", geo.fr], ["jp", geo.jp]].forEach(([key, items]) => {
    items.forEach(q => {
      if (q.geoId && !pages[key].has(q.geoId)) fail(q.id + " uses an unknown place " + q.geoId);
    });
  });
  for (let n = 1; n <= 20; n++) {
    const mixed = [win.VOCAB_EN, wfr.VOCAB_FR, logic, conj, geo.us, geo.fr, geo.jp]
      .reduce((sum, bank) => sum + bank.filter((q, i) => lessonOf(q, i) === n).length, 0);
    if (mixed !== 35) fail("mixed lesson " + n + " has " + mixed + " questions, expected 35");
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
const levels = logic.reduce((m, q) => (m[q.level] = (m[q.level] || 0) + 1, m), {});
console.log("OK", {
  english: win.VOCAB_EN.length,
  french: wfr.VOCAB_FR.length,
  logic: logic.length,
  conjugation: conj.length,
  states: geo.us.length,
  regions: geo.fr.length,
  prefectures: geo.jp.length,
  lessons: 20,
  perLesson: 5,
  levels,
});
