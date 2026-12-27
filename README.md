# MANDARIN — Citrus Field Notes

## Publish online with GitHub Pages

This project is preconfigured for the repository `mandarin` under the GitHub account `mycomputer098543-glitch`.

1. On GitHub, create a **public** repository named `mandarin` (do not add a README, license, or .gitignore).
2. Upload the contents of this folder to the repository root. Make sure `.github/workflows/deploy.yml` is included.
3. Open the repository's **Settings → Pages**.
4. Under **Build and deployment**, select **GitHub Actions** as the source.
5. Open **Actions** and wait for the **Deploy to GitHub Pages** workflow to finish successfully.

The site URL will be:

https://mycomputer098543-glitch.github.io/mandarin/

## Run locally

```bash
npm install
npm run dev
```

## Build locally

```bash
npm run build
```

## Included

- Procedural mandarin geometry and generated peel color/normal maps.
- Three.js PBR materials, studio lighting, shadows and ACES tone mapping.
- GSAP scroll choreography and exploded fruit view.
- Rapier rigid-body interaction.
- Responsive Russian-language editorial layout.
