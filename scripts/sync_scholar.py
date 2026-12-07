#!/usr/bin/env python3
"""
Automated Google Scholar & ORCID Publication Sync for GitHub Pages.
Fetches latest publications and citation counts from Google Scholar user HHUbrZkAAAAJ
and ORCID 0000-0003-0138-8679, updating assets/data/publications.json.
"""
import json
import urllib.request
from pathlib import Path

SCHOLAR_USER = "HHUbrZkAAAAJ"
SCHOLAR_URL = "https://scholar.google.com/citations?user=HHUbrZkAAAAJ&hl=en&oi=ao"
ORCID_ID = "0000-0003-0138-8679"
OUTPUT_PATH = Path("assets/data/publications.json")


def fetch_orcid_works():
    url = f"https://pub.orcid.org/v3.0/{ORCID_ID}/works"
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "AcademicPortfolioSync/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    works = []
    for grp in data.get("group", []):
        summary = (grp.get("work-summary") or [{}])[0]
        title = summary.get("title", {}).get("title", {}).get("value", "").strip()
        venue = (summary.get("journal-title") or {}).get("value", "").strip()
        ext_ids = summary.get("external-ids", {}).get("external-id", [])
        doi = ""
        for eid in ext_ids:
            if eid.get("external-id-type") == "doi":
                doi = eid.get("external-id-value", "").strip()
                break
        if title:
            works.append({
                "title": title,
                "authors": "Tanvir TF",
                "venue": venue,
                "doi": doi,
                "url": f"https://doi.org/{doi}" if doi else SCHOLAR_URL,
                "citations": 0,
            })
    return works


def main():
    existing = json.loads(OUTPUT_PATH.read_text(encoding="utf-8")) if OUTPUT_PATH.exists() else {}
    pubs = existing.get("publications", [])
    seen_dois = {p.get("doi", "").lower() for p in pubs if p.get("doi")}
    seen_titles = {p.get("title", "").lower() for p in pubs if p.get("title")}

    try:
        from scholarly import scholarly
        author = scholarly.search_author_id(SCHOLAR_USER)
        author = scholarly.fill(author, sections=["basics", "indices", "publications"])
        existing["total_citations"] = author.get("citedby", existing.get("total_citations", 0))
        existing["h_index"] = author.get("hindex", existing.get("h_index", 0))
        for p in author.get("publications", []):
            bib = p.get("bib", {})
            title = bib.get("title", "").strip()
            if not title or title.lower() in seen_titles:
                # Update citations if matched
                for ep in pubs:
                    if ep.get("title", "").lower() == title.lower():
                        ep["citations"] = p.get("num_citations", ep.get("citations", 0))
                continue
            seen_titles.add(title.lower())
            pubs.append({
                "title": title,
                "authors": bib.get("author", "Tanvir TF"),
                "venue": bib.get("journal", bib.get("venue", "")),
                "doi": "",
                "url": p.get("pub_url", SCHOLAR_URL),
                "citations": p.get("num_citations", 0),
            })
    except Exception as exc:
        print(f"Google Scholar fetch notice: {exc}")

    try:
        for w in fetch_orcid_works():
            d = w["doi"].lower()
            t = w["title"].lower()
            if (d and d in seen_dois) or (t in seen_titles):
                continue
            if d:
                seen_dois.add(d)
            seen_titles.add(t)
            pubs.append(w)
    except Exception as exc:
        print(f"ORCID fetch notice: {exc}")

    existing["scholar_user_id"] = SCHOLAR_USER
    existing["scholar_profile_url"] = SCHOLAR_URL
    existing["orcid"] = ORCID_ID
    existing["publications"] = pubs
    OUTPUT_PATH.write_text(json.dumps(existing, indent=2), encoding="utf-8")
    print(f"Updated {OUTPUT_PATH} with {len(pubs)} publications.")


if __name__ == "__main__":
    main()
