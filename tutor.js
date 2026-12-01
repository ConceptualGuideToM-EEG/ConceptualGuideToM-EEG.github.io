// Shared helper for the portals: passcode handling and calls to the Worker.
// Only the Worker address and the passcode the reader typed are used here. No API keys.
(function () {
  // >>> Set this to your Worker address after deploying (Cloudflare shows it) <<<
  const WORKER_URL = "https://meeg-tutor.YOUR-SUBDOMAIN.workers.dev";

  const KEY = "meeg_passcode";
  const isIndex = document.currentScript && document.currentScript.dataset.gate === "index";

  function getCode() { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  function setCode(c) { try { sessionStorage.setItem(KEY, c); } catch (e) {} }
  function clearCode() { try { sessionStorage.removeItem(KEY); } catch (e) {} }

  async function post(path, code, payload) {
    let resp;
    try {
      resp = await fetch(WORKER_URL + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Passcode": code },
        body: JSON.stringify(payload || {}),
      });
    } catch (e) {
      throw new Error("Could not reach the tutor service. Please check your connection and try again.");
    }
    let data = {};
    try { data = await resp.json(); } catch (e) {}
    return { status: resp.status, ok: resp.ok, data };
  }

  // Check a passcode with the Worker. Returns true/false.
  async function verify(code) {
    const r = await post("/auth", code);
    if (r.ok) { setCode(code); return true; }
    return false;
  }

  // Send a chat. Returns { textResponse } so the portals' existing code keeps working.
  async function chat(persona, messages, extra) {
    const code = getCode();
    const r = await post("/chat", code, Object.assign({ persona, messages }, extra || {}));
    if (r.status === 401) {
      clearCode();
      location.href = "index.html?expired=1";
      throw new Error("Passcode not accepted. Please enter it again.");
    }
    if (!r.ok) throw new Error((r.data && r.data.error) || "The tutor is not available right now.");
    return { textResponse: r.data.reply };
  }

  // Portals other than the index need a passcode in this browser session.
  if (!isIndex && !getCode()) location.replace("index.html");

  window.MEEG = { getCode, setCode, clearCode, verify, chat };
})();
