# Technodex

A directory of software frameworks, languages and developer tools, online at [technodex.fr](https://technodex.fr).

- Browse, search, filter and sort tools by category
- See each tool's latest version, maintenance status, licence and related tools
- Compare up to three tools side by side
- Copy version and status badges for your own README

## Run locally

There is no build step. Serve the folder over HTTP:

```
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Data

All entries live in `data/frameworks.json`. A GitHub Actions workflow refreshes version numbers every Monday.

After adding or renaming an entry, run `python scripts/generate_sitemap.py`.

## Contact

Thoth Technologies: [contact@thoth.fr](mailto:contact@thoth.fr)
