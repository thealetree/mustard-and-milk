/* Mustard & Milk — The Conductors: sound-led nonsense engine + UI */

// ── Sound: spelling → vowels, consonants, stress ────────────
// Vowels are the 15 ARPAbet vowels. Book words use dictionary pronunciations
// stored in the model; invented words use these letter rules.
const VOWEL_RULES = [
  [/^(eigh|aigh|ay|ai|ey|ei)/, 'EY'], [/^(ough)/, 'AO'], [/^(augh|au|aw)/, 'AO'], [/^(igh)/, 'AY'],
  [/^(ee|ea|ie)/, 'IY'], [/^(oo|ew|ue|ui)/, 'UW'], [/^(oa|oe)/, 'OW'], [/^(ou|ow)/, 'AW'], [/^(oi|oy)/, 'OY'],
  [/^(ar)(?![aeiou])/, 'AA'], [/^(or)(?![aeiou])/, 'AO'], [/^(er|ir|ur)(?![aeiou])/, 'ER'],
];
const LONG = { a: 'EY', e: 'IY', i: 'AY', o: 'OW', u: 'UW', y: 'AY' };
const SHORT = { a: 'AE', e: 'EH', i: 'IH', o: 'AA', u: 'AH', y: 'IH' };
const CONS = [[/^(sch|sk|sc(?=[aou])|sq)/, 'SK'], [/^(sh)/, 'SH'], [/^(ch|tch)/, 'CH'], [/^(th)/, 'TH'], [/^(ph)/, 'F'], [/^(wh)/, 'W'],
  [/^(ck|q|k|c(?![eiy]))/, 'K'], [/^(kn)/, 'N'], [/^(wr)/, 'R'], [/^c/, 'S'], [/^g(?=[eiy])/, 'JH'], [/^x/, 'Z'], [/^j/, 'JH']];

function onsetOf(w) {
  for (const [re, p] of CONS) if (re.test(w)) return p;
  return /^[a-z]/.test(w) && !/^[aeiou]/.test(w) ? w[0].toUpperCase() : '';
}

function guessSound(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const v = [];
  let i = 0, lastEnd = 0;
  while (i < w.length) {
    const isV = 'aeiou'.includes(w[i]) || (w[i] === 'y' && i > 0);
    if (!isV) { i++; continue; }
    const rest = w.slice(i);
    if (/^e(s|d)?$/.test(rest) && v.length && !(rest === 'ed' && /[td]$/.test(w.slice(0, i))) && !(rest === 'es' && /(s|x|z|ch|sh|c|g)$/.test(w.slice(0, i)))) break; // silent e
    let hit = VOWEL_RULES.find(r => r[0].test(rest)), len = 1, ph;
    if (hit) { ph = hit[1]; len = rest.match(hit[0])[1].length; }
    else if (/^y$/.test(rest)) ph = v.length ? 'IY' : 'AY';
    else if (/^[aeiouy][^aeiouy](e|es|ed)$/.test(rest) || /^[aeiou]$/.test(rest) && !v.length) ph = LONG[w[i]];
    else if (/^o$/.test(rest)) ph = 'OW';
    else if (/^i$/.test(rest)) ph = 'IY';
    else if (/^a$/.test(rest) || /^(ion|ious|ous|on|en|an|al|le)$/.test(rest) && v.length) ph = 'AH';
    else ph = SHORT[w[i]];
    v.push(ph); i += len; lastEnd = i;
    if (/^(ion|ious)$/.test(rest)) break;
  }
  if (/[^aeiou]le$/.test(w) && v.length) v.push('AH');
  if (!v.length) v.push('AH');
  const s = v.length > 2 && /(ion|ic|ity|ical)s?$/.test(w) ? v.length - (/(ity|ical)$/.test(w) ? 3 : 2) : 0;
  return { v, s: Math.max(0, s), c: onsetOf(w), e: w.slice(lastEnd).replace(/e$/, '') };
}

// ── The Conductors ──────────────────────────────────────────
// Nobody leads for long. Each sentence one conductor takes the baton, and
// sometimes passes it on mid-sentence. The numbers are how often each one
// gets picked. TUNE THESE BY EAR. 0 = never leads.
const CONDUCTORS = {
  vowels: 3,       // a vowel melody comes first and picks the words
  mirror: 2,       // repeat the shape of the last sentence with new words
  echo: 1.6,       // bring a recent word back
  rhyme: 0.4,      // one ending keeps coming home: bun... one by one... till done.
                   // Once per passage at most, or it gets annoying
  crooked: 1.6,    // prepositions that don't belong: heck up into your bun
  rhythm: 1.4,     // strict trade between long and short words
  gibberish: 1.2,  // a burst of invented words
  shock: 1,        // drop something rude, usually late in the line
  consonants: 0.8, // alliteration: rare in the book, so rare here
};
const HANDOFF = 0.35;     // chance the baton changes hands mid-sentence
const HOME_VOWEL = 0.45;  // chance a line comes home to the passage's vowel
const MOOD_HOLDS = 0.45;  // chance a ! ? or … carries into the next line
// The tide: how readable each line is, 0 to 1. It drifts, so a passage can
// wander into making sense and then let go. The book does this too.
const TIDE_HOLDS = 0.72;  // how much clarity carries from one line to the next
const TIDE_SWING = 0.34;  // how far it can move in one line
const LET_GO = 0.12;      // chance the floor just drops out (or the fog lifts)
const TRIES = 14;         // drafts per sentence; the best-sounding one wins

