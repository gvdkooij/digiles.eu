/* Digiles results client. No secrets and no persistent student data. */
(() => {
  "use strict";
  window.DigilesResults = Object.freeze({
    async submit(result) {
      try {
        const response = await fetch("/api/results.php", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify(result),
          signal: AbortSignal.timeout(15000)
        });
        const body = await response.json();
        // Accepted means queued/accepted by Microsoft, not confirmed storage.
        return { accepted: response.status === 202, confirmed: false,
                 status: body.status || "delivery_uncertain", httpStatus: response.status };
      } catch {
        return { accepted: false, confirmed: false, status: "delivery_uncertain" };
      }
    }
  });
})();
