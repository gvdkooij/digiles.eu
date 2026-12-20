/* Digiles results client. No secrets and no persistent student data. */
(() => {
  "use strict";
  window.DigilesResults = Object.freeze({
    async submit(result) {
      if (!result || typeof result.studentNumberLast4 !== "string" || !/^[0-9]{4}$/.test(result.studentNumberLast4) || !Number.isInteger(result.laptopNumber) || result.laptopNumber < 1 || result.laptopNumber > 9999) {
        return { accepted: false, confirmed: false, status: "invalid_request" };
      }
      // Explicit allowlist: never send name, class, full student number, or unrelated fields.
      const payload = { exerciseId: result.exerciseId, attemptId: result.attemptId, studentNumberLast4: result.studentNumberLast4, laptopNumber: result.laptopNumber, score: result.score, maxScore: result.maxScore, mistakes: result.mistakes, durationSeconds: result.durationSeconds };
      try {
        const response = await fetch("/api/results.php", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify(payload),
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