// Words that stay out of swapping together: never let a line mix these two.
const SEXUAL = /\b(twat\w*|cum|cums|cumming|fuck\w*|pecker\w*|puss\w*|cock\w*|dick\w*|cunt\w*|tit|tits|titt\w*|boob\w*|penis\w*|vagin\w*|vegina\w*|scrot\w*|testic\w*|anus|anal|nipple\w*|genital\w*|slut\w*|whore\w*|semen|sperm\w*|orgasm\w*|naked|nude\w*|crotch\w*|groin\w*|spank\w*|suck\w*|lick\w*|hump\w*|butt\w*|ass|asses|asshole\w*|breast\w*|sex\w*|erotic\w*|horny|panties|thong\w*|rape\w*|molest\w*|sensual\w*|lust\w*|seduc\w*|kiss\w*|virgin\w*|strip\w*|undress\w*|fondl\w*|grope\w*|lover\w*|booby|undies|underwear|sweaty)\b/i;
const YOUNG = /\b(bab(y|ies)|kids?|child\w*|boy\w*|girl\w*|infant\w*|toddler\w*|teen\w*|fetus\w*|nephews?|nieces?|sons?|daughters?|minors?|youth\w*|pupils?|students?|school\w*|kinder\w*|preschool\w*|young\w*|junior\w*|juvenile\w*|lad|lads|lass|orphan\w*|newborn\w*|puberty|pubescent|adolescen\w*|underage\w*|grand(son|daughter|child)\w*|cub|tyke\w*)\b/i;
const BAD_INVENTED = /(nigg|fagg?|kike|spic|chink|coon|tard|trann|dyke|gook|rape|jew|nazi|paki|pedo|slave|child|baby|boy|girl|kid|teen|infan)/;

// Crooked prepositions: the book's own stacks plus a few of its relatives
const UPS = ['up', 'down', 'out', 'off', 'over', 'on', 'along', 'around'];
const INS = ['into', 'upon', 'under', 'in', 'through', 'between', 'behind', 'onto', 'beneath', 'towards', 'against'];
const PREPS = /^(in|into|on|onto|at|with|by|from|through|over|upon|under|for|around|behind|inside)$/;

const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const cap = s => s.replace(/[a-z]/i, c => c.toUpperCase());
function weighted(obj) {
  const e = Object.entries(obj);
  let r = Math.random() * e.reduce((a, x) => a + x[1], 0);
  for (const [k, w] of e) if ((r -= w) <= 0) return k;
  return e[e.length - 1][0];
}

// Compact yes/no word lists: "is this in the dictionary?" / "is this phrase in the book?"
const rime = q => q.v[q.v.length - 1] + ':' + q.e;

class Bloom {
  constructor([b64, bits, k]) {
    this.b = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    this.bits = bits; this.k = k;
  }
  static hash(s, seed) {
    let x = 2166136261 ^ seed;
    for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
    x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995);
    return (x ^ x >>> 15) >>> 0;
  }
  has(s) {
    for (let i = 0; i < this.k; i++) {
      const p = Bloom.hash(s, i * 7919) % this.bits;
      if (!(this.b[p >> 3] & 1 << (p & 7))) return false;
    }
    return true;
  }
}

class MustardMilkGenerator {
  constructor(m) {
    this.gibberish = 0.12; this.sense = 0.5; this.tide = 0.5; this.person = null;
    const D = this.dim = m.dim, bytes = b => Int8Array.from(atob(b), ch => ch.charCodeAt(0));
    const raw = bytes(m.vec), near = Object.create(null);
    // What suits what: verbs and their objects, adjectives and their nouns
    this.fit = {};
    for (const r in m.fit) this.fit[r] = Float32Array.from(bytes(m.fit[r][1]), x => x * m.fit[r][0]);
    m.vw.split(' ').forEach((w, i) => { near[w] = Float32Array.from(raw.subarray(i * D, i * D + D), x => x / 127); });
    this.lex = {}; this.byWord = Object.create(null);
    for (const t in m.lex) {
      this.lex[t] = m.lex[t].map(([w, f, p, v, s, c, e, x, tr]) =>
        ({ w, t, p, x, f: Math.sqrt(f), v: v.split('.'), s, c, e, tr, m: near[w.toLowerCase()] }));
      for (const o of this.lex[t]) (this.byWord[o.w.toLowerCase()] ??= []).push(o);
    }
    this.shapes = m.sk.map((s, i) => Object.assign(s.split(' '), {
      orig: m.og[i].split(' '),
      rel: m.rl[i] ? m.rl[i].split(' ').map(x => [x[0], ...x.slice(1).split('-').map(Number)]) : [],
    }));
    this.clear = m.ck.map(i => this.shapes[i]);
    // Subjects a passage can be about
    this.subjects = this.lex.NN.concat(this.lex.NNS).filter(o => o.m && o.f > 1.3 && !o.x);
    this.byEnd = {};
    for (const s of this.shapes) (this.byEnd[s[s.length - 1].slice(-1)] ??= []).push(s);
    this.moves = m.mv; this.homes = m.home; this.shockAt = m.shock;
    this.dict = new Bloom(m.dict); this.grams = new Bloom(m.grams);
    this.paras = m.paras;
    // Word-building: letter patterns, invented words counted triple
    this.chain = {};
    const learn = (w, n) => {
      const s = '^^^' + w + '$';
      for (let i = 3; i < s.length; i++) for (let k = 0; k < n; k++) (this.chain[s.slice(i - 3, i)] ??= []).push(s[i]);
    };
    m.inv.filter(w => w.length < 12).forEach(w => learn(w, 3)); m.rare.forEach(w => learn(w, 1));
    this.parts = m.inv.concat(m.rare).filter(w => w.length < 11);
    this.recent = []; this.context = '';
    this.rimes = {};
    for (const t in this.lex) for (const o of this.lex[t]) if (o.e) (this.rimes[rime(o)] ??= []).push(o);
    this.goodRimes = Object.entries(this.rimes).filter(([, a]) => a.length > 11).map(([k]) => k);
    this.sincere = this.lex.RB.filter(o => /[a-z]{3}ly$/.test(o.w));
    this.newPassage();
  }

