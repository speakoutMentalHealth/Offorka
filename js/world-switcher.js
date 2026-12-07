/* JO Adaptive Experience — tab-scoped worlds; no unload listeners or tracking. */
(function () {
  "use strict";
  const WORLDS = ["signature", "holographic", "emerald", "platinum"];
  const SESSION = "offorka-active-world-v1";
  const LAST = "offorka-last-world-v1";
  const LOCK = "offorka-world-lock-v1";
  const root = document.documentElement;
  const valid = value => WORLDS.includes(value);
  const read = (kind, key) => { try { return window[kind].getItem(key); } catch { return null; } };
  const write = (kind, key, value) => {
    try { window[kind].setItem(key, value); return window[kind].getItem(key) === value; }
    catch { return false; }
  };
  const remove = (kind, key) => {
    try { window[kind].removeItem(key); return window[kind].getItem(key) === null; }
    catch { return false; }
  };
  const lock = read("localStorage", LOCK);
  const current = read("sessionStorage", SESSION);
  let world = valid(lock) ? lock : valid(current) ? current : WORLDS[(WORLDS.indexOf(read("localStorage", LAST)) + 1) % WORLDS.length];
  if (!valid(lock) && !valid(current)) {
    // Advance only if we can retain the choice across refreshes.
    if (write("sessionStorage", SESSION, world)) write("localStorage", LAST, world);
    else world = "signature";
  }
  if (valid(lock)) write("sessionStorage", SESSION, world);
  function apply(value) {
    world = value;
    root.dataset.world = value;
  }
  apply(world);
  function initSelector() {
    const select = document.getElementById("worldPreference");
    const status = document.getElementById("worldStatus");
    if (!select || !status) return;
    const names = {signature:"Original Signature",holographic:"Digital Universe",emerald:"Emerald Prestige",platinum:"Platinum Edition"};
    function sync(message) {
      const fixed = read("localStorage", LOCK);
      select.value = valid(fixed) ? fixed : "auto";
      status.textContent = message || "Current: " + names[world] + (valid(fixed) ? " · fixed" : " · rotates on new visits");
    }
    sync();
    select.addEventListener("change", () => {
      const value = select.value;
      if (value === "auto") {
        const ok = remove("localStorage", LOCK);
        write("sessionStorage", SESSION, world);
        sync(ok ? "Automatic rotation resumes on the next new visit." : "Preference storage is unavailable.");
      } else if (valid(value)) {
        const ok = write("localStorage", LOCK, value);
        write("sessionStorage", SESSION, value);
        apply(value);
        sync(ok ? undefined : "Preview only — preference storage is unavailable.");
      }
    });
    window.addEventListener("pageshow", () => {
      const fixed = read("localStorage", LOCK);
      const saved = read("sessionStorage", SESSION);
      if (valid(fixed)) apply(fixed);
      else if (valid(saved)) apply(saved);
      sync();
    });
  }
  // Restore the same world when returning via the browser's back/forward cache.
  window.addEventListener("pageshow", () => {
    const fixed = read("localStorage", LOCK);
    const saved = read("sessionStorage", SESSION);
    if (valid(fixed)) apply(fixed);
    else if (valid(saved)) apply(saved);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSelector, {once:true});
  else initSelector();
}());
