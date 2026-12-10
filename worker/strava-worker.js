/**
 * Cloudflare Worker: Strava OAuth + activity proxy for the Running Economy app.
 *
 * The purpose of this worker is to keep Strava's Client Secret secret.
 * The app is a static page in a public GitHub repo, so it can NEVER have
 * access to the Client Secret directly. Only this worker (which runs isolated
 * at Cloudflare with the secret stored as an encrypted variable) may perform
 * the actual token exchange with Strava.
 *
 * ─── Setup ────────────────────────────────────────────────────────────────
 * 1. Create a Strava API application at https://www.strava.com/settings/api
 *    - Authorization Callback Domain: andsteiner.github.io
 *    - Note the "Client ID" and "Client Secret"
 * 2. Create a free Cloudflare account at https://dash.cloudflare.com/
 * 3. Workers & Pages → Create → Create Worker → give it a name → Deploy
 * 4. "Edit code" → delete the default code → paste ALL of this file → Deploy
 * 5. Worker → Settings → Variables and Secrets → add two secrets:
 *      STRAVA_CLIENT_ID      (from step 1)
 *      STRAVA_CLIENT_SECRET  (from step 1)
 * 6. Copy the worker's URL (e.g. https://running-economy.<your-name>.workers.dev)
 *    and paste it as STRAVA_WORKER_URL in index.html, together with the
 *    Client ID as STRAVA_CLIENT_ID.
 * ───────────────────────────────────────────────────────────────────────────
 */

const ALLOWED_ORIGIN = "https://andsteiner.github.io";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
}

async function handleExchange(request, env) {
  const { code } = await request.json();
  if (!code) return jsonResponse({ message: "missing code" }, 400);

  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  const data = await res.json();
  return jsonResponse(data, res.status);
}

async function handleRefresh(request, env) {
  const { refresh_token } = await request.json();
  if (!refresh_token) return jsonResponse({ message: "missing refresh_token" }, 400);

  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      refresh_token,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  return jsonResponse(data, res.status);
}

// Plain proxy: the client sends its own access token, and the worker simply
// forwards the call to Strava (avoiding the browser's CORS restriction).
async function handleActivities(request) {
  const auth = request.headers.get("Authorization");
  if (!auth) return jsonResponse({ message: "missing Authorization header" }, 401);

  const url = new URL(request.url);
  const stravaUrl = new URL("https://www.strava.com/api/v3/athlete/activities");
  for (const key of ["after", "before", "page", "per_page"]) {
    if (url.searchParams.has(key)) stravaUrl.searchParams.set(key, url.searchParams.get(key));
  }

  const res = await fetch(stravaUrl, { headers: { Authorization: auth } });
  const data = await res.text();
  return new Response(data, {
    status: res.status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
}

// Shoe/bike details (name and total distance) for the shoe tracker.
// Only Strava gear ids (letters and digits, e.g. "g12345") are passed on.
async function handleGear(request) {
  const auth = request.headers.get("Authorization");
  if (!auth) return jsonResponse({ message: "missing Authorization header" }, 401);
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[A-Za-z0-9]{1,32}$/.test(id)) return jsonResponse({ message: "invalid gear id" }, 400);

  const res = await fetch(`https://www.strava.com/api/v3/gear/${id}`, { headers: { Authorization: auth } });
  const data = await res.text();
  return new Response(data, {
    status: res.status,
    headers: { "Content-Type": "application/json", ...corsHeaders() },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }
    const url = new URL(request.url);
    try {
      if (url.pathname === "/exchange" && request.method === "POST") return await handleExchange(request, env);
      if (url.pathname === "/refresh" && request.method === "POST") return await handleRefresh(request, env);
      if (url.pathname === "/activities" && request.method === "GET") return await handleActivities(request);
      if (url.pathname === "/gear" && request.method === "GET") return await handleGear(request);
      return jsonResponse({ message: "not found" }, 404);
    } catch (err) {
      return jsonResponse({ message: err.message }, 500);
    }
  },
};