  newPassage() {
    this.last = null; this.memory = []; this.trail = []; this.home = weighted(this.homes); this.lead = null;
    this.tide = this._tideTo(Math.random()); this.person = null;
    this.topic = pick(this.subjects).m.slice();
  }

  _tideTo(x) { return Math.max(0, Math.min(1, x + (this.sense - 0.5) * 1.1)); }
  _turnTide() {
    const base = this._tideTo(0.5);
    this.tide = chance(LET_GO) ? this._tideTo(Math.random())
      : Math.max(0, Math.min(1, base + (this.tide - base) * TIDE_HOLDS + (Math.random() - 0.5) * 2 * TIDE_SWING));
  }

  // ── Inventing words ──
  _spell() {
    let s = '^^^';
    for (let i = 0; i < 14; i++) { const c = pick(this.chain[s.slice(-3)]); if (c === '$') break; s += c; }
    return s.slice(3);
  }
  // Two words welded where their letters overlap: crap + punctual
  _weld() {
    const a = pick(this.parts), i = 2 + Math.floor(Math.random() * 4), j = a.slice(i, i + 2);
    if (j.length < 2) return '';
    for (let t = 0; t < 30; t++) {
      const b = pick(this.parts), k = b.indexOf(j, 1);
      if (b !== a && k > 0 && b.length - k > 3) return a.slice(0, i) + b.slice(k);
    }
    return '';
  }
  invent(tag = 'NN', vowel = null, onset = null, tail = null) {
    const ends = { NNS: ['s'], VBZ: ['s'], VBG: ['ing'], VBD: ['ed'], VBN: ['ed'], RB: ['ly'] }[tag];
    let best = null, bestScore = -1;
    for (let t = 0; t < 60; t++) {
      let w = chance(0.5) ? this._weld() : this._spell();
      if (!w) continue;
      if (ends && !w.endsWith(ends[0])) {
        w = w.replace(/(ing|ed|ly|s|e|y)+$/, '');
        w += /(s|sh|ch|x|z)$/.test(w) && ends[0] === 's' ? 'es' : ends[0];
      } else if (!ends && /(ing|ed|[^s]s)$/.test(w)) continue;
      if (w.length < 4 || w.length > 11 || !/^([aeiouy]|[bcdfghjklmnprstvwyz][aeiouy]|qu|[bcfgp][lr][aeiouy]|[dtw]r[aeiouy]|s[cklmnptw][aeiouy]|s[cpt]r[aeiouy]|spl[aeiouy]|(sh|ch|th|wh|ph|shr|thr)[aeiouy])/.test(w) || !/[aeiouy]/.test(w) || /(.)\1\1|[^aeiouy]{4}|[^aeiouylrnmshckt][^aeiouylrsht][^aeiouylrsh]|[aeiou]{4}/.test(w)) continue;
      if (this.dict.has(w) || BAD_INVENTED.test(w) || SEXUAL.test(w) || this.recent.includes(w)) continue;
      const q = guessSound(w);
      const score = Math.random() - (q.v.length > 3 ? 1.2 : 0) + (q.v.length === 2 ? 0.4 : 0) - Math.max(0, w.length - 8) * 0.25 + (vowel && q.v[q.s] === vowel ? 2 : 0) + (onset && q.c === onset ? 2 : 0) + (tail && w.slice(-2) === tail ? 3 : 0);
      if (score > bestScore) { best = { w, t: tag, p: -1, x: 0, f: 1, inv: 1, ...q }; bestScore = score; }
    }
    return best;
  }

  // ── Choosing a sentence shape ──
  _shape({ min = 2, max = 26, end = null, starts = null }) {
    const lucid = this.tide > 0.5;
    const fits = s => { const n = s.filter(x => !/^~?[.,!?…;:]+$/.test(x)).length; return n >= min && n <= max && (!starts || starts(s)); };
    let pool = end ? this.byEnd[end] : this.shapes;
    if (lucid) {
      let c = this.clear.filter(s => (!end || s[s.length - 1].slice(-1) === end) && fits(s));
      const same = this.person && chance(0.55) ? c.filter(s => s[0] === this.person) : []; // stay with whoever this is about
      if (same.length > 7) c = same;
      if (c.length > 7) return pick(c);
    }
    let a = null;
    for (let i = 0; i < 80 && !a; i++) { const s = pick(pool); if (fits(s)) a = s; }
    if (!a) a = pick(pool.filter(fits).length ? pool.filter(fits) : pool);
    // Splice: start one shape, finish with another that shares a joint
    if (chance(0.55 * (1 - this.tide))) {
      const joints = a.map((x, i) => i > 1 && i < a.length - 2 && /^(~,|and|but|of|with|in|that|for|to|on|the|a|my|your)$/.test(x) ? i : -1).filter(i => i > 0);
      if (joints.length) {
        const i = pick(joints);
        for (let t = 0; t < 40; t++) {
          const b = pick(pool), k = b.indexOf(a[i], 1);
          if (b === a || k < 1 || k > b.length - 3) continue;
          const c = a.slice(0, i).concat(b.slice(k));
          if (fits(c)) return c;
        }
      }
    }
    return a;
  }

