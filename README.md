# Snake 3D

A colorful 3D snake game set across three tropical islands. Guide the snake to the apples, grow your score, and try to beat your best result.

## Play

- **Desktop:** Use the arrow keys or `WASD` to move.
- **Touch devices:** Swipe or use the on-screen direction controls.
- Use the island buttons to switch between Palm Cove, Coral Bay, and Sunset Isle.
- Sound, pause, score, and best-score controls are available during play.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## Build for static hosting

```bash
npm ci
npm run build
```

The generated static site is written to `dist/`. It can be hosted by GitHub Pages, Netlify, Vercel, or any static file host.

For a GitHub Pages project site, build with a relative asset base:

```bash
npm run build -- --base=./
```

The repository is published at:

<https://github.com/darkleon/snake3d-gpt-astra-6.3>

## Credits

Created together with **GPT 6.3 Astera**.

### GPT 6.3 Astera usage

The recorded collaboration usage was:

| Metric | Value |
|---|---:|
| Calls | 58 |
| Requests per minute | 1 |
| Tokens per minute | 33.1K |
| Total tokens, including cache | 1.2M |
| Input tokens | 1.2M |
| Output tokens | 20.1K |
| Cache tokens | 402.7K |
| Cache hit rate | 34% |
| Cache read tokens | 402.7K |
| Cache write tokens | 0 |

Built with [Three.js](https://threejs.org/), [Vite](https://vite.dev/), [Lucide](https://lucide.dev/), and [Fontsource](https://fontsource.org/).
