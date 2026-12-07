# WogNext website (static)

Plain static website. No Node.js, no build step.

```
index.html          main page
css/styles.css      all styling
js/app.js           page content and interactions (React + htm)
assets/favicon.svg  site icon
robots.txt
```

React 18.3.1, ReactDOM 18.3.1 (cdnjs) and htm 3.1.1 (jsDelivr) and the Google Fonts load from their CDNs, so visitors need internet access. All other paths are relative.

## Deploy on GitHub + Cloudflare Pages
1. Create a GitHub repository and upload everything in this folder (so `index.html` is at the repository root).
2. Cloudflare: Workers & Pages -> Create -> Pages -> Connect to Git -> choose the repository.
3. Framework preset: **None**. Build command: leave **empty**. Build output directory: **/** (or leave empty).
4. Save and Deploy. Add `wognext.com` under Custom domains.

## Edit
- Text, services, FAQ, contact email (`EMAIL`): top of `js/app.js`.
- Colours and fonts: `css/styles.css`.

To test locally, open `index.html` in a browser, or run `python3 -m http.server` in this folder.