  // "Heck into your bun" becomes "heck up into your bun"
  _crook(shape) {
    const s = Object.assign(shape.slice(), { orig: shape.orig, rel: shape.rel }), spots = [];
    const verb = x => /^\|VB/.test(x || ''), object = x => /^(the|a|an|my|your|his|her|our|their|this|that|\|NN|\|JJ|\|NNP|\|NNS)$/.test(x || '');
    for (let i = 1; i < s.length - 1; i++) {
      if (PREPS.test(s[i]) && object(s[i + 1]) && !PREPS.test(s[i - 1])) spots.push([i, 1]);
      else if (verb(s[i - 1]) && object(s[i])) spots.push([i, 0]);
    }
    if (!spots.length) return s;
    const [i, cut] = pick(spots);
    s.splice(i, cut, ...(chance(0.7) ? [pick(UPS), pick(INS)] : [pick(INS)]));
    if (chance(0.3) && this.sincere.length) s.splice(s.length - 1, 0, ...(chance(0.5) ? ['~,', pick(this.sincere).w] : [pick(this.sincere).w]));
    return s;
  }

  _nextLead() {
    const w = { ...CONDUCTORS };
    if (this.lead) w[this.lead] *= 0.45;              // don't hog the baton
    if (this.trail.some(t => t.includes('rhyme'))) w.rhyme = 0;
    if (!this.last) { w.mirror = 0; w.echo = 0; }     // nothing to answer yet
    w.gibberish *= Math.min(3, this.gibberish / 0.12) * 2 * (1 - this.tide);
    w.crooked *= 1.5 - this.tide;
    w.consonants *= 1.4 - this.tide * 0.8;
    return weighted(w);
  }

  // ── One draft ──
  _draft(shape, lead, opts) {
    const slots = shape.map((x, i) => [x, i]).filter(([x]) => x.replace('~', '')[0] === '|');
    const n = slots.length, tide = this.tide, sense = Math.max(0, tide - 0.25) / 0.75;
    const like = (a, b) => { let s = 0; if (a && b) for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
    const topic = Math.hypot(...this.topic) || 1;
    const tail = pick(this.goodRimes); let bent = null, rhymed = 0;
    const swapAt = chance(HANDOFF) && n > 3 ? 1 + Math.floor(Math.random() * (n - 2)) : n;
    let lead2 = lead;
    while (swapAt < n && (lead2 === lead || lead2 === 'mirror' || lead2 === 'crooked' || lead2 === 'rhyme')) lead2 = weighted(CONDUCTORS);
    const has = c => lead === c || (swapAt < n && lead2 === c);
    const shockSlot = has('shock') ? Math.min(n - 1, Math.floor((+weighted(Object.fromEntries(this.shockAt.map((v, i) => [i, v]))) + Math.random()) / 5 * n)) : -1;
    const alliter = pick(['B', 'P', 'M', 'S', 'K', 'T', 'D', 'F', 'G', 'L', 'R', 'W', 'H', 'CH', 'SH']);
    const echoWord = has('echo') || opts.seeds ? (opts.seeds || this.memory.slice(-8)) : [];
    let echoed = false, prev = null, prev2 = null;
    const chosen = {}, used = new Set(), at_ = [];
    const D = this.dim, again = this.last && this.last.shape === shape;

    slots.forEach(([raw, at], k) => {
      const tag = raw.replace(/^~?\||\+$/g, ''), object = raw.endsWith('+'), who = k < swapAt ? lead : lead2;
      const pool = this.lex[tag];
      const final = k === n - 1;
      // The melody: which vowel does the ear want next?
      let want = opts.vowels ? opts.vowels[k % opts.vowels.length] : null;
      if (!want && final && chance(HOME_VOWEL)) want = this.home;
      if (!want && prev) want = weighted(this.moves[prev.v[prev.s]] || this.homes);
      let word = null;
      // What must this word get along with?
      const ties = [];
      if (sense) for (const [r, h, d] of shape.rel || []) {
        const other = k === d ? at_[h] : k === h ? at_[d] : null;
        if (!other || !other.m) continue;
        const M = this.fit[r], v = new Float32Array(D);
        for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) {
          if (k === d) v[j] += other.m[i] * M[i * D + j]; else v[i] += M[i * D + j] * other.m[j];
        }
        ties.push(v);
      }
      // Clear lines keep some of the book's own words, mostly verbs, as a spine
      if (sense && shape.orig && k !== shockSlot && chance(sense * (/^VB/.test(tag) ? 0.75 : tag === 'NNP' ? 0.05 : 0.2) * (again ? 0.35 : 1))) {
        word = (this.byWord[(shape.orig[k] || '').toLowerCase()] || []).find(o => o.t === tag && !used.has(o.w.toLowerCase())) || null;
      }

      if (!word && !echoed && echoWord.length && !(who === 'shock' && k === shockSlot)) {
        const c = echoWord.filter(o => o.t === tag && !used.has(o.w));
        if (c.length) { word = pick(c); echoed = true; }
        else if (tag === 'NNS') { // bathroom... bathrooms
          const one = echoWord.filter(o => o.t === 'NN' && /[a-z]{3}[^sxzhyf]$/.test(o.w));
          if (one.length) { const o = pick(one); word = { ...o, w: o.w + 's', t: 'NNS', e: o.e + 'Z' }; echoed = true; }
        }
      }
      const pInv = Math.min(1, this.gibberish * (who === 'gibberish' ? 3.5 : 0.7) * (prev && prev.inv ? 2.2 : 1) * 3 * (1 - tide) ** 2);
      if (!word && k !== shockSlot && tag !== 'UH' && chance(pInv)) {
        // Invented words travel in bursts and often share an ending
        word = this.invent(tag, want, who === 'consonants' ? alliter : null, bent);
        if (word && !bent && chance(0.6)) bent = word.w.slice(-2);
        if (word && tag === 'NNP') word.w = cap(word.w);
      }
      if (!word && who === 'rhyme' && k !== shockSlot && (final || k % 2 === n % 2)) {
        const c = this.rimes[tail].filter(o => o.t === tag && !used.has(o.w.toLowerCase()) && !this.recent.includes(o.w));
        if (c.length) { word = pick(c); rhymed++; }
      }
      if (!word) {
        let best = -1e9;
        for (let i = 0; i < 16 + sense * 70; i++) {
          let o = pick(pool);
          if (k === shockSlot) { const r = pool.filter(x => x.x); if (r.length) o = pick(r); }
          if (used.has(o.w.toLowerCase())) continue;
          const v = o.v[o.s];
          let s = Math.random() * 1.2 + Math.min(o.f, 2) * 0.15;
          s += (v === want ? 1 : 0) * (who === 'vowels' ? 2.6 : 0.5);
          if (who === 'consonants') s += o.c === alliter ? 2.4 : 0;
          if (sense) { // words that belong together, but not twins
            const t = like(o.m, this.topic) / topic, near = prev ? like(o.m, prev.m) : 0;
            s += sense * (3 * t + (ties.length ? 0.8 : 2.5) * (near > 0.72 ? -near : near) + (o.m ? 0 : -2.5));
            for (const v of ties) s += sense * 2 * like(o.m, v);
            if (/^VB/.test(tag) && !(o.tr & (object ? 1 : 2))) s -= 4 * sense; // "eat a bun", not "sleep a bun"
          }
          if (prev) {
            const a = o.v.length, b = prev.v.length;
            if (who === 'rhythm') s += (a === 1) !== (b === 1) ? 1.8 : -0.6;
            else s += Math.max(a, b) >= 4 && Math.min(a, b) === 1 ? -0.4 : 0;
            if (o.e && o.e === prev.e && o.v[o.v.length - 1] === prev.v[prev.v.length - 1]) s += 0.3; // a passing rhyme
            if (prev2 && prev2.v[prev2.s] === v && prev.v[prev.s] === v) s -= 1.5;   // three alike is a rut
            if (o.p >= 0 && Math.abs(o.p - prev.p) < 3) s -= 1.2 * (1 - sense);                     // they already met in the book
          }
          if (this.recent.includes(o.w)) s -= 2.5;
          if (o.x && k !== shockSlot) s -= 0.5;
          if (s > best) { best = s; word = o; }
        }
      }
      word ||= pick(pool);
      chosen[at] = at_[k] = word; used.add(word.w.toLowerCase());
      prev2 = prev; prev = word;
    });
    return { shape, chosen, leads: swapAt < n ? [lead, lead2] : [lead], words: Object.values(chosen), echoed, rhymed };
  }

