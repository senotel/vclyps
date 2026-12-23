/* ═══════════════════════════════════════════════════════════
   next/supabase.js: real accounts through Supabase (0.88.0)

   Off until next/config.js has the project's URL and key; then it sets
   window.OUTCLIP_ACCOUNTS.auth (used by next/auth.js) and .data (used by
   next/account.js) before those load, and next/auth.js leaves its preview.

   Flows (all six-digit codes, so nobody has to leave the app):
   - sign up:  signInWithOtp (creates the user) -> verifyOtp -> updateUser(password)
   - sign in:  signInWithPassword, or a code instead (signInWithOtp, no new user)
   - reset:    resetPasswordForEmail -> verifyOtp(recovery) -> updateUser(password)
   - Apple / Google: signInWithOAuth, a full-page redirect (webviews block pop-ups)
   The code email is Ethlenos's own (supabase/emails/*.html, sent through our
   SMTP), with the code in the subject so the phone's notification shows it.
   The SDK loads on first use, so the page stays light.
   ═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const C = window.OUTCLIP_CONFIG || {};
  // 0.120.0 the onboarding's answers: a harmless no-op in the preview (replaced at the end when accounts are on)
  if (!window.ethOnboardSave) window.ethOnboardSave = function () { return Promise.resolve({ ok: false }); };
  if (!C.supabaseUrl || !C.supabaseKey) return;   // preview stays on

  const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
  let client = null;
  function sb() {
    if (client) return Promise.resolve(client);
    return new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = SDK; s.async = true;
      s.onload = () => { client = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } }); obRelink(client); ok(client); };
      s.onerror = () => no(new Error("Couldn't reach the sign-in service. Check your connection."));
      document.head.appendChild(s);
    });
  }
  const plain = (e, fallback) => {
    const m = String((e && e.message) || "");
    if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a minute and try again.";
    if (/invalid login|invalid credentials/i.test(m)) return "That password doesn't match this email.";
    if (/expired|invalid.*otp|token/i.test(m)) return "That code doesn't match or has expired. Use the newest email.";
    return fallback;
  };
  /* 0.125.0 Cloudflare Turnstile (next/trust.js). Supabase asks for a token on sign-up, password sign-in and password
     reset once its captcha is on. With no site key in next/config.js this is always "" and nothing is added. */
  const NOT_PERMANENT = "Use a permanent email address.";
  async function captcha() {
    try { return window.vcTrust && vcTrust.turnstile ? (await vcTrust.turnstile()) || "" : ""; } catch (_) { return ""; }
  }
  const withCaptcha = (opts, tok) => (tok ? Object.assign({}, opts || {}, { captchaToken: tok }) : opts);

  const auth = {
    preview: false,
    instant: !!C.instantSignup,
    // 0.92.0: with Supabase's "Confirm email" off, signUp returns a session at once
    async signUp(email, password) {
      const c = await sb();
      const tok = await captcha();
      const { data, error } = await c.auth.signUp(tok ? { email, password, options: { captchaToken: tok } } : { email, password });
      // the server refuses throwaway email domains (its "before user created" hook): say so in our words
      if (error && /permanent email|disposable|throwaway/i.test(error.message || "")) return { ok: false, message: NOT_PERMANENT };
      if (error) return { ok: false, message: /registered|exists/i.test(error.message || "") ? "This email already has an account. Sign in instead." : plain(error, "Couldn't create the account. Try again.") };
      return data && data.session ? { ok: true } : { ok: false, message: "Check your email to confirm, then sign in." };
    },
    async lookup(email) {
      const c = await sb();
      const { data, error } = await c.rpc("outclip_email_exists", { e: email });
      return { exists: !error && !!data };
    },
    async signIn(email, password) {
      const c = await sb();
      const tok = await captcha();
      const { error } = await c.auth.signInWithPassword(tok ? { email, password, options: { captchaToken: tok } } : { email, password });
      return error ? { ok: false, message: plain(error, "That password doesn't match this email.") } : { ok: true };
    },
    async sendCode(email, purpose) {
      const c = await sb();
      const tok = await captcha();
      const r = purpose === "reset"
        ? await c.auth.resetPasswordForEmail(email, withCaptcha({ redirectTo: location.origin + location.pathname }, tok))
        : await c.auth.signInWithOtp({ email, options: withCaptcha({ shouldCreateUser: purpose === "signup", emailRedirectTo: location.origin + location.pathname }, tok) });   // until the code template is on, the email carries a link back to this page
      if (r.error && purpose === "signup" && /permanent email|disposable|throwaway/i.test(r.error.message || "")) return { ok: false, message: NOT_PERMANENT };
      return r.error ? { ok: false, message: plain(r.error, "We couldn't send a code. Check the address and try again.") } : { ok: true };
    },
    async verify(email, token, purpose) {
      const c = await sb();
      const { error } = await c.auth.verifyOtp({ email, token, type: purpose === "reset" ? "recovery" : "email" });
      return error ? { ok: false, message: plain(error, "That code doesn't match. Check the newest email and try again.") } : { ok: true };
    },
    async setPassword(email, password) {
      const c = await sb();
      const { error } = await c.auth.updateUser({ password });
      return error ? { ok: false, message: plain(error, "Couldn't save the password. Try another one.") } : { ok: true };
    },
    async redirect(provider) {
      const c = await sb();
      const { error } = await c.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname + "?flow=start" } });
      return error ? { ok: false, message: plain(error, "That sign-in isn't available yet. Use your email.") } : { ok: true };
    },
    // 0.105.10: Google's own button (next/auth.js googleButton) hands back an ID token, so Google's consent screen names
    // ethlenos.com, not the Supabase project address the redirect flow shows. The raw nonce goes here, its SHA-256 to Google.
    async idToken(provider, token, nonce) {
      const c = await sb();
      const { error } = await c.auth.signInWithIdToken({ provider, token, nonce });
      return error ? { ok: false, message: plain(error, "Google sign-in didn't go through. Try again or use your email.") } : { ok: true };
    },
    // 0.125.0: false only when the server says this is a throwaway email domain (sign-up would be refused there).
    // Any error, or a server that doesn't have the check yet, counts as fine.
    async emailOk(email) {
      try {
        const c = await sb();
        const { data, error } = await c.rpc("eth_email_ok", { e: String(email || "") });
        return error ? true : data !== false;
      } catch (_) { return true; }
    },
    async signOut() { const c = await sb(); await c.auth.signOut(); }
  };

  /* The account's numbers live in Postgres (supabase/schema.sql). The browser can read its own row; it can never
     add Tokens and, since 0.125.0, never takes them either: the SERVER takes an edit's Tokens before the edit
     starts (free-run.sql: the at-run function for an Auto template, eth_clip_begin for Auto clip) and decides who
     gets the one free Auto template. Everything below that touches a run fails soft: a plain { ok: false, why },
     never a throw. */
  const OFF = { ok: false, why: "offline" };
  const data = {
    async me() {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) return null;
      const { data: row } = await c.from("accounts").select("tokens, plan, unlimited, created_at").single();
      const { data: led } = await c.from("ledger").select("delta, reason, at").order("at", { ascending: false }).limit(50);
      const { data: prof } = await c.from("profiles").select("handle, name, bio, avatar_url").eq("user_id", s.session.user.id).maybeSingle();
      // 0.122.x the server decides who still picks a username and who still sees the onboarding (eth_setup);
      // null when it can't be read, which means "unknown": the onboarding never opens on unknown
      let setup = null;
      try {
        const { data: st, error: se } = await c.rpc("eth_setup");
        if (!se && st && typeof st === "object") setup = { handleChosen: st.handle_chosen !== false, onboarded: st.onboarded !== false };
      } catch (_) { setup = null; }
      return { id: s.session.user.id, email: s.session.user.email, tokens: row ? row.tokens : 0, plan: row ? row.plan : "free", unlimited: !!(row && row.unlimited),
        since: row && row.created_at ? Date.parse(row.created_at) : Date.parse(s.session.user.created_at || "") || null, profile: prof || null, setup,
        ledger: (led || []).map((l) => ({ at: Date.parse(l.at), d: l.delta, why: l.reason })) };
    },
    /* 0.122.x the username a new account picks (eth_handle_*) and "finished or skipped the onboarding" (eth_onboarded).
       Plain results; a network or SDK failure is { ok: false, status: "offline" }, never a throw. */
    async handleCheck(h) {
      try {
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_handle_check", { h: String(h || "") });
        if (error || typeof r !== "string") return { ok: false, status: "offline" };
        return { ok: r === "ok", status: r };
      } catch (_) { return { ok: false, status: "offline" }; }
    },
    async handleSuggest(seeds) {
      try {
        const c = await sb();
        const list = (Array.isArray(seeds) ? seeds : []).map((x) => String(x || "").trim().slice(0, 60)).filter(Boolean).slice(0, 6);
        const { data: r, error } = await c.rpc("eth_handle_suggest", { seeds: list });
        if (error || !Array.isArray(r)) return { ok: false, status: "offline", list: [] };
        return { ok: true, status: "ok", list: r.filter((x) => typeof x === "string" && /^[a-z0-9_.]{3,24}$/.test(x)).slice(0, 4) };
      } catch (_) { return { ok: false, status: "offline", list: [] }; }
    },
    async handleSet(h) {
      try {
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_handle_set", { h: String(h || "") });
        if (error || typeof r !== "string") return { ok: false, status: "offline" };
        return { ok: r === "ok", status: r };
      } catch (_) { return { ok: false, status: "offline" }; }
    },
    async markOnboarded() {
      try {
        const c = await sb();
        const { error } = await c.rpc("eth_onboarded");
        return error ? { ok: false, status: "offline" } : { ok: true, status: "ok" };
      } catch (_) { return { ok: false, status: "offline" }; }
    },
    // the signed-in session's access token ("" when signed out or unreachable): the AI relay asks for it (intelligence.js)
    async accessToken() {
      try { const c = await sb(); const { data: s } = await c.auth.getSession(); return (s && s.session && s.session.access_token) || ""; } catch (_) { return ""; }
    },
    /* An Auto template's one AI call (the at-run edge function). body: { tpl, made, words, capStyle, tiers, rules,
       note, name, device, fp, turnstile }. The server reserves the run (the free one, or Tokens), writes the prompt
       itself and answers { ok: true, answer, mode, cost, left, free_why }, or { ok: false, why, free_why, cost, message }. */
    async atRun(body) {
      try {
        const c = await sb();
        const { data: r, error } = await c.functions.invoke("at-run", { body: body || {} });
        if (!error) return r && typeof r === "object" ? r : { ok: false, why: "server" };
        // a refusal (402, 400, 401, 502...) arrives as an error; its JSON says why
        let j = null;
        try { if (error.context && typeof error.context.json === "function") j = await error.context.json(); } catch (_) { j = null; }
        if (j && typeof j === "object") return Object.assign({ ok: false, why: "server" }, j, { ok: false });
        return { ok: false, why: error.context ? "server" : "offline" };
      } catch (_) { return OFF; }
    },
    // is my free Auto template there? { free: true } or { free: false, why }
    async freeState() {
      try {
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_free_state");
        if (error || !r || typeof r !== "object") return { free: false, why: "offline" };
        return { free: r.free === true, why: r.free === true ? null : r.why || "off" };
      } catch (_) { return { free: false, why: "offline" }; }
    },
    // Auto clip: the server works out the price and takes it before the edit starts
    async clipBegin(level, model, fast, secs) {
      try {
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_clip_begin", { p_level: String(level || ""), p_model: String(model || ""), p_fast: !!fast, p_secs: Number.isFinite(+secs) ? +secs : 0 });
        if (error || !r || typeof r !== "object") return OFF;
        return r;
      } catch (_) { return OFF; }
    },
    // Auto clip ended: ok = it finished; false = stopped or failed (the server may give the Tokens back)
    async clipEnd(run, ok) {
      try {
        if (!run) return { ok: false, why: "bad" };
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_clip_end", { p_run: run, p_ok: !!ok });
        if (error || !r || typeof r !== "object") return OFF;
        return r;
      } catch (_) { return OFF; }
    },
    emailOk(e) { return auth.emailOk(e); },
    // the admin page's Free templates numbers; null when it can't be read
    async adminFree() {
      try {
        const c = await sb();
        const { data: r, error } = await c.rpc("eth_admin_free");
        return error || !r || typeof r !== "object" ? null : r;
      } catch (_) { return null; }
    },
    async checkout(body) {
      const c = await sb();
      const { data: r, error } = await c.functions.invoke("polar-checkout", { body: Object.assign({}, body, { returnUrl: location.origin + location.pathname }) });
      if (error || !r || !r.url) throw new Error("Checkout isn't available right now.");
      location.href = r.url;   // Polar's own secure page; it comes back here when done
    },
    // 0.135.0: the same checkout, paid inside our own page (next/pay.js): only its one-use client_secret comes back
    async checkoutHere(body) {
      const c = await sb();
      const { data: r, error } = await c.functions.invoke("polar-checkout", { body: Object.assign({}, body, { embed: true, returnUrl: location.origin + location.pathname }) });
      if (error || !r || !r.client_secret) {
        // 2026-12-16 someone already on a plan changes it in Manage plan (polar-manage), never buys a second one
        let code = ""; try { code = error && error.context && (await error.context.json()).error; } catch (_) {}
        throw new Error(code === "has_plan" ? "You already have a plan. Change it from Manage plan." : "Checkout isn't available right now.");
      }
      return { client_secret: r.client_secret, server: r.server, currency: r.currency };
    },
    /* 2026-12-16 the person's own plan, through Polar (polar-manage): "status", "change" {plan, yearly}, "cancel",
       "resume", "keep" (drop a waiting downgrade), "refund" {order}. Amounts are always worked out by the server. */
    async manage(action, extra) {
      const c = await sb();
      const { data: r, error } = await c.functions.invoke("polar-manage", { body: Object.assign({ action }, extra || {}) });
      if (error || !r) {
        let m = ""; try { m = error && error.context && (await error.context.json()).error; } catch (_) {}
        throw new Error(m ? m[0].toUpperCase() + m.slice(1) + "." : "That didn't go through. Try again in a moment.");
      }
      return r;
    },
    // prices in every currency (public.prices, readable by anyone; the same table the payment server charges from)
    async prices() {
      const c = await sb();
      const { data, error } = await c.from("prices").select("cur, p");
      if (error || !data) return null;
      return Object.fromEntries(data.map((x) => [x.cur, x.p]));
    },
    /* 0.105.0 profiles and Flicks: everyone reads likes, comments and profiles; you write only your own (RLS) */
    async saveProfile(p) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const row = { user_id: s.session.user.id, handle: p.handle || null, name: p.name || null, bio: p.bio || null };
      if (p.avatar !== undefined) row.avatar_url = p.avatar || null;   // 0.105.14: undefined leaves the picture as it is
      // 0.122.x a username changed here is one the person chose (profiles.handle_chosen), like the onboarding's
      if (row.handle) {
        const { data: cur } = await c.from("profiles").select("handle").eq("user_id", s.session.user.id).maybeSingle();
        if (!cur || cur.handle !== row.handle) row.handle_chosen = true;
      }
      const { error } = await c.from("profiles").upsert(row);
      if (error) throw new Error(/duplicate|unique/i.test(error.message) ? "That username is taken. Try another." : /reserved/i.test(error.message) ? "That username is reserved. Try another." : /null value/i.test(error.message) ? "Choose a username." : /check/i.test(error.message) ? "Usernames are 3 to 24 letters, numbers, dots or underscores." : "Couldn't save. Try again.");
    },
    /* 0.105.14 (admin: profile pictures you can change): a square JPEG goes to the public avatars bucket in the
       user's own folder (storage RLS). Returns the public address; cleanAvatars removes the old ones once saved. */
    async uploadAvatar(blob) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const dir = s.session.user.id, name = dir + "/" + Date.now() + ".jpg";
      const { error } = await c.storage.from("avatars").upload(name, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw new Error("Couldn't upload that picture. Try again.");
      return c.storage.from("avatars").getPublicUrl(name).data.publicUrl;
    },
    /* after the profile is saved: remove every picture in my folder except the one in use (keep: its address, or "") */
    async cleanAvatars(keep) {
      try {
        const c = await sb();
        const { data: s } = await c.auth.getSession();
        if (!s || !s.session) return;
        const dir = s.session.user.id, { data: old } = await c.storage.from("avatars").list(dir, { limit: 100 });
        const stale = (old || []).map((o) => dir + "/" + o.name).filter((n) => !keep || !keep.endsWith("/avatars/" + n));
        if (stale.length) await c.storage.from("avatars").remove(stale);
      } catch (_) { /* a leftover file is harmless */ }
    },
    /* 0.111.0 (admin: "allow people to delete their accounts"): the pictures first (storage), then the account and
       everything that hangs off it, on the server (eth_delete_account), then sign out here */
    async deleteAccount() {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      await this.cleanAvatars("");
      await this.backupDropAll();
      const { error } = await c.rpc("eth_delete_account");
      if (error) throw new Error("Your account couldn't be deleted. Check your connection and try again.");
      try { await c.auth.signOut(); } catch (_) {}
    },
    // 0.111.0 the admin: the server alone decides (eth_is_admin: one confirmed address)
    async isAdmin() {
      try { const c = await sb(); const { data } = await c.rpc("eth_is_admin"); return data === true; } catch (_) { return false; }
    },
    /* 0.120.0 the onboarding's answers (NO UPLOAD/backend/supabase/onboarding.sql): one row per browser, keyed by
       EthData's anonymous id, so it works before sign-up; the server links it to the account once signed in */
    async saveOnboarding(record) { return obSend(obPayload(record, true)); },
    async adminOnboarding() {
      const c = await sb();
      const { data, error } = await c.rpc("eth_admin_onboarding");
      if (error) throw new Error("Only the admin can see this.");
      return data;
    },
    async adminOverview() {
      const c = await sb();
      const { data, error } = await c.rpc("eth_admin_overview");
      if (error) throw new Error("Only the admin can see this.");
      return data;
    },
    // 0.113.0: counted on the server (eth_flick_stats), so counts stay right past 1,000 rows
    async flickStats(ids) {
      const c = await sb();
      const { data, error } = await c.rpc("eth_flick_stats", { ids });
      if (error || !data) throw new Error("Couldn't load counts.");
      const out = {};
      ids.forEach((id) => { const x = data[id] || {}; out[id] = { likes: +x.likes || 0, comments: +x.comments || 0, reposts: +x.reposts || 0, liked: !!x.liked, saved: !!x.saved, reposted: !!x.reposted }; });
      return out;
    },
    // 0.114.0 the profile's Saved tab (mine only) and Reposts tab (anyone's): flick ids, newest first
    async flickSavedIds() {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) return [];
      const { data, error } = await c.from("flick_saves").select("flick_id, at").eq("user_id", s.session.user.id).order("at", { ascending: false }).limit(200);
      if (error) throw new Error("Couldn't load your saved videos.");
      return (data || []).map((r) => r.flick_id);
    },
    async flickRepostIds(userId) {
      const c = await sb();
      const { data, error } = await c.from("flick_reposts").select("flick_id, at").eq("user_id", userId).order("at", { ascending: false }).limit(200);
      if (error) throw new Error("Couldn't load reposts.");
      return (data || []).map((r) => r.flick_id);
    },
    async flickToggle(kind, id, on) {
      const c = await sb();
      const t = kind === "save" ? "flick_saves" : kind === "repost" ? "flick_reposts" : "flick_likes";
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const q = on ? c.from(t).insert({ flick_id: id }) : c.from(t).delete().eq("flick_id", id).eq("user_id", s.session.user.id);
      const { error } = await q;
      if (error && !/duplicate/i.test(error.message)) throw new Error("Couldn't save that. Try again.");
    },
    /* 0.105.11 (admin: comments like TikTok's): one level of replies (parent_id, the database keeps it one level
       deep) and likes on comments (flick_comment_likes). Returns top-level comments newest first, each with its
       replies oldest first, like counts and whether I liked it, and whether it is mine (so I can delete it). */
    async flickComments(id) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      const me = s && s.session ? s.session.user.id : null;
      const { data: rows, error } = await c.from("flick_comments").select("id, body, at, user_id, parent_id").eq("flick_id", id).order("at", { ascending: false }).limit(300);
      if (error) throw new Error("Couldn't load comments.");
      const list = rows || [], ids = list.map((r) => r.id), uids = [...new Set(list.map((r) => r.user_id))];
      const [{ data: profs }, { data: likes }] = await Promise.all([
        uids.length ? c.from("profiles").select("user_id, handle, name, avatar_url").in("user_id", uids) : Promise.resolve({ data: [] }),
        ids.length ? c.from("flick_comment_likes").select("comment_id, user_id").in("comment_id", ids) : Promise.resolve({ data: [] })
      ]);
      const by = {}; (profs || []).forEach((p) => { by[p.user_id] = p; });
      const lk = {}; (likes || []).forEach((l) => { const o = lk[l.comment_id] || (lk[l.comment_id] = { n: 0, me: false }); o.n++; if (l.user_id === me) o.me = true; });
      const one = (r) => ({ id: r.id, body: r.body, at: Date.parse(r.at), parent: r.parent_id || null, mine: !!me && r.user_id === me,
        handle: by[r.user_id] && by[r.user_id].handle, name: by[r.user_id] && by[r.user_id].name, avatar: by[r.user_id] && by[r.user_id].avatar_url,
        likes: (lk[r.id] || {}).n || 0, liked: !!(lk[r.id] || {}).me, replies: [] });
      const all = list.map(one), top = all.filter((r) => !r.parent), byId = {};
      top.forEach((r) => { byId[r.id] = r; });
      all.filter((r) => r.parent && byId[r.parent]).reverse().forEach((r) => byId[r.parent].replies.push(r));
      return top;
    },
    async flickComment(id, body, parent) {
      const c = await sb();
      const row = { flick_id: id, body: String(body).slice(0, 300) };
      if (parent) row.parent_id = parent;
      const { error } = await c.from("flick_comments").insert(row);
      if (error) throw new Error("Couldn't post that. Sign in and try again.");
    },
    async flickCommentLike(commentId, on) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const q = on ? c.from("flick_comment_likes").insert({ comment_id: commentId }) : c.from("flick_comment_likes").delete().eq("comment_id", commentId).eq("user_id", s.session.user.id);
      const { error } = await q;
      if (error && !/duplicate/i.test(error.message)) throw new Error("Couldn't save that. Try again.");
    },
    async flickCommentDelete(commentId) {
      const c = await sb();
      // 0.113.0: a delete that matched nothing (not yours, or already gone) is not a success
      const { data, error } = await c.from("flick_comments").delete().eq("id", commentId).select("id");
      if (error || !data || !data.length) throw new Error("Couldn't delete that. Try again.");
    },
    /* 0.112.0 (admin: "if the device the users are using cannot retrieve a project, they can always get it back from
       the backup storage we have"; backup is for paid plans, "upgrade to get storage backed up"). A project's backup:
       a row in project_backups (its name, kind, picture, size) and its files in the private "backups" bucket under
       <user>/<pid>/: snap.json and each piece of footage. The server decides who may back up (eth_can_backup). */
    /* 0.112.0 made templates (user_templates) and ideas (template_requests, kind 'suggestion').
       visibility: private (only the maker) or public (on their profile, anyone can use it); review: pending when
       sent for approval. Only the admin approves (eth_admin_review); an approved one becomes an official Auto template. */
    async tplRows(q) {
      const c = await sb();
      const { data, error } = await q(c.from("user_templates").select("id, user_id, name, about, spec, remix_of, visibility, review, official, uses, created_at, updated_at"));
      if (error) throw new Error("Couldn't load templates.");
      const rows = data || [], uids = [...new Set(rows.map((r) => r.user_id))];
      const { data: profs } = uids.length ? await c.from("profiles").select("user_id, handle").in("user_id", uids) : { data: [] };
      const me = await this.backupMe().catch(() => null);
      const by = {}; (profs || []).forEach((p) => { by[p.user_id] = p.handle; });
      return rows.map((r) => Object.assign(r, { handle: by[r.user_id] || "", mine: !!me && r.user_id === me }));
    },
    async tplMine() {
      const me = await this.backupMe();
      if (!me) return [];
      return this.tplRows((q) => q.eq("user_id", me).order("updated_at", { ascending: false }).limit(100));
    },
    async tplPublic() {
      return this.tplRows((q) => q.or("visibility.eq.public,official.eq.true").order("official", { ascending: false }).order("uses", { ascending: false }).limit(120));
    },
    // 0.114.0: search every published template by name and about (the words are escaped for the pattern)
    /* 0.115.0 (admin: "a follow plus a For You / Following switch ... when two people follow each other, they become
       friends, and their reposts show in each other's feed"): follows, the Following feed, people search */
    // 2026-12-16 the people who follow someone, or whom they follow (eth_follow_list: public profile fields only)
    async followList(who, kind) {
      const c = await sb(); const { data, error } = await c.rpc("eth_follow_list", { who: String(who), kind });
      if (error) throw new Error("Couldn't load the list. Try again.");
      return data || [];
    },
    async followInfo(who) {
      try { const c = await sb(); const { data } = await c.rpc("eth_follow_info", { who: String(who) }); return data || {}; } catch (_) { return {}; }
    },
    async follow(who, on) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const q = on ? c.from("follows").insert({ followee: String(who) }) : c.from("follows").delete().eq("follower", s.session.user.id).eq("followee", String(who));
      const { error } = await q;
      if (error && !/duplicate/i.test(error.message)) throw new Error("Couldn't do that. Try again.");
    },
    async followingFeed() {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) return null;
      const { data, error } = await c.rpc("eth_following_feed");
      if (error) throw new Error("Couldn't load Following.");
      return data || { follows: [], reposts: [] };
    },
    async searchUsers(q) {
      const w = String(q || "").replace(/[%_\\]/g, " ").trim().slice(0, 40);
      if (!w) return [];
      try { const c = await sb(); const { data } = await c.rpc("eth_search_users", { q: w }); return data || []; } catch (_) { return []; }
    },
    async tplSearch(q) {
      const w = String(q || "").replace(/[%_,()\\]/g, " ").trim().slice(0, 60);
      if (w.length < 2) return [];
      return this.tplRows((x) => x.or("visibility.eq.public,official.eq.true").or(`name.ilike.%${w}%,about.ilike.%${w}%`).limit(40));
    },
    async tplOf(userId) {
      return this.tplRows((q) => q.eq("user_id", userId).eq("visibility", "public").order("updated_at", { ascending: false }).limit(60));
    },
    async tplSave(t) {
      const c = await sb();
      if (!(await this.backupMe())) throw new Error("Sign in to save templates.");
      const row = { name: String(t.name || "").trim().slice(0, 40) || "My template", about: String(t.about || "").slice(0, 160), spec: t.spec || {},
        remix_of: t.remix_of || null, visibility: t.visibility === "public" ? "public" : "private", review: t.review === "pending" ? "pending" : "none" };
      const q = t.id ? c.from("user_templates").update(row).eq("id", t.id) : c.from("user_templates").insert(row);
      const { data, error } = await q.select().single();
      if (error) throw new Error("Couldn't save the template. Check your connection and try again.");
      return data;
    },
    async tplDelete(id) {
      const c = await sb();
      const { error } = await c.from("user_templates").delete().eq("id", id);
      if (error) throw new Error("Couldn't delete it. Try again.");
    },
    async tplUsed(id) { try { const c = await sb(); await c.rpc("eth_template_used", { tid: id }); } catch (_) {} },
    /* 0.135.0 community sounds (table sounds, bucket sounds). A sound is a short WAV its owner uploads into
       their own folder; it is 'pending' until the admin approves it (eth_admin_review 'sound'), and only 'ok'
       ones are shown to everyone. soundsOn() is false while the tables aren't there, and the editor then shows
       nothing of this. */
    async soundsOn() { try { const c = await sb(); const { error } = await c.from("sounds").select("id").limit(1); return !error; } catch (_) { return false; } },
    async sounds(q) {
      const c = await sb();
      const me = await this.backupMe();
      const cols = "id, name, seconds, path, state, uses, user_id";
      let ask = c.from("sounds").select(cols).eq("state", "ok").order("uses", { ascending: false }).order("created_at", { ascending: false }).limit(80);
      const word = String(q || "").replace(/[%_\\,()]/g, " ").trim();
      if (word) ask = ask.ilike("name", "%" + word + "%");
      const [{ data: rows, error }, { data: own }] = await Promise.all([ask,
        me ? c.from("sounds").select(cols).eq("user_id", me).neq("state", "ok").order("created_at", { ascending: false }).limit(20) : Promise.resolve({ data: [] })]);
      if (error) throw new Error("Couldn't load the sounds. Check your connection.");
      const list = (own || []).concat(rows || []), uids = [...new Set(list.map((r) => r.user_id))];
      const { data: profs } = uids.length ? await c.from("profiles").select("user_id, handle").in("user_id", uids) : { data: [] };
      const by = {}; (profs || []).forEach((p) => { by[p.user_id] = p.handle; });
      return { me: !!me, rows: list.map((r) => ({ id: r.id, name: r.name, seconds: Number(r.seconds) || 0, path: r.path, state: r.state, uses: r.uses || 0,
        mine: !!me && r.user_id === me, handle: by[r.user_id] || "", url: c.storage.from("sounds").getPublicUrl(r.path).data.publicUrl })) };
    },
    async soundShare(o) {
      const c = await sb();
      const me = await this.backupMe();
      if (!me) throw new Error("Sign in to share a sound.");
      const name = String(o.name || "").trim().slice(0, 60);
      if (name.length < 2) throw new Error("Give the sound a name.");
      if (!o.blob || o.blob.size > 1048576) throw new Error("That sound is too long to share.");
      const id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      const path = me + "/" + id + ".wav";
      const up = await c.storage.from("sounds").upload(path, o.blob, { contentType: "audio/wav", upsert: false });
      if (up.error) throw new Error(/row-level|policy|security/i.test(up.error.message || "") ? "You've shared as many sounds as you can for today." : "Couldn't upload it. Check your connection and try again.");
      const { error } = await c.from("sounds").insert({ name, seconds: Math.round(Math.min(21, Math.max(0.2, o.seconds || 0)) * 100) / 100, path });
      if (error) { try { await c.storage.from("sounds").remove([path]); } catch (_) {} throw new Error("Couldn't share it. Try again."); }
    },
    async soundUsed(id) { try { const c = await sb(); if (await this.backupMe()) await c.rpc("eth_sound_used", { sid: id }); } catch (_) {} },
    async soundRemove(r) {
      const c = await sb();
      const { error } = await c.from("sounds").delete().eq("id", r.id);
      if (error) throw new Error("Couldn't remove it. Try again.");
      try { await c.storage.from("sounds").remove([r.path]); } catch (_) {}
    },
    async soundReport(id) {
      const c = await sb();
      if (!(await this.backupMe())) throw new Error("Sign in to report a sound.");
      const { error } = await c.from("sound_reports").insert({ sound_id: id });
      if (error && error.code !== "23505") throw new Error("Couldn't send the report. Try again.");
    },
    // the admin's queue: sounds waiting, and live ones somebody reported
    async soundsWaiting() {
      const c = await sb();
      const cols = "id, name, seconds, path, state, uses, user_id";
      const { data: reps } = await c.from("sound_reports").select("sound_id").limit(500);
      const n = {}; (reps || []).forEach((r) => { n[r.sound_id] = (n[r.sound_id] || 0) + 1; });
      const ids = Object.keys(n);
      const [{ data: wait }, { data: flagged }] = await Promise.all([
        c.from("sounds").select(cols).eq("state", "pending").order("created_at", { ascending: true }).limit(100),
        ids.length ? c.from("sounds").select(cols).eq("state", "ok").in("id", ids) : Promise.resolve({ data: [] })]);
      const list = (wait || []).concat(flagged || []), uids = [...new Set(list.map((r) => r.user_id))];
      const { data: profs } = uids.length ? await c.from("profiles").select("user_id, handle").in("user_id", uids) : { data: [] };
      const by = {}; (profs || []).forEach((p) => { by[p.user_id] = p.handle; });
      return list.map((r) => ({ id: r.id, name: r.name, seconds: Number(r.seconds) || 0, state: r.state, reports: n[r.id] || 0, handle: by[r.user_id] || "",
        url: c.storage.from("sounds").getPublicUrl(r.path).data.publicUrl }));
    },
    async tplSuggest(o) {
      const c = await sb();
      if (!(await this.backupMe())) throw new Error("Sign in to send an idea.");
      const { error } = await c.from("template_requests").insert({ kind: "suggestion", status: "pending", name: String(o.name || "").trim().slice(0, 80),
        note: String(o.what || "").trim().slice(0, 500), contact: o.link ? String(o.link).trim().slice(0, 200) : null, template: {}, app_version: window.SenotelVersion && SenotelVersion.version ? String(SenotelVersion.version).slice(0, 20) : null });
      if (error) throw new Error("Couldn't send it. Check your connection and try again.");
    },
    async mySuggestions() {
      const c = await sb();
      if (!(await this.backupMe())) return [];
      const { data } = await c.from("template_requests").select("id, name, note, status, created_at").eq("kind", "suggestion").order("created_at", { ascending: false }).limit(50);
      return data || [];
    },
    async adminReview(what, id, ok) {
      const c = await sb();
      const { error } = await c.rpc("eth_admin_review", { what, rid: id, ok: !!ok });
      if (error) throw new Error("Only the admin can do that.");
    },
    // 0.113.0 notifications (written by the server: replies, likes on comments, template and idea answers, the admin's queue)
    async notifications() {
      const c = await sb();
      if (!(await this.backupMe())) return [];
      const { data, error } = await c.from("notifications").select("id, kind, title, body, link, read_at, at").order("at", { ascending: false }).limit(60);
      if (error) throw new Error("Couldn't load notifications.");
      return data || [];
    },
    async notifUnread() {
      try {
        const c = await sb();
        if (!(await this.backupMe())) return 0;
        const { count } = await c.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
        return count || 0;
      } catch (_) { return 0; }
    },
    async notifRead(ids) { try { const c = await sb(); await c.rpc("eth_notifications_read", { ids: ids && ids.length ? ids : null }); } catch (_) {} },
    async backupMe() {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      return s && s.session ? s.session.user.id : null;
    },
    async backupCan() {
      try { const c = await sb(); if (!(await this.backupMe())) return false; const { data } = await c.rpc("eth_can_backup"); return data === true; } catch (_) { return false; }
    },
    async backupPut(pid, row, snap, files) {
      const c = await sb(), me = await this.backupMe();
      if (!me) throw new Error("Sign in first.");
      const dir = me + "/" + pid + "/", bk = c.storage.from("backups"), kept = [];
      let bytes = 0;
      for (const f of files) {
        if (f.size > 50 * 1024 * 1024) { kept.push({ key: f.key, size: f.size, stored: false }); continue; }
        if (!f.same) {
          const { error } = await bk.upload(dir + f.key, f.blob, { upsert: true, contentType: f.blob.type || "application/octet-stream" });
          if (error) throw new Error("backup upload");
        }
        kept.push({ key: f.key, size: f.size, stored: true }); bytes += f.size;
      }
      const js = new Blob([JSON.stringify(snap)], { type: "application/json" });
      const { error: e2 } = await bk.upload(dir + "snap.json", js, { upsert: true, contentType: "application/json" });
      if (e2) throw new Error("backup upload");
      const { error } = await c.from("project_backups").upsert(Object.assign({}, row, { pid, bytes: bytes + js.size, files: kept }));
      if (error) throw new Error("backup row");
      return kept;
    },
    async backupList() {
      const c = await sb();
      if (!(await this.backupMe())) return [];
      const { data, error } = await c.from("project_backups").select("pid, name, kind, tpl, at, bytes, thumb, files").order("at", { ascending: false }).limit(200);
      if (error) return [];
      return data || [];
    },
    async backupGet(pid) {
      const c = await sb(), me = await this.backupMe();
      if (!me) throw new Error("Sign in first.");
      const dir = me + "/" + pid + "/", bk = c.storage.from("backups");
      const { data: row } = await c.from("project_backups").select("files").eq("pid", pid).maybeSingle();
      const { data: js, error } = await bk.download(dir + "snap.json");
      if (error || !js) throw new Error("That backup couldn't be downloaded. Check your connection and try again.");
      const snap = JSON.parse(await js.text()), out = {};
      for (const f of ((row && row.files) || []).filter((x) => x.stored)) {
        const { data } = await bk.download(dir + f.key);
        if (data) out[f.key] = data;
      }
      return { snap, files: out };
    },
    async backupDrop(pid) {
      const c = await sb(), me = await this.backupMe();
      if (!me) return;
      const bk = c.storage.from("backups"), dir = me + "/" + pid;
      const { data } = await bk.list(dir, { limit: 1000 });
      if (data && data.length) await bk.remove(data.map((o) => dir + "/" + o.name));
      await c.from("project_backups").delete().eq("pid", pid);
    },
    async backupDropAll() {
      try {
        const c = await sb(), me = await this.backupMe();
        if (!me) return;
        const { data } = await c.storage.from("backups").list(me, { limit: 1000 });
        for (const d of data || []) await this.backupDrop(d.name);
        const { data: rows } = await c.from("project_backups").select("pid");
        for (const r of rows || []) await this.backupDrop(r.pid);
      } catch (_) { /* the account's rows go with it on the server */ }
    },
    /* Studio teams (NO UPLOAD/backend/supabase/teams-2026-12.sql). The server decides everything: who is on which
       team, who owns it, how many places and Tokens there are. Until that migration is applied these calls fail and
       next/team.js says so plainly; nothing here pretends. */
    async teamCall(fn, args, fallback) {
      const c = await sb();
      const { data, error } = await c.rpc(fn, args || {});
      if (error) {
        const m = String(error.message || "");
        if (/does not exist|schema cache|not find the function/i.test(m)) throw new Error("Teams aren't switched on yet.");
        throw new Error(/no free places/i.test(m) ? "All places on the team are taken." : /expired|already used/i.test(m) ? "This invite has expired or was already used."
          : /another email/i.test(m) ? "This invite is for a different email. Sign in with that one." : /already on a team/i.test(m) ? "You're already on a team. Leave it first."
          : /already on the team/i.test(m) ? "They're already on the team." : /look right/i.test(m) ? "That email doesn't look right."
          : /paused/i.test(m) ? "The team is paused until Studio is renewed." : /part of Studio/i.test(m) ? "Teams are part of Studio."
          : /back the project up/i.test(m) ? "That project isn't backed up yet. Try again in a moment." : fallback || "Couldn't do that. Check your connection and try again.");
      }
      return data;
    },
    teamState() { return this.teamCall("eth_team_state", {}, "Couldn't load your team."); },
    teamCreate(name) { return this.teamCall("eth_team_create", { team_name: name || null }); },
    teamRename(name) { return this.teamCall("eth_team_rename", { team_name: name }); },
    teamInvite(email) { return this.teamCall("eth_team_invite", { invite_email: email || null }, "Couldn't make the invite. Try again."); },
    teamCancelInvite(id) { return this.teamCall("eth_team_cancel_invite", { iid: id }); },
    teamPeek(tok) { return this.teamCall("eth_team_invite_peek", { tok }); },
    teamAccept(tok) { return this.teamCall("eth_team_accept", { tok }, "Couldn't join the team. Try again."); },
    teamLeave() { return this.teamCall("eth_team_leave", {}); },
    teamRemove(id) { return this.teamCall("eth_team_remove", { who: id }); },
    teamClose() { return this.teamCall("eth_team_close", {}); },
    async teamExported() { try { await this.teamCall("eth_team_exported", {}); } catch (_) {} },
    teamShare(p, on, row) { row = row || {}; return this.teamCall("eth_team_share", { p, on_off: !!on, p_name: row.name || null, p_kind: row.kind || null, p_thumb: row.thumb || null }); },
    // a teammate's shared project, read from the maker's backup (allowed by the share; see the migration's storage policy)
    async teamShareGet(owner, pid) {
      const c = await sb();
      const dir = owner + "/" + pid + "/", bk = c.storage.from("backups");
      const { data: row } = await c.from("project_backups").select("files, name, kind, thumb").eq("user_id", owner).eq("pid", pid).maybeSingle();
      const { data: js, error } = await bk.download(dir + "snap.json");
      if (error || !js) throw new Error("That project couldn't be downloaded. Check your connection and try again.");
      const snap = JSON.parse(await js.text()), out = {};
      for (const f of ((row && row.files) || []).filter((x) => x.stored)) {
        const { data } = await bk.download(dir + f.key);
        if (data) out[f.key] = data;
      }
      return { snap, files: out, row: row || {} };
    },
    // offline the SDK never loads: listening is then simply skipped (callers fire and forget, so a rejection here was unhandled)
    async onSignedIn(fn) { let c; try { c = await sb(); } catch (e) { return false; } c.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN") fn(); }); return true; },
    /* 0.129.0 social connections (next/social.js): one call to the "social" Edge Function as the signed-in person.
       socialUp says whether that function exists at all (it answers 401 to a stranger; a missing one is 404). */
    async social(path, body) {
      const c = await sb();
      const { data: s } = await c.auth.getSession();
      if (!s || !s.session) throw new Error("Sign in first.");
      const r = await fetch(C.supabaseUrl + "/functions/v1/social/" + path, {
        method: body ? "POST" : "GET",
        headers: { Authorization: "Bearer " + s.session.access_token, apikey: C.supabaseKey, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined
      });
      return r.json();
    },
    async socialUp() {
      try { const r = await fetch(C.supabaseUrl + "/functions/v1/social/status", { headers: { apikey: C.supabaseKey }, cache: "no-store" }); return r.status === 401 || r.ok; }
      catch (_) { return false; }
    }
  };

  window.OUTCLIP_ACCOUNTS = Object.assign(window.OUTCLIP_ACCOUNTS || {}, { auth, data, pay: C.payments ? { checkout: (o) => data.checkout(o), here: (o) => data.checkoutHere(o) } : null });

  /* 0.120.0 the onboarding's answers. The flow (next/onboard.js) calls ethOnboardSave(record) with its localStorage
     "eth-ob" record when "Where did you find us?" is answered or skipped, and at the end. This is feedback the person
     chose to give, not passive tracking, so it goes even with learning data off, but then only the "found" answer
     and whether they skipped or finished. One word from a fixed list per answer; the only free text is the short
     "Other" answer. An identical payload is never sent twice; nothing here may throw. */
  const OB = { why: ["business", "brand", "clients", "fun"], pain: ["time", "ideas", "consistency", "polish"],
    goal: ["w1", "w3", "w5", "daily"], found: ["instagram", "tiktok", "youtube", "ai", "other"] };
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  function obPayload(record, full) {
    const r = record && typeof record === "object" ? record : {}, a = r.answers || {}, d = r.demo || {};
    const pick = (k) => (OB[k].indexOf(a[k]) >= 0 ? a[k] : null);
    const found = pick("found");
    const other = found === "other" && typeof a.foundOther === "string"
      ? a.foundOther.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || null : null;
    const p = { found, found_other: other, skipped: !!r.skipped, finished: !!r.done && !r.skipped };
    if (full) {
      const secs = d.secs == null ? NaN : +d.secs;
      Object.assign(p, { why: pick("why"), pain: pick("pain"), goal: pick("goal"), demo_done: !!d.done,
        demo_secs: Number.isFinite(secs) ? Math.max(0, Math.min(3600, Math.round(secs))) : null });
    }
    return p;
  }
  const obAnon = () => { try { const id = window.EthData && EthData.anonId ? EthData.anonId() : ""; return /^[a-f0-9]{32}$/.test(id) ? id : ""; } catch (_) { return ""; } };
  async function obSend(p) {
    try {
      const id = obAnon();
      if (!id) return { ok: false };
      const c = await sb();
      const { error } = await c.rpc("eth_onboard", { p_anon: id, p });
      return { ok: !error };
    } catch (_) { return { ok: false }; }
  }
  let obLast = "";
  window.ethOnboardSave = function (record) {
    try {
      if (!record || typeof record !== "object") return Promise.resolve({ ok: false });
      const E = window.EthData, full =!(E && E.on && E.on() === false);
      const p = obPayload(record, full);
      return data.backupMe().catch(() => null).then((uid) => {
        // the same answers from the same browser and the same account (or none): already sent
        const key = JSON.stringify(p) + "|" + obAnon() + "|" + (uid || "");
        if (key === obLast || key === lsGet("eth-ob-sent")) return { ok: true };
        obLast = key;
        return obSend(p).then((r) => { if (r.ok) lsSet("eth-ob-sent", key); else obLast = ""; return r; });
      }).catch(() => ({ ok: false }));
    } catch (_) { return Promise.resolve({ ok: false }); }
  };
  /* signing in (or coming back signed in) with onboarding answers on this browser: send them once more, so the row
     gets the account (the key above includes the account, so this goes once per account, then never again) */
  function obRelink(c) {
    try {
      c.auth.onAuthStateChange((ev, session) => {
        if ((ev !== "SIGNED_IN" && ev !== "INITIAL_SESSION") || !session) return;
        let rec = null;
        try { rec = JSON.parse(lsGet("eth-ob") || "null"); } catch (_) {}
        if (!rec || !rec.answers || !Object.keys(rec.answers).length) return;
        setTimeout(() => { window.ethOnboardSave(rec); }, 0);   // outside the auth callback (the SDK's lock)
      });
    } catch (_) {}
  }
})();
