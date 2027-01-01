"""Regenerate sitemap.xml and data/versions.json (used by the badges) from data/frameworks.json. Run from anywhere."""
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://technodex.fr/"

frameworks = json.loads((ROOT / "data/frameworks.json").read_text(encoding="utf-8"))
urls = [BASE, BASE + "audit.html", BASE + "legal.html"]
urls += [f"{BASE}details.html?id={quote(fw['slug'])}" for fw in frameworks]

lines = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
lines += [f"  <url><loc>{url}</loc></url>" for url in urls]
lines.append("</urlset>")
(ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"Wrote {len(urls)} URLs")

versions = {fw["slug"]: fw["latest_stable_version"] for fw in frameworks}
(ROOT / "data/versions.json").write_text(
    json.dumps(versions, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {len(versions)} versions")