  _render(d) {
    let text = '';
    d.shape.forEach((x, i) => {
      const glue = x[0] === '~';
      const w = d.chosen[i] ? d.chosen[i].w : x.replace('~', '');
      text += (glue || !text ? '' : ' ') + w;
    });
    text = text.replace(/\bi\b/g, 'I').replace(/\b(a|an) ([a-z]+)/gi, (_, art, w) => {
      const an = /^(?!uni|use|usu|eu|one|once|u[a-z]i)[aeiou]/i.test(w) || /^(hour|honest|honor|heir)/i.test(w);
      return (art[0] === 'A' ? 'A' : 'a') + (an ? 'n' : '') + ' ' + w;
    });
    return cap(text).replace(/\s+([.,!?…;:])/g, '$1').replace(/([.!?])\.$/, '$1').replace(/,([.!?…])/g, '$1');
  }

  // Longest run of words shared with the book is held to four.
  _copies(text) {
    const w = text.toLowerCase().match(/[a-z']+/g) || [];
    for (let i = 0; i + 5 <= w.length; i++) if (this.grams.has(w.slice(i, i + 5).join(' '))) return true;
    return false;
  }

  _music(d) {
    const k = d.words; let s = 0;
    for (let i = 1; i < k.length; i++) {
      const a = k[i - 1], b = k[i];
      if (a.v[a.s] === b.v[b.s]) s += 0.5;
      if (a.v.length !== b.v.length) s += 0.2;
      if (d.leads.includes('consonants') && a.c && a.c === b.c) s += 1;
      if (d.leads.includes('vowels') && a.v[a.s] === b.v[b.s]) s += 0.6;
    }
    s /= Math.max(1, k.length - 1);
    const z = k[k.length - 1];
    if (z && z.v[z.v.length - 1] === this.home) s += 0.3;
    if (d.leads.includes('echo') && !d.echoed) s -= 1;
    if (d.leads.includes('rhyme')) s += Math.min(3, d.rhymed) * 0.7 - 1;
    return s + Math.random() * 0.4;
  }

  sentence(opts = {}) {
    if (!opts.retry) this._turnTide();
    let lead = opts.lead || this._nextLead();
    let best = null, bestScore = -1e9;
    for (let t = 0; t < TRIES * 4 && (t < TRIES || !best); t++) {
      let shape;
      if (lead === 'mirror' && this.last && !opts.starts) {
        shape = this.last.shape;
        if (shape.length > 9 || chance(0.4)) { // keep the opening, change the road
          const open = shape.slice(0, 3).join(' ');
          const kin = this.shapes.filter(s => s !== shape && s.slice(0, 3).join(' ') === open);
          if (kin.length) shape = pick(kin);
        }
      } else {
        const mood = this.last && this.last.shape[this.last.shape.length - 1].slice(-1);
        const end = opts.end || (mood && mood !== '.' && chance(MOOD_HOLDS) ? mood : null);
        shape = this._shape({ ...opts, end });
      }
      if (lead === 'crooked') shape = this._crook(shape);
      const d = this._draft(shape, lead, opts);
      d.text = this._render(d);
      const near = this.context + ' ' + (this.last ? this.last.text + ' ' : '') + d.text;
      if (this._copies(d.text) || (SEXUAL.test(near) && YOUNG.test(near))) continue;
      const s = this._music(d);
      if (s > bestScore) { best = d; bestScore = s; }
    }
    if (!best) return this.sentence({ ...opts, retry: true, lead: 'vowels', starts: null });
    this.last = best; this.lead = lead;
    this.trail.push(best.leads.join(' > ') + ' ' + Math.round(this.tide * 100));
    if (/^(i|you|he|she|we|they|it)$/i.test(best.shape[0])) this.person = best.shape[0];
    const about = best.words.filter(o => o.m && /^NN/.test(o.t)); // the subject moves with what was said
    if (about.length) this.topic = this.topic.map((x, i) => 0.7 * x + 0.3 * about.reduce((a, o) => a + o.m[i], 0) / about.length);
    this.memory.push(...best.words.filter(o => o.w.length > 3));
    this.recent.push(...best.words.map(o => o.w));
    if (this.recent.length > 160) this.recent.splice(0, this.recent.length - 160);
    return best.text;
  }

  generateSentence(max = 26) { return this.sentence({ max }); }

  _name() {
    const ghosts = ['Cheddarowe-Supreme', 'Nevada Joe', 'Foamy David', 'Uncle Toadhammer', 'Conejo Rob', 'Peach Lester', 'Magpie', 'Showercats Dupreme', 'Brown Mustard David'];
    if (chance(0.45)) return pick(ghosts);
    const first = chance(0.5) ? cap(this.invent('NN').w) : pick(['Uncle', 'Lady', 'Doctor', 'Captain', 'Aunt', 'Mister', 'Old', 'Foamy', 'Thin', 'Professor']);
    return first + ' ' + cap(this.invent('NN').w);
  }

  // Returns [{ text, trail }]: trail is who conducted, line by line
  passage(style = 'mixed') {
    let p;
    do p = this._passage(style); while (SEXUAL.test(p.text) && YOUNG.test(p.text));
    return p;
  }

  _passage(style) {
    this.newPassage();
    const out = [];
    const say = o => out.push(this.sentence(o));
    if (style === 'list_rant') {
      say({ min: 2, max: 6 });
      for (let i = 0; i < 4; i++) say({ min: 2, max: 6, lead: chance(0.6) ? 'mirror' : undefined });
    } else if (style === 'question_barrage') {
      for (let i = 0; i < 3; i++) say({ max: 15, end: '?' });
    } else if (style === 'character_scene') {
      const name = this._name();
      const he = pick(['He', 'She']);
      const drop = s => s.replace(/^(He|She)\b/, name);
      const third = s => /^(he|she)$/.test(s[0]);
      out.push(drop(this.sentence({ min: 5, max: 20, starts: third })));
      for (let i = 0; i < 2; i++) out.push(this.sentence({ min: 4, max: 20, starts: third }).replace(/^(He|She)\b/, he));
      if (chance(0.5)) say({ max: 8 });
    } else if (style === 'refrain') {
      const ref = chance(0.35) ? pick(['Until I get home.', 'Showercats Dupreme.', 'Disperse before me.', 'Magpie magpie magpie.']) : this.sentence({ min: 2, max: 4 });
      for (let i = 0; i < 2; i++) say({ max: 13 });
      out.push(ref); say({ max: 13 }); out.push(ref); say({ max: 7 }); out.push(ref);
    } else {
      const n = 3 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) say({});
    }
    return { text: out.join(' '), trail: this.trail.slice() };
  }

  generateStyled(style = 'mixed', count = 3) {
    return Array.from({ length: count }, () => this.passage(style));
  }

  // ── Chat: listen to the sound of what was said, answer in kind ──
  generateChatResponse(msg) {
    this.newPassage();
    this.context = msg;
    const words = (msg.toLowerCase().match(/[a-z']+/g) || []).filter(w => w.length > 2);
    const strange = words.filter(w => !this.dict.has(w));
    const keep = this.gibberish;
    if (words.length) this.gibberish = Math.min(1, Math.max(keep, strange.length / words.length));
    const heard = words.filter(w => w.length > 3).map(w => (this.byWord[w] ? this.byWord[w][0] : guessSound(w))).map(q => q.v[q.s]);
    const about = words.map(w => (this.byWord[w] || []).find(o => o.m && /^NN/.test(o.t))).find(Boolean);
    if (about) this.topic = about.m.slice();              // stay on their subject
    if (strange.length > words.length / 2) this.tide = 0; // nonsense in, nonsense out
    if (heard.length) this.home = heard[heard.length - 1];
    const common = /^(what|this|that|with|from|have|your|about|think|know|like|want|need|tell|make|give|some|when|where|which|there|they|them|then|just|really|would|could|should|does|been|were|will|very|much|more|speaking|hello|into|also|here)$/;
    const safe = w => w.length > 3 && !w.includes("'") && !common.test(w) && !BAD_INVENTED.test(w);
    const seeds = words.filter(safe).flatMap(w => this.byWord[w] || (this.dict.has(w) ? [] : [{ w, t: 'NN', p: -1, x: 0, f: 1, ...guessSound(w) }]));
    const out = [];
    const n = 2 + Math.floor(Math.random() * 3);
    const ask = msg.trim().endsWith('?'), loud = msg.trim().endsWith('!');
    for (let i = 0; i < n; i++) {
      const o = { max: loud ? 9 : 16 };
      if (seeds.length && i < 2) {
        o.seeds = seeds;
        const tags = seeds.map(s => s.t);
        o.starts = s => s.some(x => tags.includes(x.replace(/^~?\||\+$/g, '')) && x.includes('|'));
      }
      if (heard.length > 1 && i === 0) o.vowels = heard;     // hum their tune back
      if (ask && i === 0) o.end = '.';                       // answer with confidence
      if (loud && i === 0) o.end = '!';
      out.push(this.sentence(o));
    }
    this.gibberish = keep; this.context = '';
    const hi = /^(hi|hello|hey|yo|sup|greetings|howdy)\b/i.test(msg.trim());
    return (hi ? this._name() + ' says: ' : '') + out.join(' ');
  }
}


// ── Style Definitions ───────────────────────────────────────

const STYLES = [
  { id: 'mixed', name: 'Mixed Nonsense', desc: 'General Mustard & Milk style' },
  { id: 'list_rant', name: 'List Rant', desc: '"I piss bacon. I eat steel."' },
  { id: 'question_barrage', name: 'Question Barrage', desc: 'Rhetorical nonsense questions' },
  { id: 'character_scene', name: 'Character Scene', desc: 'Named character micro-narratives' },
  { id: 'refrain', name: 'Refrain', desc: 'Build-up with repeated anchors' },
  { id: 'chat', name: 'Chat', desc: 'Talk to the nonsense machine' },
];


// ── UI Controller ───────────────────────────────────────────

let generator = null;
let currentStyle = 'mixed';
let outputs = []; // [{style, styleName, text}, ...]
let chatMessages = []; // [{role: 'user'|'machine', text}]
let showingAbout = false;
let chatMode = false;

function init() {
  // Show loading
  const outputEl = document.getElementById('output');
  outputEl.innerHTML = '<div class="loading">Loading model\u2026</div>';

  // Disable generate
  document.getElementById('btn-generate').disabled = true;

  // Load model
  fetch('model.json?v=3')
    .then(r => r.json())
    .then(data => {
      generator = new MustardMilkGenerator(data);
      generator.sense = document.getElementById('senseSlider').value / 100;
      generator.gibberish = document.getElementById('gibSlider').value / 100;
      document.getElementById('btn-generate').disabled = false;
      showEmpty();
    })
    .catch(err => {
      outputEl.innerHTML = '<div class="loading">Error loading model: ' + err.message + '</div>';
    });

  // Wire up style buttons
  document.querySelectorAll('.style-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentStyle = btn.dataset.style;
      document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setChatMode(currentStyle === 'chat');
    });
  });

  // Wire up slider
  const slider = document.getElementById('countSlider');
  const countDisplay = document.getElementById('countDisplay');
  slider.addEventListener('input', () => {
    countDisplay.textContent = slider.value;
  });

  // Gibberish slider: 0 = real words only, 100 = full Bung Bung Diopento
  const gib = document.getElementById('gibSlider');
  gib.addEventListener('input', () => {
    document.getElementById('gibDisplay').textContent = gib.value;
    if (generator) generator.gibberish = gib.value / 100;
  });

  // Sense slider: where the tide sits. 0 = adrift, 100 = nearly lucid
  const sense = document.getElementById('senseSlider');
  sense.addEventListener('input', () => {
    document.getElementById('senseDisplay').textContent = sense.value;
    if (generator) generator.sense = sense.value / 100;
  });

  // Wire up buttons
  document.getElementById('btn-generate').addEventListener('click', generate);
  document.getElementById('btn-clear').addEventListener('click', clearAll);
  document.getElementById('btn-about').addEventListener('click', toggleAbout);

  // Keyboard shortcut (not in chat mode)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !chatMode && !e.target.matches('input, textarea, button')) {
      e.preventDefault();
      generate();
    }
  });
}

