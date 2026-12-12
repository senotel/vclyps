/* ═══════════════════════════════════════════════════════════
   next/autopick.js: Let Ethlenos pick (0.120.0)
   window.EthAutoPick (and module.exports, so the tests and the eval run it in Node)

   The creator adds a video, however rough, and Ethlenos suggests the Auto template that fits it:
     1  clean     the app's own Reduce noise and Enhance voice on a COPY of the sound, quiet speech levelled
                  (the project is never touched)
     2  listen    the app's caption model on that copy: timed words
     3  look      cheap facts: length, upright or wide, one take or already cut (from a few small frames),
                  how many faces (only if the face model is already loaded; otherwise this is skipped)
     4  cues      what is said, scored per template from the cue table below (fuzzy, numbers as words or digits)
     5  ask       one cheap AI call (askTemplate) with the words, the facts, the cue scores and a line per
                  template; it answers the top 3 with a confidence and a reason each
     6  decide    sure (clearly ahead) → that template's run; not sure → the top 3 to choose from; nothing
                  fits → the plain Talking video; no speech → say so and let the creator choose by hand
   The cue table is keyed by template id and lives here, not in the template files.
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  "use strict";

  /* ── words to tokens: lower case, no punctuation, numbers as digits ("one hundred and forty" → 140,
     "$10" → 10 dollar, "8/10" → 8 out of 10), so "ten" and "10" read the same ── */
  const ONES = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const ORD = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth" };
  const SAME = { vs: "versus", v: "versus", bucks: "dollar", buck: "dollar", dollars: "dollar", usd: "dollar", okay: "ok", "10s": "10", tens: "10",
    cals: "calories", cal: "calories", kcal: "calories", grams: "gram", g: "gram", milligrams: "milligram", mg: "milligram" };

  // one heard word into its pieces
  function pieces(raw) {
    let s = String(raw || "").toLowerCase().replace(/[’'`]/g, "");
    s = s.replace(/(\d),(\d{3})/g, "$1$2")
      .replace(/\$\s*(\d+(?:\.\d+)?)/g, " $1 dollar ")
      .replace(/(\d+)\s*\/\s*(\d+)/g, " $1 out of $2 ")
      .replace(/(\d+)\s*%/g, " $1 percent ")
      .replace(/\b(\d)(st|nd|rd|th)\b/g, (m, n) => " " + (ORD[n] || n) + " ")
      .replace(/(\d)([a-z])/g, "$1 $2")
      .replace(/[^a-z0-9.+ ]+/g, " ")
      .replace(/\.(?!\d)/g, " ");
    return s.split(/\s+/).filter(Boolean).map((x) => SAME[x] || x);
  }

  // the transcript as tokens {t, wi}: wi is the heard word it came from (for the reason line)
  function tokens(words) {
    const raw = [];
    (words || []).forEach((w, wi) => pieces(w && (w.w != null ? w.w : w.text)).forEach((t) => raw.push({ t: t, wi: wi })));
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const t = raw[i].t;
      const isNum = (x) => x in ONES || x in TENS || x === "hundred" || x === "thousand";
      if (!(isNum(t) || (t === "a" && raw[i + 1] && (raw[i + 1].t === "hundred" || raw[i + 1].t === "thousand")))) { out.push(raw[i]); continue; }
      // a run of number words, as one number: "one hundred and forty" 140, "twenty five" 25; "three two one" stays three
      let total = 0, cur = 0, last = "", j = i;
      for (; j < raw.length; j++) {
        const x = raw[j].t;
        if (x === "a" && j === i) { cur = 1; last = "ones"; continue; }
        if (x === "and" && (cur >= 100 || total) && raw[j + 1] && (raw[j + 1].t in ONES || raw[j + 1].t in TENS)) continue;
        if (x in ONES) { if (last === "ones" || last === "teen" || (last === "tens" && ONES[x] >= 10)) break; cur += ONES[x]; last = ONES[x] >= 10 ? "teen" : "ones"; continue; }
        if (x in TENS) { if (last === "ones" || last === "tens" || last === "teen") break; cur += TENS[x]; last = "tens"; continue; }
        if (x === "hundred") { if (last === "hundred") break; cur = (cur || 1) * 100; last = "hundred"; continue; }
        if (x === "thousand") { total += (cur || 1) * 1000; cur = 0; last = "thousand"; continue; }
        break;
      }
      out.push({ t: String(total + cur), wi: raw[i].wi });
      i = j - 1;
    }
    return out;
  }

  // one edit apart (a swap counts as one), for misheard words
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  const isNumTok = (t) => /^\d+(\.\d+)?$/.test(t);
  // a word of a cue against a heard token: the same, a misheard spelling, or (with ~) the start of it
  function same(lit, t) {
    if (lit === "#") return isNumTok(t);
    if (lit === "_") return true;
    if (lit.slice(-1) === "~") {
      const st = lit.slice(0, -1);
      if (t.indexOf(st) === 0) return true;
      return st.length >= 5 && t.length >= st.length && dist(st, t.slice(0, st.length), 1) <= 1;
    }
    if (lit === t) return true;
    if (lit.length < 5 || isNumTok(t)) return false;
    return dist(lit, t, 2) <= (lit.length >= 9 ? 2 : 1);
  }

  /* A cue phrase: words split by spaces; a|b either word; # any number; _ any one word; x~ a word starting x;
     * a gap of up to 3 words, ** up to 10. Its words go through the same tokens() as the transcript. */
  function compile(phrase) {
    return String(phrase).trim().split(/\s+/).map((w) => {
      if (w === "*" || w === "**" || w === "#" || w === "_") return [w];
      return w.split("|").map((a) => {
        const tilde = a.slice(-1) === "~";
        const p = pieces(tilde ? a.slice(0, -1) : a);
        const t = tokens(p.map((x) => ({ w: x })))[0];
        return (t ? t.t : a) + (tilde ? "~" : "");
      });
    });
  }
  // where the pattern matches at token i: the index after the match, or -1. A word may also match two heard
  // tokens run together ("over rated" for overrated)
  function matchAt(toks, pat, i, k) {
    if (k === pat.length) return i;
    const alts = pat[k];
    if (alts[0] === "*" || alts[0] === "**") {
      const max = alts[0] === "*" ? 3 : 10;
      for (let g = 0; g <= max && i + g <= toks.length; g++) { const e = matchAt(toks, pat, i + g, k + 1); if (e >= 0) return e; }
      return -1;
    }
    if (i >= toks.length) return -1;
    for (const a of alts) {
      if (same(a, toks[i].t)) { const e = matchAt(toks, pat, i + 1, k + 1); if (e >= 0) return e; }
      if (a.length >= 6 && a !== "#" && toks[i + 1] && a.replace("~", "") === toks[i].t + toks[i + 1].t) { const e = matchAt(toks, pat, i + 2, k + 1); if (e >= 0) return e; }
    }
    return -1;
  }
  // every place a cue is heard, not overlapping: [{from, to}] in token indexes
  function find(toks, pats) {
    const hits = [];
    for (let i = 0; i < toks.length; i++) {
      for (const p of pats) {
        const e = matchAt(toks, p, i, 0);
        if (e > i) { hits.push({ from: i, to: e }); i = e - 1; break; }
      }
    }
    return hits;
  }

  /* ── the cue table, per template id ──
     Each cue: [phrases, weight, cap]. A template scores weight × (1 + 0.4 × (times heard − 1)), times capped.
     Weights: 3+ a phrase only that format uses; 1.5-2.5 strong; under 1 shared words that only help a little.
     fn cues look at the numbers themselves (a price ladder, many bids, a run of "or" pairs). */
  const CUES = {
    // 0.124.0 wave 2 (business templates): from each template's research transcripts (ethlenos-dev AT/examples/wave2/*/AUTOPICK.md)
    "tips-myth": [
      [["myth or fact", "fact or myth", "myth vs|versus fact", "fact vs|versus myth", "myth or truth", "true or false", "myth number~ #", "false myth~", "# myth~", "myth~ debunked", "debunk~ * myth~", "bust~ * myth~", "myth~ busted"], 3.0, 2],
      [["thats a myth", "its a myth", "this is a myth", "also a myth", "total myth", "complete myth", "biggest myth~", "common myth~", "myth~ i hear", "myth~ you believe"], 2.2, 2],
      [["myth~"], 0.8, 5],
      [["thats a fact", "its a fact", "this one is a fact", "that one is a fact", "its true", "thats true", "partly true", "kind of true", "kinda true"], 1.2, 3],
      [["not true", "thats false", "its false", "absolutely not", "also not true", "so not true", "thats not how", "the truth is", "actually"], 0.5, 4],
      [["got another myth", "another myth", "what myth~ should", "drop * in the comment~"], 0.6, 2]
    ],
    "tips-didyouknow": [
      [["did you know", "did you guys know", "didnt know that", "why did no 1 tell me", "why did nobody tell me", "no 1 told me", "nobody told me", "nobody tells you", "no 1 tells you", "things * dont tell you", "never told you"], 3.0, 2],
      [["part #"], 1.8, 2],
      [["like for part #", "follow for part #", "part # coming", "for part #"], 2.0, 1],
      [["fun fact", "fact~", "fyi", "cool thing", "is actually", "theres actually", "its actually"], 0.6, 4],
      [["can tell if", "can tell * just", "knows exactly", "you wont believe", "without even knowing", "without knowing", "you probably"], 1.0, 2],
      [["its possible", "the reason", "the problem", "is caused by", "make sure"], 0.4, 3]
    ],
    "work-steps": [
      [["step #", "step number #", "the first step", "first step", "next step", "final step", "last step"], 2.4, 4],
      [["heres how", "here is how", "how to", "how you can", "show you how", "walk you through", "guide to", "tutorial", "lets talk about how", "what to do if", "show you what to do"], 1.6, 2],
      [["first|firstly you|we|ill|im", "first thing", "to start", "start by", "begin by|with", "beginning with"], 0.9, 2],
      [["then you|we", "now you|we", "next you|we", "once you|that", "after that", "and then", "all you do", "you want to", "youre going to", "were going to"], 0.5, 6],
      [["turn * off|on", "take off|out", "put * in|on", "mix~", "add~", "spray~", "rub", "wash~", "cut~", "screw~", "tighten~", "flip~"], 0.35, 6],
      [["all done", "there we have", "there you go", "there you have it", "and youre ready", "and thats it", "thats how", "happy cleaning", "enjoy"], 1.2, 1]
    ],
    // 0.131.3 a daily series ("Day 37 of opening my bakery"): said in the first breath
    "progress-day-n": [
      [["day # of", "day one of", "day # since", "day # at", "welcome to day #", "its day #", "this is day #", "back with day #"], 2.6, 2],
      [["day # of my|our|the", "every day until", "until i|we", "series"], 0.8, 2]
    ],
    "reveal-job": [
      [["starting with the", "scraping * off first", "a good rinse", "rinse * off", "the following day", "then its time to", "first ill|im|we", "now the|its"], 1.4, 3],
      [["and its finished", "its finished", "its done", "all done", "and here it is", "here it is", "the after~", "before and after~", "what it looks like before|after", "brand new", "like new"], 1.8, 2],
      [["pressure wash~", "power wash~", "jet wash~", "soft wash~", "deep clean~", "snow foam", "detail~", "moss", "grime", "dirt", "driveway", "patio", "decking", "path", "gutter~", "roof", "carpet~", "rug~", "upholster~", "seats", "interior"], 0.6, 6],
      [["this beautiful house", "this house|car|driveway|patio|rug|roof|path|deck|garden|fence"], 1.0, 2],
      [["then", "finally", "next"], 0.2, 4]
    ],
    "reveal-fix": [
      [["our customer", "a customer", "my customer", "the customer", "customer brought", "a client", "our client", "new client"], 1.8, 2],
      [["brought me", "brought in", "brought it in", "brought them in", "came to us", "came to me", "came into", "dropped off", "asked me to fix", "asked me to repair"], 1.4, 2],
      [["lost the", "broke", "broken", "damaged", "destroyed", "ruined", "chewed up", "in dire need", "missing", "worn out", "too small", "stains", "stained", "overgrown", "limited income", "cant afford"], 0.8, 5],
      [["repair~", "fix it", "fix them", "fixing", "restore", "restored", "restoring", "resize~", "sizing", "solder~", "laser weld~", "polish~", "rebuilt", "reshape~"], 0.7, 6],
      [["here it is", "and there we are", "all done", "the finished", "a finished", "good as new", "look brand new", "looks brand new", "fit perfectly", "fits perfectly", "before and after"], 1.2, 2],
      [["she said", "he said", "she wanted", "he wanted", "she told me", "he told me", "will love", "i hope", "for free", "her ring", "his ring", "her wife", "her husband"], 0.5, 4]
    ],
    "reply-price": [
      [["pricing breakdown", "price breakdown", "cost breakdown", "how i price~", "how i priced", "how we price~", "why it costs", "why does it cost", "why do * cost so much", "where the money goes"], 3.2, 1],
      [["i charged", "i only charged", "i charge~", "we charged", "i sold it for", "charged # dollar", "price was", "the price is"], 1.6, 2],
      [["# dollar of|for|in|on _", "# dollar * ingredient~|material~|supplies|packaging|box~|delivery|gas|labor|labour", "cost me", "came to", "comes out to", "total came out", "total cost~", "my total"], 1.2, 5],
      [["ingredient~", "material~", "supplies", "packaging", "overhead", "labor", "labour", "electricity", "# hour~ of"], 0.6, 6],
      [["per hour", "an hour", "pay myself", "hourly rate", "profit", "margin~", "cost of goods", "break even"], 0.8, 3],
      [["fair price", "was that fair", "is that fair", "would you have paid", "would yall have paid", "would y all have paid", "what would you charge", "too expensive", "too much for", "overpriced", "worth the price"], 1.8, 1]
    ],
    "tips-mistakes": [
      [["# mistake~", "mistake~ number #", "mistake number~", "dont make these"], 3.0, 2],   // a countdown: a number of mistakes
      [["common mistake~", "biggest mistake~", "mistake~ i see", "mistake~ you * making", "mistake~ people make"], 0.7, 1],   // one mistake alone is a talking video
      [["mistake~"], 0.5, 4],
      [["number #", "and number #"], 0.6, 5],
      [["stop doing", "stop using", "please stop", "you need to stop", "things i scold", "if you want to fail", "ways to fail", "avoid"], 1.2, 2],
      [["im a _ and", "im a board certified", "as a dentist|dermatologist|doctor|nurse|trainer|mechanic|barber|realtor|accountant|lawyer|plumber", "i see * every day|week", "in clinic|my office|my shop"], 1.0, 2],
      [["instead", "do this instead", "all you need is", "so use", "what you should do"], 0.6, 3],
      [["and lastly", "and finally", "hope this helps"], 0.5, 2]
    ],
    "reveal-chair": [
      [["turn around", "lets see it", "are you ready to see", "ready to see your"], 2.4, 2],
      [["lets see", "you ready for this", "three two one", "3 2 1"], 0.6, 1],   // countdowns are said in guessing videos too
      [["what are we doing today", "what do you want today", "what * you want * today", "what did you want", "you want me to cut", "is that what you want"], 2.6, 1],
      [["haircut~", "hair cut", "fade", "trim", "fringe", "bangs", "line up", "taper", "the sides", "on top", "in the back", "blonde", "highlight~", "bleach~", "dye~", "color", "colour", "nails", "lashes", "brows"], 0.7, 6],
      [["hair"], 0.5, 5],
      [["you look", "i look", "i love it", "stunning", "so pretty", "brand new", "look at you", "oh my god", "oh my gosh"], 0.6, 3],
      [["transformation", "glow up", "makeover"], 1.0, 2],
      [["in the chair", "client~", "appointment", "barber~", "stylist", "salon"], 0.6, 3]
    ],
    "work-pack": [
      [["pack * order~ with me", "pack with me", "packing orders with me", "pack your order~", "pack my # dollar order", "pack * order for", "package * order~", "how i package", "how i pack"], 3.6, 2],
      [["this order is for", "this one is for", "order~ for _", "box for _", "the order~ for"], 1.8, 2],
      [["ready to ship", "ready to be shipped", "ready to go out", "shipped out", "ready to be collected", "this one is ready", "ready to send"], 2.2, 1],
      [["first item", "first up", "next up", "going in", "putting in", "put in", "we also have", "and then we have"], 0.7, 5],
      [["thank you note", "thank you card", "handwritten note", "sticker~", "tissue paper", "packing peanut~", "bubble wrap", "mailer~", "shipping label", "print~ the label", "label"], 0.8, 4],
      [["small business", "my business", "my shop", "our shop", "orders", "order"], 0.4, 4]
    ],
    "reply-comment": [
      [["replying to", "reply to * comment~", "in reply to"], 3.2, 1],
      [["someone asked", "somebody asked", "someone asks", "a viewer asked", "one of you asked", "you guys asked", "a lot of you asked", "you asked", "someone commented", "somebody commented", "someone said", "someone wrote"], 2.6, 2],
      [["saw this comment", "read this comment", "got this comment", "this comment", "your comment", "the comment~", "comment section", "in the comments"], 1.3, 3],
      [["great question", "good question", "common question", "first question", "the question", "this question", "asked me", "asking me", "dms", "i get asked"], 1.1, 3],
      [["leave * comment", "leave it in the comment~", "drop it in the comment~", "let me know in the comment~", "another question", "any other questions", "ask me", "next question"], 1.0, 2],
      [["the answer is", "short answer", "honest answer", "heres my answer", "to answer your", "so to answer"], 1.0, 2]
    ],
    "rank-board-split": [
      [["tier|tear list", "tierlist", "tearlist", "tier|tear ranking"], 2.6, 2],
      [["s|a|b|be|c|see|d|f tier|tear", "god|top|bottom|low|high tier|tear"], 1.5, 4],
      [["tier~", "tear", "tears", "teer", "tir", "tia"], 1.3, 6],   // "tier" is often heard as "tear"
      [["goated", "goat"], 1.3, 3],
      [["mid"], 0.9, 3],
      [["trash", "garbage", "dog water"], 0.5, 3]
    ],
    "rank-moments": [
      [["top # moment~", "best moment~", "favorite moment~", "favourite moment~", "top # clip~", "top # highlight~"], 2.8, 2],
      [["moment~"], 1.0, 4],
      [["wait for number", "wait till number", "wait until number", "stay till the end", "wait for the last"], 1.6, 1],
      [["counting down", "countdown", "count down"], 0.8, 1],
      [["number #"], 0.45, 5],
      [["highlight~", "of the year", "this year", "this trip", "this season", "of all time"], 0.6, 2]
    ],
    "rank-draft": [
      [["draft~"], 2.6, 2],
      [["my pick", "your pick", "first pick", "next pick", "last pick", "final pick", "pick #"], 1.0, 5],
      [["your turn", "my turn", "your go", "you go"], 1.3, 3],
      [["i take", "ill take", "im taking", "ill go with", "im going with", "give me", "i want"], 0.6, 4],
      [["who won", "who wins", "who did better", "who had the better"], 1.6, 1],
      [["you picked", "you took", "took my", "stole my", "sniped"], 1.2, 2]
    ],
    "rank-start-bench-cut": [
      [["start * bench * cut", "start bench or cut", "start bench and cut"], 4.0, 2],
      [["bench~"], 1.7, 4],
      [["im starting", "i start", "ill start", "starting", "i would start"], 0.7, 3],
      [["im cutting", "i cut", "ill cut", "cutting", "has to be cut", "gets cut", "getting cut"], 0.7, 3]
    ],
    "rank-blind": [
      [["without knowing", "without seeing", "dont know whats coming", "dont know what comes", "no idea whats coming"], 2.8, 1],
      [["blind~"], 2.0, 2],
      [["what comes next", "whats next", "comes next", "whats coming"], 1.2, 2],
      [["cant change", "cant move", "cant swap", "no changing", "cannot change", "locked in"], 1.2, 2],
      [["where * go", "which spot", "what spot", "which slot", "put * at number #", "goes at number #", "put it at #"], 1.0, 3],
      [["number #"], 0.45, 5]
    ],
    "rank-bracket": [
      [["bracket~", "tournament"], 2.6, 2],
      [["quarter~", "semi~", "semis"], 1.6, 3],
      [["versus"], 0.6, 6],
      [["move~ on", "advance~", "goes through", "go through", "knock~ out", "eliminat~", "next round"], 1.0, 4],
      [["the final", "the finals", "grand final", "championship", "champion"], 0.8, 2],
      [["matchup~", "match up", "head to head", "first match", "next match"], 1.2, 3],
      [["round #", "first round"], 0.5, 3]
    ],
    "rank-rate-10": [
      [["# out of #", "# outta #"], 1.7, 6],
      [["out of 10", "on 10", "a solid #"], 0.5, 6],
      [["rate~", "rating", "score"], 0.6, 3],
      [["next * the", "next up", "next is", "next we have", "next one"], 0.5, 4],
      [["the best * is", "the best 1", "best 1 is", "and the best", "the winner is"], 0.8, 1],
      [["gets a 10", "get a 10", "which * a 10", "id give * a #", "i give * a #", "im giving * a #"], 1.0, 3]
    ],
    "rank-by-numbers": [
      [["calorie~", "gram~", "milligram~", "caffeine", "sugar", "protein", "carb~", "sodium", "percent", "horsepower", "mph", "miles", "kilo~", "pound~", "ounce~", "watts", "degrees", "meters", "feet", "steps"], 1.0, 6],
      [["# calorie~", "# gram~", "# milligram~", "# percent", "# miles", "# horsepower", "# pound~"], 1.3, 5],
      [["which * has the most", "which * has the least", "the most calories", "guess which * most", "has the most", "has the least", "the highest", "the lowest"], 1.4, 2],
      [["least to most", "lowest to highest", "from last", "last place"], 1.0, 1]
    ],
    "rank-guess-order": [
      [["guess the order", "guess * order", "put them in order", "order these", "in the right order"], 3.0, 1],
      [["cheapest to *", "lowest to *", "weakest to *", "smallest to *", "least to *", "worst to *", "slowest to *"], 2.0, 1],
      [["3 2 1"], 1.6, 1],
      [["how many did you get", "how many you got", "how many * right", "did you get it right", "did you guess"], 2.0, 1],
      [["mixed up", "mix them up", "lock in your", "lock it in", "times up", "time is up"], 1.0, 2],
      [["guess~"], 0.4, 3]
    ],
    "rank-street": [
      [["stranger~"], 2.2, 2],
      [["asked * people", "asking * people", "ask * people", "asked everyone", "asked strangers", "asked random", "asked #"], 2.0, 2],
      [["random people", "on the street", "people on the", "the street"], 1.2, 2],
      [["excuse me", "can i ask you", "can i ask", "quick question"], 1.0, 2],
      [["whats your ranking", "how would you rank", "whats your order", "rank these #", "rank these", "your top #", "how do you rank"], 0.9, 4],
      [["the results", "results are in", "the crowd", "people ranked", "overall", "the people have spoken", "most people"], 1.0, 2]
    ],
    "rank-fix-theirs": [
      [["someone ranked", "somebody ranked", "someone made", "this person ranked", "they ranked", "someone put", "i saw this ranking", "i found this ranking", "this ranking"], 2.4, 1],
      [["dont agree", "disagree", "is wrong", "so wrong", "terrible list", "bad list", "terrible ranking"], 1.0, 2],
      [["fix it", "fix this", "fix that", "fix their", "fix the", "fixing", "fixed"], 1.6, 2],
      [["drop~ to number #", "move~ to number #", "move~ up to number #", "move~ down to number #", "goes to number #", "go~ down to #", "go~ up to #", "fall~ to #", "climb~ to #", "jump~ to #", "drop~ to #", "move~ to #", "bump~ * to #"], 2.0, 5],
      [["their list", "their ranking", "his list", "her list", "the original"], 1.2, 2],
      [["should be number #", "should be at number #", "should be #", "belongs at", "deserves number"], 1.2, 3]
    ],
    "rank-auction": [
      [["budget"], 1.8, 3],
      [["bid~"], 2.0, 5],
      [["sold"], 1.6, 3],
      [["auction~"], 2.6, 1],
      [["going once", "going twice"], 1.6, 1],
      [["money left", "out of money", "no money", "spent", "i have #"], 1.0, 2],
      [["your next", "next item", "next up for"], 0.4, 3]
    ],
    "rank-taste": [
      [["tasting and ranking", "taste and rank", "taste test~", "tasting *"], 2.4, 1],
      [["tast~", "flavor~", "flavour~", "bite"], 0.6, 5],
      [["first up", "up first"], 0.7, 1],
      [["# out of #"], 0.7, 6],
      [["my order is", "my ranking is", "my final ranking", "final order", "final ranking", "so my order", "so my ranking", "leaderboard", "top spot", "takes the lead", "in the lead", "first place"], 2.0, 2],
      [["dish~", "lunch", "dinner", "restaurant"], 0.4, 4]
    ],
    "rank-verdict": [
      [["overrated", "over rated"], 1.9, 4],
      [["underrated", "under rated"], 1.9, 4],
      [["rated right", "properly rated", "fairly rated", "rated correctly"], 1.6, 2],
      [["keep or toss", "toss~"], 1.5, 4],
      [["red flag~", "green flag~"], 2.1, 4],
      [["not worth it", "worth it or not"], 1.0, 3],
      [["verdict", "the tally", "thats #"], 0.6, 2]
    ],
    "rank-cheap-expensive": [
      [["cheap * versus * expensive", "cheap or expensive", "cheap vs expensive", "cheap versus expensive", "cheaper or more expensive"], 3.0, 1],
      [["expensive"], 1.0, 5],
      [["cheap", "cheaper", "cheapest"], 0.6, 5],
      [["which * is the expensive", "which * is the cheap", "which * expensive", "which * cheaper"], 1.4, 2],
      [["i say a", "i say b", "i think a", "i think b", "my guess is", "im guessing", "i guess"], 1.0, 3],
      [["cost~"], 0.6, 4],
      [["option a", "option b", "sample a", "sample b"], 0.8, 4]
    ],
    "rank-until-10": [
      [["day #"], 0.5, 2],   // anywhere it is common ("from day one"); said first, it is the format (fn cue below)
      [["until * rate~ * 10", "until * give~ * 10", "until * a 10", "until * say~ * 10", "till * a 10"], 3.2, 1],
      [["pack~ * lunch", "packing", "lunch~"], 1.2, 2],
      [["not yet", "tomorrow", "try again", "next time", "one day"], 0.9, 2]
    ],
    "rank-this-or-that": [
      [["this or that"], 3.6, 1],
      [["would you rather"], 2.4, 3],
      [["_ or _"], 0.45, 10],
      [["comment yours", "comment your", "which * are you", "which are you", "drop yours", "tell me yours"], 1.2, 1]
    ],
    "rank-save-one": [
      [["save 1", "only save", "saving 1", "save only 1", "keep only 1", "only keep 1", "can only save"], 2.8, 3],
      [["has to go", "have to go", "gotta go", "got to go", "1 goes"], 1.4, 3],
      [["the rest go", "rest go", "rest of them go", "the others go", "rest are gone"], 1.6, 1],
      [["im saving", "i save", "ill save", "saved", "save~"], 0.8, 5],
      [["each round", "this round", "next round", "round #", "last round"], 0.5, 3]
    ],
    "rank-local-tour": [
      [["every * in my *", "every * in this *", "every * in our *", "every * in town", "every * around here"], 3.4, 1],
      [["in my town", "in my city", "in my area", "in this town", "in this city", "in our town", "in town", "around town", "neighborhood", "neighbourhood"], 1.6, 2],
      [["local~"], 1.0, 2],
      [["coffee shop~", "cafe~", "restaurant~", "bakery", "bakeries", "pizzeria", "diner~", "spot~", "place~", "shop~", "taqueria", "bar~"], 0.6, 6],
      [["save this", "save the list", "save it for"], 1.2, 1],
      [["been to every", "tried every", "visited every", "went to every"], 2.0, 1],
      [["number #"], 0.4, 5]
    ],
    "rank-price-ladder": [
      [["worth it for the price", "worth the price", "worth the money", "worth paying", "worth it at that price"], 2.5, 1],
      [["# dollar * versus * # dollar", "# dollar versus #", "# dollar vs #"], 2.4, 1],
      [["# dollar * worth", "worth * # dollar", "the # dollar"], 1.0, 3],
      [["first up", "lastly", "next up", "and finally"], 0.4, 3],
      [["worth it"], 0.6, 2]
    ],
    "rank-build-perfect": [
      [["build my perfect", "build your perfect", "build the perfect", "building my perfect", "build a perfect"], 3.6, 1],
      [["perfect"], 0.6, 2],
      [["ill keep", "i keep", "im keeping", "im gonna keep", "i will keep", "keeping the", "lock in"], 1.0, 5],
      [["1 thing each round", "keep 1 thing", "only keep 1", "keep 1 each", "can only keep"], 2.0, 1],
      [["each round", "next round", "this round"], 0.5, 3],
      [["main", "side", "drink", "dessert", "slot~"], 0.3, 4]
    ],
    "talk-video": [
      [["tip~", "advice", "mistake~", "lesson~", "heres why", "here is why", "let me tell you", "story", "secret", "you need to", "stop doing", "the reason", "how to"], 0.3, 4]
    ]
  };

  /* cues that read the numbers themselves */
  function dollars(toks) {
    const v = [];
    for (let i = 0; i < toks.length - 1; i++) if (isNumTok(toks[i].t) && (toks[i + 1].t === "dollar" || (toks[i + 2] && toks[i + 2].t === "dollar" && !isNumTok(toks[i + 1].t)))) v.push({ v: +toks[i].t, i: i });
    return v;
  }
  const FN = {
    // $1, $10, $100: the same thing at prices that climb by about ten times
    "rank-price-ladder": (toks) => {
      const d = dollars(toks), seen = [];
      d.forEach((x) => { if (x.v > 0 && seen.indexOf(x.v) < 0) seen.push(x.v); });
      let best = 0;
      for (let a = 0; a < Math.min(seen.length, 6); a++) {
        let run = 1, last = seen[a];
        for (let b = a + 1; b < Math.min(seen.length, a + 5); b++) if (seen[b] >= last * 4) { run++; last = seen[b]; }
        best = Math.max(best, run);
      }
      return best >= 3 ? { w: 3.4, n: 1 } : best === 2 ? { w: 1.2, n: 1 } : null;
    },
    // many small amounts said one after another: bids
    "rank-auction": (toks) => { const d = dollars(toks).filter((x) => x.v <= 40); return d.length >= 5 ? { w: 1.0, n: Math.min(3, d.length - 4) } : null; },
    // a serial quest opens on its day: "Day 5 of ..." in the first words
    "rank-until-10": (toks) => { for (let i = 0; i < Math.min(toks.length - 1, 12); i++) if (same("day", toks[i].t) && isNumTok(toks[i + 1].t)) return { w: 1.8, n: 1 }; return null; },
    // two prices: cheap and expensive
    "rank-cheap-expensive": (toks) => { const d = dollars(toks); return d.length >= 2 && d.length <= 10 ? { w: 0.4, n: 1 } : null; }
  };

  // what each template likes to be filmed as (a small nudge only; speech decides)
  const LIKES = {
    "rank-draft": { people: 2 }, "rank-auction": { people: 2, wide: true }, "rank-street": { cut: true },
    "rank-moments": { cut: true }, "rank-bracket": { cut: true }, "rank-local-tour": { cut: true }, "rank-by-numbers": { cut: true },
    "rank-guess-order": { cut: true }, "rank-price-ladder": { cut: true }, "rank-cheap-expensive": { cut: true }, "rank-until-10": { cut: true },
    "rank-rate-10": { cut: false }, "rank-start-bench-cut": { cut: false }, "rank-blind": { cut: false }, "rank-verdict": { cut: false },
    "reveal-chair": { cut: false }, "reveal-job": { cut: true }, "reveal-fix": { cut: true },
    "rank-board-split": { cut: false }, "rank-fix-theirs": { cut: false }, "rank-build-perfect": { cut: false }, "rank-save-one": { cut: false }
  };

  // the decision's numbers (tuned on the eval's training cases, NO UPLOAD/autotemplate/autopick-eval)
  const TUNE = { talkBase: 1.0, sure: 2.3, ratio: 1.6, aiSure: 0.8, aiGap: 0.35, temp: 1.4 };
  const COMPILED = {};
  Object.keys(CUES).forEach((id) => { COMPILED[id] = CUES[id].map((c) => ({ pats: c[0].map(compile), w: c[1], cap: c[2], said: c[0][0] })); });

  // the heard words a hit spans, as they were heard ("six out of ten")
  function surface(words, toks, h) {
    const a = toks[h.from].wi, b = toks[Math.max(h.from, h.to - 1)].wi;
    return (words || []).slice(a, b + 1).map((w) => String(w.w != null ? w.w : w.text || "").trim()).join(" ").replace(/[.,!?;:]+$/, "").slice(0, 48);
  }

  /* Score every candidate template. words [{w, s, e}], facts {duration, w, h, cuts, faces}, ids the templates that
     may be picked (default all in the table). → [{id, score, hits: [{said, n, w}]}], best first. */
  function score(words, facts, ids) {
    const toks = tokens(words);
    const list = (ids || Object.keys(CUES)).filter((id) => CUES[id] || id === "talk-video");
    const F = facts || {};
    const out = list.map((id) => {
      let s = id === "talk-video" ? TUNE.talkBase : 0;
      const hits = [];
      (COMPILED[id] || []).forEach((c) => {
        const hs = find(toks, c.pats);
        if (!hs.length) return;
        const n = Math.min(hs.length, c.cap), add = c.w * (1 + 0.4 * (n - 1));
        s += add;
        hits.push({ said: surface(words, toks, hs[0]), n: hs.length, w: add });
      });
      if (FN[id]) { const r = FN[id](toks); if (r) { const add = r.w * (1 + 0.4 * (r.n - 1)); s += add; hits.push({ said: "", n: 1, w: add, prices: true }); } }
      // the footage: a small nudge either way, never enough on its own
      const L = LIKES[id];
      if (L && s > 0) {
        if (L.cut != null && F.cuts != null) s *= (F.cuts >= 2) === L.cut ? 1.1 : 0.92;
        if (L.people && F.faces != null) s *= F.faces >= L.people ? 1.15 : 0.9;
        if (L.wide && F.w && F.h) s *= F.w > F.h ? 1.1 : 0.95;
      }
      hits.sort((a, b) => b.w - a.w);
      return { id: id, score: +s.toFixed(3), hits: hits };
    });
    return out.sort((a, b) => b.score - a.score);
  }

  // the templates the footage can be used with at all: each hard need (not a tip, not "works best") must pass
  function allowed(list, media) {
    return (list || []).filter((t) => !media || !(t.needs || []).some((n) => n.check && !n.tip && !n.soft && !(n.wait && n.wait(media)) && !n.check(media)));
  }

  // the reason under a card, from what was heard
  function reason(r, nameOf) {
    if (r.id === "talk-video" && (!r.hits.length || r.score <= TUNE.talkBase + 0.5)) return "Works with any video of you talking.";
    const h = r.hits[0];
    if (!h) return "Closest to how your video is filmed.";
    if (h.prices) return "You name prices that climb, like a price ladder.";
    return "You said “" + h.said + "”" + (h.n > 1 ? ", and " + (h.n - 1) + " more like it." : ".");
  }

  /* Cue-only decision: {status: "sure"|"ask"|"nospeech", top: [{id, conf, why}]} */
  function decide(words, facts, ids, nameOf) {
    if (!words || words.length < 6) return { status: "nospeech", top: [], ranked: [] };
    const ranked = score(words, facts, ids);
    const ex = ranked.map((r) => Math.exp(r.score / TUNE.temp)), sum = ex.reduce((a, b) => a + b, 0) || 1;
    // only what something was heard for (and the talking video, which fits any speech) is offered
    const top = ranked.map((r, i) => ({ id: r.id, conf: +(ex[i] / sum).toFixed(3), score: r.score, why: reason(r, nameOf) }))
      .filter((x) => x.score > 0.3).slice(0, 3);
    const a = ranked[0], b = ranked[1] || { score: 0 };
    const sure = a.id !== "talk-video" && a.score >= TUNE.sure && a.score >= TUNE.ratio * Math.max(b.score, 0.01);
    // nothing fits: the plain talking video is always one of the three
    if (!top.some((x) => x.id === "talk-video") && (!ids || ids.indexOf("talk-video") >= 0)) {
      const tv = ranked.find((r) => r.id === "talk-video");
      if (tv && a.score < TUNE.sure) top[Math.min(2, top.length)] = { id: tv.id, conf: 0, score: tv.score, why: reason(tv, nameOf) };
    }
    return { status: sure ? "sure" : "ask", top: top, ranked: ranked };
  }

  /* ── the one AI call: words, facts, cue scores and a line per template; the top 3 back ── */
  function prompt(words, facts, ranked, list) {
    const F = facts || {};
    const said = (words || []).map((w) => String(w.w != null ? w.w : w.text || "").trim()).join(" ").slice(0, 3600);
    const lines = (list || []).map((t) => "- " + t.id + ": " + t.name + ". " + String(t.about || "").split(/(?<=\.)\s/)[0].slice(0, 160) +
      ((t.needs || []).filter((n) => n.tip).map((n) => " Said: " + n.say).join("").slice(0, 200))).join("\n");
    const cues = (ranked || []).slice(0, 8).map((r) => r.id + " " + r.score.toFixed(1) + (r.hits[0] && r.hits[0].said ? " (heard \"" + r.hits[0].said + "\")" : "")).join("; ");
    return "Ethlenos auto template picker. A creator added one video and wants the Auto template that fits it. Reply with ONE JSON object and nothing else.\n" +
      "Read what they SAY (the transcript may be misheard: noisy, quiet or fast speech) and the facts about the footage. Choose from these templates only (id: what it is):\n" + lines + "\n" +
      "FACTS: " + (F.duration ? Math.round(F.duration) + " seconds, " : "") + (F.w && F.h ? (F.h >= F.w ? "upright" : "wide") + ", " : "") +
      (F.cuts != null ? (F.cuts >= 2 ? "already cut (" + F.cuts + " scene changes)" : "one take") + ", " : "") + (F.faces != null ? F.faces + " face(s)" : "faces not checked") + ".\n" +
      "CUE SCORES (phrases heard, higher fits better): " + (cues || "none") + ".\n" +
      "If nothing ranking-like is said, the right answer is talk-video. Be honest: low confidence when unsure.\n" +
      "JSON to return:\n{\"top\": [{\"id\": \"template id\", \"confidence\": 0.0, \"why\": \"one short line to the creator, about what they said\"}]}  // exactly 3, best first, confidence 0 to 1\n" +
      "TRANSCRIPT:\n" + said;
  }
  // the AI's answer folded in: its order and reasons where it named real templates, the cue ranking behind it
  function merge(cue, answer, ids) {
    const ok = (id) => !ids || ids.indexOf(id) >= 0;
    const got = answer && Array.isArray(answer.top) ? answer.top.filter((x) => x && ok(x.id)).slice(0, 3) : [];
    if (!got.length) return cue;
    const top = got.map((x) => ({ id: x.id, conf: Math.max(0, Math.min(1, +x.confidence || 0)), why: String(x.why || "").slice(0, 120) || (cue.top.find((c) => c.id === x.id) || {}).why || "" }));
    cue.ranked.forEach((r) => { if (top.length < 3 && !top.some((x) => x.id === r.id)) top.push({ id: r.id, conf: 0, why: reason(r) }); });
    const a = top[0], b = top[1] || { conf: 0 };
    const sure = a.id !== "talk-video" && a.conf >= TUNE.aiSure && (a.id === (cue.top[0] || {}).id || a.conf - b.conf >= TUNE.aiGap);
    return { status: sure ? "sure" : "ask", top: top, ranked: cue.ranked, ai: true };
  }

  /* ── facts from frames: scene changes. frames: [{data: RGB(A) bytes, ch: 3 or 4}] small pictures in order ──
     A cut is a big jump in the colours between two frames that its neighbours don't have (shake and dark
     footage move the picture, not its colours). */
  function cutsFromFrames(frames) {
    const hist = frames.map((f) => {
      const h = new Float32Array(64), d = f.data, ch = f.ch || 4;
      let n = 0, luma = 0;
      for (let p = 0; p + 2 < d.length; p += ch) {
        h[(d[p] >> 6) * 16 + (d[p + 1] >> 6) * 4 + (d[p + 2] >> 6)]++; n++;
        luma += 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      }
      for (let i = 0; i < 64; i++) h[i] /= n || 1;
      return { h: h, l: luma / (n || 1) };
    });
    const diff = [];
    for (let i = 1; i < hist.length; i++) { let s = 0; for (let k = 0; k < 64; k++) s += Math.abs(hist[i].h[k] - hist[i - 1].h[k]); diff.push(s / 2 + Math.abs(hist[i].l - hist[i - 1].l) / 255); }
    let cuts = 0;
    for (let i = 0; i < diff.length; i++) {
      const nb = [diff[i - 2], diff[i - 1], diff[i + 1], diff[i + 2]].filter((x) => x != null).sort((a, b) => a - b);
      const base = nb.length ? nb[Math.floor(nb.length / 2)] : 0;
      if (diff[i] > 0.38 && diff[i] > base * 2.5 + 0.08) cuts++;
    }
    const dark = hist.length ? hist.reduce((a, x) => a + x.l, 0) / hist.length < 45 : false;
    return { cuts: cuts, dark: dark };
  }

  /* ════════ in the app (browser only) ════════ */
  const tick = () => new Promise((r) => setTimeout(r, 0));

  /* A cleaned copy of the sound, as a 16 kHz WAV address: Enhance voice (voice-fx.js), Reduce noise (denoise.js),
     then quiet speech brought up. The first `max` seconds only. Any step that can't run is skipped. */
  async function cleanAudio(url, max) {
    const R = 48000;
    const buf = await (await fetch(url)).arrayBuffer();
    const probe = new (root.AudioContext || root.webkitAudioContext)();
    let audio;
    try { audio = await probe.decodeAudioData(buf); } finally { try { probe.close(); } catch (e) {} }
    const secs = Math.min(audio.duration, max || 150);
    // Enhance voice: the editor's own chain, rendered offline
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * R)), R);
    const src = off.createBufferSource(); src.buffer = audio;
    let fx = null;
    try { if (root.SenotelVoice) fx = await SenotelVoice.build(off, "none", 0, 1); } catch (e) { fx = null; }
    if (fx) { src.connect(fx.input); fx.output.connect(off.destination); } else src.connect(off.destination);
    src.start();
    let ch = new Float32Array((await off.startRendering()).getChannelData(0));
    // Reduce noise (RNNoise, downloaded once, runs on the device)
    try { if (root.SenotelDenoise) ch = (await SenotelDenoise.clean([ch], 1))[0]; } catch (e) {}
    await tick();
    // level: the speech (the loud 10% of 50 ms windows) brought to about -20 dBFS, at most 30 dB up, peaks kept under 1
    const W = R / 20, rms = [];
    for (let i = 0; i + W <= ch.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += ch[j] * ch[j]; rms.push(Math.sqrt(s / W)); }
    const loud = rms.slice().sort((a, b) => a - b)[Math.floor(rms.length * 0.9)] || 0;
    const gain = loud > 1e-5 ? Math.min(31.6, 0.1 / loud) : 1;
    if (gain > 1.05) for (let i = 0; i < ch.length; i++) ch[i] = Math.tanh(ch[i] * gain);
    // down to 16 kHz, the caption model's own rate
    const ab = new AudioBuffer({ length: ch.length, numberOfChannels: 1, sampleRate: R }); ab.copyToChannel(ch, 0);
    const o16 = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * 16000)), 16000);
    const s16 = o16.createBufferSource(); s16.buffer = ab; s16.connect(o16.destination); s16.start();
    const pcm = new Float32Array((await o16.startRendering()).getChannelData(0));
    const wav = root.SenotelDenoise && SenotelDenoise.wav ? SenotelDenoise.wav([pcm], 16000) : null;
    return wav ? URL.createObjectURL(wav instanceof Blob ? wav : new Blob([wav], { type: "audio/wav" })) : null;
  }

  // the cheap facts about the video: a few small frames for scene changes and, if the face model is loaded, faces
  async function facts(m, url, signal) {
    const F = { duration: m.duration || 0, w: m.w || 0, h: m.h || 0, cuts: null, faces: null };
    if (!url || typeof document === "undefined") return F;
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    try {
      await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error("video")); setTimeout(res, 6000); });
      const dur = v.duration || F.duration;
      if (!F.duration) F.duration = dur;
      if (!F.w) { F.w = v.videoWidth; F.h = v.videoHeight; }
      const N = Math.max(8, Math.min(60, Math.round(dur * 2))), cw = 32, chh = 18;
      const cv = document.createElement("canvas"); cv.width = cw; cv.height = chh;
      const g = cv.getContext("2d", { willReadFrequently: true });
      const frames = [], R = root.SenotelRetouch, canFace = !!(R && R.ready && R.ready() && R.faceCentres);
      let faces = canFace ? 0 : null;
      for (let i = 0; i < N; i++) {
        if (signal && signal.aborted) break;
        const t = Math.min(dur - 0.05, ((i + 0.5) / N) * dur);
        await new Promise((res) => { const done = () => { v.removeEventListener("seeked", done); res(); }; v.addEventListener("seeked", done); v.currentTime = t; setTimeout(done, 1500); });
        g.drawImage(v, 0, 0, cw, chh);
        frames.push({ data: g.getImageData(0, 0, cw, chh).data, ch: 4 });
        if (canFace && i % Math.ceil(N / 4) === 0) { try { const fc = R.faceCentres(v, v.videoWidth, v.videoHeight); if (fc) faces = Math.max(faces, fc.filter((x) => x.size > 0.004).length); } catch (e) {} }
      }
      const c = cutsFromFrames(frames);
      F.cuts = c.cuts; F.dark = c.dark; F.faces = faces;
    } catch (e) {} finally { v.removeAttribute("src"); try { v.load(); } catch (e) {} }
    return F;
  }

  /* The whole pick. src {url, name, duration, w, h}; o {list: templates that may be chosen, say(step), signal, ai, lang}.
     → {status, top: [{id, conf, why}], facts, words} */
  async function pick(src, o) {
    o = o || {};
    const say = o.say || (() => {});
    const stop = () => { if (o.signal && o.signal.aborted) throw new Error("Stopped."); };
    const media = [{ type: "video", duration: src.duration, w: src.w, h: src.h }];
    const list = allowed(o.list || [], media), ids = list.map((t) => t.id);
    say("clean");
    let cleanUrl = null;
    try { cleanUrl = await cleanAudio(src.url, 150); } catch (e) { cleanUrl = null; }
    stop();
    say("listen");
    const C = root.SenotelCaptions;
    if (!C) throw new Error("The speech model didn't load. Reload the app and try again.");
    const item = { name: src.name || "your video", url: cleanUrl || src.url };   // a copy: the project's own clip is never changed
    let words = [];
    try {
      await C.transcribeCaptions(item, { lang: o.lang || "auto", tier: C.defaultTier() }, () => {});
      words = (item.capWords || []).map((w) => ({ w: String(w.text || ""), s: +w.start, e: +w.end })).filter((w) => w.w);
    } finally { if (cleanUrl) URL.revokeObjectURL(cleanUrl); }
    stop();
    say("look");
    const F = await facts(src, src.url, o.signal);
    stop();
    let out = decide(words, F, ids);
    if (out.status === "nospeech") return Object.assign(out, { facts: F, words: words });
    if (o.ai !== false && root.IntelligenceEngine && IntelligenceEngine.askTemplate) {
      say("choose");
      try { out = merge(out, await IntelligenceEngine.askTemplate(prompt(words, F, out.ranked, list), { fast: true, maxTokens: 600 }), ids); } catch (e) {}
      stop();
    }
    return Object.assign(out, { facts: F, words: words });
  }

  const API = { CUES: CUES, TUNE: TUNE, LIKES: LIKES, tokens: tokens, compile: compile, find: find, score: score, decide: decide, allowed: allowed,
    prompt: prompt, merge: merge, cutsFromFrames: cutsFromFrames, cleanAudio: cleanAudio, facts: facts, pick: pick, reason: reason };
  root.EthAutoPick = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
