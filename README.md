<div align="center">

<img src="assets/favicon.svg" alt="" width="96">

# Skill Tree

**Every AI skill, grown on one tree.**
An interactive 3D map of 49,968 free learning resources across 76 AI skills.

![HTML](https://img.shields.io/badge/HTML-c2610f?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-8a3a0a?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ffc766?style=for-the-badge&logo=javascript&logoColor=black)
![No build step](https://img.shields.io/badge/build_step-none-e08a1e?style=for-the-badge)
![Contributions welcome](https://img.shields.io/badge/contributions-welcome-c2610f?style=for-the-badge)

<img src="assets/preview.jpg" alt="The graph view: a glowing golden tree with a topic on each of its 17 branches" width="100%">

</div>

## ✨ What's inside

- 🌳 **Graph:** a glowing 3D tree that grows as the page opens. Topics are its branches, skills its twigs, resources its leaves. Drag to turn it, scroll to zoom, Shift-drag to move it
- 🎡 **Wheel:** spin through 17 topics and see how they connect
- 🧰 **Tools:** 97 AI tools in orbit, sorted by category, with the matching list beside the circle
- 📝 **Notes:** write your own, link them with `[[name]]`, and watch them join the graph
- 🔎 **Find:** press `F` to search everything
- ✅ **Progress:** mark skills as learned, saved in your browser

## 🚀 Run it

Open `index.html` in your browser. That's it: no install, no build step.

To put it online, upload the folder to Vercel, Netlify, Cloudflare Pages or GitHub Pages.

## 📝 Your second brain

- Type `[[` in a note to link it to a topic, a skill or another note. `[[name|other text]]` works too.
- Press `N` for a new note, or search a new title in Find to create it.
- Each note shows a small graph of its connections and lists its backlinks with the line that links to it.
- Topic and skill pages list your notes about them. **Write a note** there starts one that's already linked.
- The brain button on the graph shows only your notes and what they link to. Until you write one, it shows the whole map.
- Renaming a note updates every link to it.
- Notes are saved only in your browser, so clearing browser data deletes them. **Export all** downloads a `.zip` of Markdown files as a backup.
- **Import** takes `.md` files or that `.zip`.

## 🗂️ Files

| File | What it does |
|---|---|
| `config.js` | Title, links, social links, contact email, pricing tiers (placeholders) |
| `app.js` | Graph, wheel, tools orbit, panels, search |
| `notes.js` | Notes: storage, links, Markdown, import and export |
| `tests/notes.test.js` | Notes checks: run `node tests/notes.test.js` |
| `styles.css` | All styling |
| `data/catalog.js` | Topics, skills, tools, connections |
| `data/graph.js` | The sample of resources drawn as dots in the graph |
| `tree.js`, `data/tree.js` | The 3D tree: how it is drawn, and its model |
| `loader.js` | The loading screen |
| `tree/build.mjs` | Sculpts the model. Run `node tree/build.mjs` after adding or removing topics or skills |
| `data/<skill>.js` | Resources, as `[title, type, url, level, author]` |

## 🤝 Contributing

Contributions are welcome, so feel free to join in!

1. 🍴 Fork this repository
2. 🌱 Create a branch for your change
3. 🧪 Check that it still works by opening `index.html` directly
4. 📬 Open a pull request that says what you changed and why

Found a bug or have an idea? [Open an issue](https://github.com/adm04/Skill-tree/issues). To suggest or fix a learning resource, use the [original catalog](https://github.com/unicodef1wn/aiskilltree).

## ©️ Copyright and credits

Website code © 2026 [adm04](https://github.com/adm04), under the [MIT License](LICENSE). Designed and developed by ADM.

The MIT License covers only the website code. This project also builds on other people's work, which keeps its own terms:

- 🎨 **Design and concept:** [AI Skill Tree](https://aiskilltree.xyz) by unicodef1wn. The interface code here was written from scratch.
- 📚 **Catalog in `data/`:** © 2026 unicodef1wn and AI Skill Tree contributors, from [unicodef1wn/aiskilltree](https://github.com/unicodef1wn/aiskilltree), under the terms in [`LICENSE-CATALOG`](LICENSE-CATALOG). Keep that file with the project.
- 🖼️ **Icons:** Hugeicons free set. Brand icons belong to their owners.
- 🌳 **Tree model:** sculpted with [Sculta](https://github.com/wrong-nebula/sculta) (MIT)
- ⚙️ **Graph physics:** d3-force (ISC, [`vendor/LICENSE-d3`](vendor/LICENSE-d3))
- 🔤 **Fonts:** Host Grotesk and Poppins (SIL Open Font License)