function showEmpty() {
  showingAbout = false;
  const outputEl = document.getElementById('output');
  if (!generator) return;
  const teaser = generator.generateSentence(12, 1.1);
  outputEl.innerHTML =
    '<div class="empty-state">' +
      '<div class="empty-title">SELECT A STYLE AND GENERATE</div>' +
      '<div class="empty-teaser">' + escapeHTML(teaser) + '</div>' +
    '</div>';
}

function generate() {
  if (!generator) return;
  showingAbout = false;
  const count = parseInt(document.getElementById('countSlider').value);
  const styleName = STYLES.find(s => s.id === currentStyle).name;
  const results = generator.generateStyled(currentStyle, count);

  // Prepend new items
  const newItems = results.map(r => ({ style: currentStyle, styleName, text: r.text, trail: r.trail }));
  outputs = newItems.concat(outputs);

  renderOutputs();

  // Show clear button
  const clearBtn = document.getElementById('btn-clear');
  clearBtn.style.display = 'block';
  clearBtn.textContent = 'CLEAR ALL (' + outputs.length + ')';
}

function renderOutputs() {
  const outputEl = document.getElementById('output');
  outputEl.innerHTML = '';

  outputs.forEach((item, i) => {
    if (i > 0) {
      const sep = document.createElement('div');
      sep.className = 'output-separator';
      sep.textContent = '\u2500'.repeat(60);
      outputEl.appendChild(sep);
    }

    const div = document.createElement('div');
    div.className = 'output-item';

    const label = document.createElement('div');
    label.className = 'output-style-label';
    label.textContent = '  ' + item.styleName;
    label.title = 'Conducted by: ' + item.trail.join(' | ');

    const text = document.createElement('div');
    text.className = 'output-text';
    text.textContent = item.text;
    text.title = 'Click to copy';
    text.addEventListener('click', () => copyText(text, item.text));

    div.appendChild(label);
    div.appendChild(text);
    outputEl.appendChild(div);
  });

  outputEl.scrollTop = 0;
}

