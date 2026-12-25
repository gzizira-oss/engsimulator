# Editing the website

1. Open https://app.pagescms.org and sign in with GitHub.
2. When asked, install the Pages CMS GitHub App for this repository only.
3. Open the repository `engsimulator`.

## What you can change
- **Home page and settings**: text, pictures, contact email.
- **Simulators**: description, picture, longer description and the three "How it works" texts.
- **Text pages**: About, Privacy, Terms; add new pages (for example Contact).

Each save is a commit on GitHub. The checks run automatically; a red cross on GitHub means the change was not accepted (for example a missing picture).
The live site changes only once the hosting rebuilds from the repository: build command `npm run build`, output folder `dist/site`, variable `SITE_URL` = your address.

## Pictures
PNG, JPG, WebP or GIF, ideally under 300 KB, about 1200 x 630 pixels. Only use pictures you own or are licensed to use.
Pictures appear on the website, not in the single offline file. The first save after uploading must select the picture in its field.

## Not editable here
Simulator names (page addresses depend on them), calculations, drawings and layout.
