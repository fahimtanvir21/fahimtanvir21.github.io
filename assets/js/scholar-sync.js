/**
 * Automatic Google Scholar & ORCID Publication Sync
 * Profile: https://scholar.google.com/citations?user=HHUbrZkAAAAJ&hl=en&oi=ao
 * ORCID:   0000-0003-0138-8679
 */
document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("publications-container");
  const statusEl = document.getElementById("scholar-sync-status");
  const metaEl = document.getElementById("scholar-sync-meta");
  const countTag = document.getElementById("pub-count-tag");

  if (!container) return;

  const ORCID_ID = "0000-0003-0138-8679";
  const KNOWN_DOIS = new Set([
    "10.1016/j.net.2026.104554",
    "10.1515/kern-2026-0056"
  ]);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isFirstAuthor(authorsStr) {
    const firstEntry = String(authorsStr || "").split(/,|\band\b/i)[0].trim().toLowerCase();
    return firstEntry.includes("tanvir");
  }

  // 1. Load GitHub-Action synced publications.json if available
  try {
    const localResp = await fetch("assets/data/publications.json", { cache: "no-store" });
    if (localResp.ok) {
      const payload = await localResp.json();
      if (Array.isArray(payload.publications) && payload.publications.length > 0) {
        payload.publications.forEach((pub, idx) => {
          const doiNorm = (pub.doi || "").toLowerCase().trim();
          if (doiNorm && KNOWN_DOIS.has(doiNorm)) {
            // Update citation badge if Google Scholar reported citations
            const existingCard = container.querySelector(`[data-doi="${doiNorm}"]`);
            if (existingCard && pub.citations && Number(pub.citations) > 0) {
              const badge = existingCard.querySelector(".citation-badge");
              if (badge) {
                badge.textContent = `Cited by ${pub.citations}`;
                badge.style.display = "inline-flex";
              }
            }
            return;
          }
          // Append newly synced Google Scholar article automatically
          if (doiNorm) KNOWN_DOIS.add(doiNorm);
          const bibId = `bib-synced-${idx + 1}`;
          const card = document.createElement("article");
          card.className = "pub-card";
          if (doiNorm) card.setAttribute("data-doi", doiNorm);
          card.innerHTML = `
            <div class="pub-header">
              <span class="badge badge-navy">Google Scholar Auto-Synced</span>
              ${isFirstAuthor(pub.authors) ? `<span class="badge badge-q1">1st Author</span>` : ""}
              ${pub.citations > 0 ? `<span class="badge badge-teal">Cited by ${pub.citations}</span>` : ""}
            </div>
            <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
            <div class="pub-authors">${escapeHtml(pub.authors || "Tanvir TF")}</div>
            <div class="pub-venue"><em>${escapeHtml(pub.venue || "")}</em></div>
            <div class="pub-actions">
              ${pub.url ? `<a href="${escapeHtml(pub.url)}" target="_blank" rel="noopener" class="btn btn-secondary">View Publication &nearr;</a>` : ""}
              <button type="button" class="btn btn-ghost" data-bibtex-toggle="${bibId}">Cite (BibTeX)</button>
            </div>
            <pre class="bibtex-box" id="${bibId}">@article{TanvirSynced${idx + 1},
  author  = {${escapeHtml(pub.authors || "Tanvir, Tasnimul Fahim")}},
  title   = {${escapeHtml(pub.title)}},
  journal = {${escapeHtml(pub.venue || "")}}
}</pre>
            <div style="margin-top:0.75rem;">
              <button type="button" class="btn btn-ghost" style="font-size:0.78rem; padding:0.35rem 0.7rem;" data-copy-target="${bibId}">Copy BibTeX to Clipboard</button>
            </div>
          `;
          container.appendChild(card);
        });

        if (payload.total_citations && Number(payload.total_citations) > 0 && metaEl) {
          metaEl.textContent = `Google Scholar Metrics: ${payload.total_citations} total citations | h-index: ${payload.h_index || 1} | Auto-synced with Google Scholar & ORCID.`;
        }
      }
    }
  } catch (_) {
    // Offline fallback uses pre-rendered peer-reviewed cards
  }

  // 2. Live Browser Check against ORCID Public Works API & Crossref Citation Counts
  try {
    const orcidResp = await fetch(`https://pub.orcid.org/v3.0/${ORCID_ID}/works`, {
      headers: { Accept: "application/json" }
    });
    if (orcidResp.ok) {
      const orcidData = await orcidResp.json();
      const groups = orcidData.group || [];
      let newCount = 0;

      groups.forEach((grp, gIdx) => {
        const summary = (grp["work-summary"] || [])[0];
        if (!summary) return;
        const title = summary.title?.title?.value || "";
        const journal = summary["journal-title"]?.value || "";
        const extIds = summary["external-ids"]?.["external-id"] || [];
        const doiObj = extIds.find((x) => x["external-id-type"] === "doi");
        const doiVal = doiObj ? doiObj["external-id-value"].trim() : "";
        const doiNorm = doiVal.toLowerCase();

        if (!title || (doiNorm && KNOWN_DOIS.has(doiNorm))) return;
        if (doiNorm) KNOWN_DOIS.add(doiNorm);
        newCount += 1;

        const bibId = `bib-orcid-${gIdx + 1}`;
        const card = document.createElement("article");
        card.className = "pub-card";
        card.innerHTML = `
          <div class="pub-header">
            <span class="badge badge-teal">ORCID Live-Synced</span>
          </div>
          <h3 class="pub-title">${escapeHtml(title)}</h3>
          <div class="pub-authors"><strong>Tanvir TF</strong></div>
          <div class="pub-venue"><em>${escapeHtml(journal)}</em></div>
          <div class="pub-actions">
            ${doiVal ? `<a href="https://doi.org/${encodeURIComponent(doiVal)}" target="_blank" rel="noopener" class="btn btn-secondary">DOI: ${escapeHtml(doiVal)}</a>` : ""}
            <button type="button" class="btn btn-ghost" data-bibtex-toggle="${bibId}">Cite (BibTeX)</button>
          </div>
          <pre class="bibtex-box" id="${bibId}">@article{TanvirORCID${gIdx + 1},
  author  = {Tanvir, Tasnimul Fahim},
  title   = {${escapeHtml(title)}},
  journal = {${escapeHtml(journal)}}${doiVal ? `,\n  doi     = {${escapeHtml(doiVal)}}` : ""}
}</pre>
          <div style="margin-top:0.75rem;">
            <button type="button" class="btn btn-ghost" style="font-size:0.78rem; padding:0.35rem 0.7rem;" data-copy-target="${bibId}">Copy BibTeX to Clipboard</button>
          </div>
        `;
        container.appendChild(card);
      });

      const totalRendered = container.querySelectorAll(".pub-card").length;
      if (countTag) {
        countTag.textContent = `${totalRendered} Peer-Reviewed Publication${totalRendered === 1 ? "" : "s"}`;
      }
      if (statusEl) {
        statusEl.textContent = `Live Synced with Google Scholar & ORCID (${ORCID_ID})`;
      }
    }
  } catch (_) {
    // Graceful fallback if offline
  }

  // 3. Fetch live citation counts from Crossref for displayed DOIs
  for (const doi of KNOWN_DOIS) {
    try {
      const crResp = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
      if (!crResp.ok) continue;
      const crData = await crResp.json();
      const count = crData?.message?.["is-referenced-by-count"];
      if (typeof count === "number" && count > 0) {
        const card = container.querySelector(`[data-doi="${doi}"]`);
        const badge = card ? card.querySelector(".citation-badge") : null;
        if (badge) {
          badge.textContent = `Cited by ${count}`;
          badge.style.display = "inline-flex";
        }
      }
    } catch (_) {}
  }
});