function copyText(el, text) {
  navigator.clipboard.writeText(text).then(() => {
    el.classList.add('copied');
    const genBtn = document.getElementById('btn-generate');
    const orig = genBtn.textContent;
    genBtn.textContent = 'COPIED';
    setTimeout(() => {
      el.classList.remove('copied');
      genBtn.textContent = orig;
    }, 1000);
  });
}

function clearAll() {
  outputs = [];
  showEmpty();
  document.getElementById('btn-clear').style.display = 'none';
}

function toggleAbout() {
  if (showingAbout) {
    if (outputs.length > 0) {
      renderOutputs();
    } else {
      showEmpty();
    }
    showingAbout = false;
    return;
  }

  showingAbout = true;
  const outputEl = document.getElementById('output');
  const aboutContent = document.getElementById('about-content');
  outputEl.innerHTML = aboutContent.innerHTML;
  outputEl.scrollTop = 0;
}

// ── Chat Mode ────────────────────────────────────────────────

function isMobile() {
  return window.innerWidth <= 768;
}

function setChatMode(enabled) {
  chatMode = enabled;
  const countRow = document.querySelector('.count-row:not(.gib-row)');
  const genBtn = document.getElementById('btn-generate');
  const clearBtn = document.getElementById('btn-clear');
  const mobileChat = document.getElementById('mobile-chat');

  // Find the SAMPLES label
  const samplesEl = document.getElementById('samples-label');

  if (enabled) {
    // Hide generate controls
    if (samplesEl) samplesEl.style.display = 'none';
    countRow.style.display = 'none';
    genBtn.style.display = 'none';
    clearBtn.style.display = 'none';
    showingAbout = false;
    showChatUI();
  } else {
    // Restore generate controls
    if (samplesEl) samplesEl.style.display = '';
    countRow.style.display = '';
    genBtn.style.display = '';
    clearBtn.style.display = outputs.length > 0 ? 'block' : 'none';
    // Clear mobile chat container
    mobileChat.innerHTML = '';
    mobileChat.style.display = 'none';
    // Restore output panel
    if (outputs.length > 0) {
      renderOutputs();
    } else {
      showEmpty();
    }
  }
}

