/* /delete-account — inserts into Supabase public.deletion_requests with the public anon key.
   RLS + column grants allow anon INSERT (phone, name, note, source) only; no reads. */
(function () {
  "use strict";

  const FALLBACK_ERROR = "We could not record your request. Please try again or email korleyboye14@gmail.com.";
  const form = document.getElementById("delete-form");
  if (!form) return;
  const cfg = window.EBB_SUPABASE || {};
  const status = document.getElementById("form-status");
  const button = document.getElementById("submit-btn");
  const phoneInput = document.getElementById("phone");
  const nameInput = document.getElementById("name");
  const trap = document.getElementById("website");

  function show(msg, kind) {
    status.textContent = msg;
    status.className = "form-status" + (kind ? " " + kind : "");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const phone = phoneInput.value.replace(/[\s\-().]/g, "");
    if (!/^\+?[0-9]{7,15}$/.test(phone)) {
      show("Enter the phone number you use to sign in to Brain Bank, e.g. +233 24 000 0000.", "error");
      phoneInput.focus();
      return;
    }
    const done = () => {
      form.reset();
      show("Request received. We will delete your account and data within 30 days.", "ok");
    };
    if (trap.value) return done();
    if (!cfg.url || !cfg.anonKey) return show(FALLBACK_ERROR, "error");

    button.disabled = true;
    show("Sending…");
    try {
      const name = nameInput.value.trim().slice(0, 120);
      const r = await fetch(`${cfg.url}/rest/v1/deletion_requests`, {
        method: "POST",
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ phone, name: name || null, source: "web" }),
      });
      if (r.ok) done();
      else show(FALLBACK_ERROR, "error");
    } catch {
      show("Network error. Please try again or email korleyboye14@gmail.com.", "error");
    } finally {
      button.disabled = false;
    }
  });
})();
