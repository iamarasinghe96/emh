# ECH Modular Homes – homepage clone (demo)

A static copy of the echmodularhomes.com.au homepage, used as the base for a
client-portal prototype (the portal will hang off the account icon, top right).

- `index.html` + `assets/` – the cloned homepage. Open `index.html` directly, or serve the folder:
  `python3 -m http.server 8000` then visit http://localhost:8000
- `tools/build_clone.py` – regenerates the clone from a saved copy of the live page.
  Tracking, checkout and app scripts are stripped; theme CSS/JS, fonts and images are local.
  Nav links still point at the live site.

Not affiliated with or published by ECH Modular Homes – internal demo only.