function buildChatElements(container) {
  container.innerHTML = '';

  // Chat history area
  const history = document.createElement('div');
  history.id = 'chat-history';
  history.className = 'chat-history';

  if (chatMessages.length === 0) {
    const welcome = document.createElement('div');
    welcome.className = 'chat-welcome';
    const teaser = generator ? generator.generateSentence(12, 1.1) : '';
    welcome.textContent = teaser;
    history.appendChild(welcome);
  } else {
    chatMessages.forEach(msg => {
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble chat-' + msg.role;
      bubble.textContent = msg.text;
      if (msg.role === 'machine') {
        bubble.title = 'Click to copy';
        bubble.addEventListener('click', () => copyText(bubble, msg.text));
      }
      history.appendChild(bubble);
    });
  }

  // Input row
  const inputRow = document.createElement('div');
  inputRow.className = 'chat-input-row';

  const input = document.createElement('input');
  input.type = 'text';
  input.id = 'chat-input';
  input.className = 'chat-input';
  input.placeholder = 'Type something...';
  input.autocomplete = 'off';

  const sendBtn = document.createElement('button');
  sendBtn.className = 'chat-send';
  sendBtn.textContent = 'SEND';
  sendBtn.addEventListener('click', sendChat);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendChat();
    }
  });

  inputRow.appendChild(input);
  inputRow.appendChild(sendBtn);

  container.appendChild(history);
  container.appendChild(inputRow);

  // Scroll to bottom and focus input
  history.scrollTop = history.scrollHeight;
  setTimeout(() => input.focus(), 50);
}

function showChatUI() {
  if (isMobile()) {
    // On mobile: render chat inline in the left panel
    const mobileChat = document.getElementById('mobile-chat');
    mobileChat.style.display = 'block';
    buildChatElements(mobileChat);
    // Clear right panel
    const outputEl = document.getElementById('output');
    outputEl.innerHTML = '';
  } else {
    // On desktop: render chat in the right panel
    const mobileChat = document.getElementById('mobile-chat');
    mobileChat.innerHTML = '';
    mobileChat.style.display = 'none';
    const outputEl = document.getElementById('output');
    buildChatElements(outputEl);
  }
}

function sendChat() {
  if (!generator || !chatMode) return;
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;

  // Add user message
  chatMessages.push({ role: 'user', text: text });

  // Generate response
  const response = generator.generateChatResponse(text);
  chatMessages.push({ role: 'machine', text: response });

  // Re-render
  showChatUI();
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Initialize on DOM ready ─────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
