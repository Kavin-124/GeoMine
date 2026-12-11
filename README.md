# GeoMine
Responsive mining-themed authentication frontend built with HTML, CSS and JavaScript. No dependencies or build step.

## Run locally
Open `index.html` in a browser, or run `python -m http.server 8000` in this folder and open http://localhost:8000.

## Publish to GitHub
Create an empty repository named `geomine`, then run these commands from this folder (replace YOUR_USERNAME):

```sh
git init
git add .
git commit -m "Build GeoMine authentication frontend"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/geomine.git
git push -u origin main
```
In repository Settings > Pages, select Deploy from a branch, main, / (root), then Save.

## Features and limitations
Login/register switching, native form validation, password confirmation, visibility toggle, responsive layout. This is a frontend demo: no accounts are created, no credentials are stored or sent, and remember-me, password recovery and social login require backend integration. Requested roles must be approved server-side. For production use HTTPS, secure server-managed sessions, password hashing, rate limiting and authorized OAuth configuration.

The background is a crop of the generated GeoMine design reference, not a photograph of a verified mine.
