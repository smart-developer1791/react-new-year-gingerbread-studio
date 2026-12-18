<div align="center">

# 🍪 New Year Gingerbread Studio

**Pipe icing, set sugar pearls, and share a gingerbread cookie visitors can decorate**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas](https://img.shields.io/badge/Canvas-2D-A58AE0?style=for-the-badge)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![MIT License](https://img.shields.io/badge/License-MIT-F8D295?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Highlights

- Decorate a star, tree, mitten, or gingerbread person. Choose from three doughs and baking mats.
- Pipe smooth raised icing with variable pen pressure, place glossy sugar pearls, and erase decorations with undo and redo.
- Start from one of four finished designs or a blank cookie. Export a transparent 1280 × 1280 PNG or include the baking mat.
- Share the current cookie as an interactive widget or as a finished greeting. Save the editable project as JSON.

## 🍪 Decorate a cookie

1. Choose **Snow Star**, **Evergreen**, **Rosy Mitten**, **Sugar Friend**, or **Blank cookie** from **Starting design**. You can also change the cutter, dough, or baking mat directly. Decorations retain their positions and are clipped to the selected cutter.
2. Select **Pipe** and drag to draw. A tap adds a drop. Choose **Pearls** to place one pearl per tap or **Erase** to remove icing and pearls. Adjust size and choose a swatch or a custom color.
3. Enable **Use stylus pressure** for a pressure-sensitive pen. With a keyboard, focus the cookie and use the arrows to move the tip. Use Shift with an arrow to move farther. Space or Enter starts or finishes a line, or places a pearl. Escape cancels an active stroke and Home centers the tip.
4. Use **Undo** and **Redo** to revisit changes. **Clear icing** removes all decorations. The studio saves the editable draft in the current browser.
5. Open **Cookie settings** to edit the title, write a greeting, and select whether visitors can decorate. Use **PNG** to save the image or **Project** to save an editable copy.

## 🧩 Add the cookie to a website

Choose **Export widget → Download JS**, upload `new-year-gingerbread.js`, and paste its snippet where the cookie should appear.

```html
<div id="new-year-gingerbread"></div>
<script defer src="/assets/new-year-gingerbread.js"
  data-target="#new-year-gingerbread"></script>
```

Set **Script path or URL** to the uploaded file and give each mount a distinct element ID. The script includes the current design, texture, painter, and styles. Shadow DOM scopes the controls and the canvas adapts to the width of the container.

With decorating enabled, **Done** reveals the greeting and emits an event. The read-only view shows the greeting when it opens. Visitors can save a transparent PNG in either mode.

```js
document.addEventListener('new-year-gingerbread:finished', ({ detail }) => {
  console.log(detail.title, detail.shape, detail.icing, detail.pearls)
})
```

`icing` and `pearls` count stored decorating operations. They include marks partly or fully covered by a later eraser operation. For a nonce-based Content Security Policy, set the nonce on the script tag to pass it to the widget stylesheet.

## 🧪 Test the integration

- **Test embed** opens the current export on a plain HTML page. Toggle the narrow container, try the host controls, and finish a cookie to see the event arrive.
- **Download test HTML** includes the widget and its texture in the page. Open the saved file directly in a browser to test offline.
- Visit `/embed-demo.html` on your dev server or deployed site to try the default design outside the studio.
- Run `npm test` to check stroke sampling, pressure, cutter geometry, presets, undo and redo, project files, and embed markup.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Studio | React 19, TypeScript 5.9, Lucide React, CSS |
| Painting | Canvas 2D, Path2D, coalesced Pointer Events, clipped decoration layers |
| Material | Local WebP texture, procedural lighting, Canvas gradients |
| Widget | One JavaScript file, Shadow DOM, CSS container queries |
| Project files | Versioned JSON and browser localStorage |
| Build and tests | Vite 8, Node.js 24.14.0, Node.js test runner |
| Hosting | Netlify or Cloudflare Pages |

## 🧱 Architecture

The painter caches the dough and baking mat in one canvas and committed decoration in another. Mouse, touch, and pen input share 640 × 640 design coordinates. Sampled lines form a pressure-dependent outline with rounded tips. A separate layer lets an eraser clear icing while keeping the cookie intact. The preview redraws when the pointer or design changes, and PNG rendering uses the same scene at twice the design resolution.

The widget decodes the bundled texture from bytes without requesting an image URL. [Canvas image decoding](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)

```text
react-new-year-gingerbread-studio/
├── public/
│   ├── embed-demo.html
│   └── fonts/
├── src/
│   ├── cookie/            # Cutters, recipes, material, and Canvas painter
│   ├── runtime/           # Standalone widget and stylesheet
│   ├── studio/            # Project files, export, and undo history
│   ├── ui/                # Tool panels, counter, and dialogs
│   ├── App.tsx
│   └── index.css
├── tests/
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the Node.js version in [.node-version](.node-version).

```bash
npm ci
npm run dev
```

`npm run build` checks TypeScript and creates `dist/` with the studio, demo page, and one-file runtime. `npm run preview` serves the production output locally.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Import the GitHub repository and select the production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repository. Set `react-new-year-gingerbread-studio` for a nested project. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

The repository includes [netlify.toml](netlify.toml). [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Deploy to Cloudflare Pages](https://img.shields.io/badge/Deploy_to_Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**, then select the repository and production branch.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repository. Set `react-new-year-gingerbread-studio` for a nested project. |

Choose **Save and Deploy**. The output directory is configured in [wrangler.jsonc](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 🖼️ Artwork

The baked surface was made with the built-in ImageGen tool and prepared as [baked-crumb.webp](src/cookie/baked-crumb.webp). The cutter shapes, icing, sugar pearls, and mats are drawn in Canvas. The project includes a custom [favicon](public/gingerbread-icon.png).

<details>
<summary>Gingerbread material prompt</summary>

> Use case: photorealistic-natural. Asset type: square overhead color texture for a Canvas gingerbread cookie. A macro photograph directly overhead of the baked face of one undecorated gingerbread biscuit, filling the entire frame as one seamless-looking continuous surface with no silhouette or edges visible. Medium golden cinnamon brown, gently toasted, very fine pores and small natural baking bubbles in a dense matte cookie. Keep the texture fairly uniform in tone with soft diffuse daylight and fine believable short-scale color variation. The full frame is usable as a texture crop. No icing, crumbs on top, spices, sugar, chocolate chips, letters, utensils, background, distinct cracks, hands, borders, or watermark.

</details>

## 📄 License

The code is [MIT](LICENSE). Dependency notices ship with the build. [Inter license](public/fonts/Inter-LICENSE) · [Bricolage Grotesque license](public/fonts/Bricolage-Grotesque-LICENSE)
