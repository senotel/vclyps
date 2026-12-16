/* next/config.js: the switches that turn the previews into the real thing.
   Empty values keep the labelled PREVIEW (nothing leaves the device, nothing
   is charged). These two values are public by design (Supabase's URL and its
   publishable/anon key are meant for browsers; Row Level Security protects
   the data). Secret keys never go here: Polar's token and Supabase's
   service_role key live only in Supabase's secrets (supabase/SETUP.md). */
window.OUTCLIP_CONFIG = {
  supabaseUrl: "https://thfwydpugnvwwzmrhszz.supabase.co",   // Ethlenos project, senotel's Org (Singapore)
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRoZnd5ZHB1Z252d3d6bXJoc3p6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUzMDk5MzQsImV4cCI6MjExMDg4NTkzNH0.gD69OcjCj-JDSVqU4Y3x9OziTuby0hHl9ucZM8GnKZY",   // the anon key (public by design)
  googleClientId: "110039088688-2qju7s9634hlrg5seq2ohprpgkd490gf.apps.googleusercontent.com",     // 0.105.10: the Google OAuth "Web application" client ID (the one in Supabase > Auth > Google). Set it and Google's screen says Ethlenos, not supabase.co
  oauth: ["google"],       // 0.94.1: Google on (admin enabled it 2026-11-23); add "apple" once it is switched on in Supabase
  instantSignup: true,   // 0.92.0: sign up with email + password, no code (Supabase "Confirm email" is off until our own email domain works)
  payments: true,        // 0.134.1: Polar connected in TEST mode (sandbox); the server lets only the owner's account check out until POLAR_SERVER is "production"
  turnstileSiteKey: ""   // 0.125.0: Cloudflare Turnstile's site key (public). Empty: no bot check is loaded or sent (next/trust.js)
};
