# Setup and Run

Check TypeScript:

```bash
tsc --version
```

If needed:

```bash
npm install -g typescript
```

Compile:

```bash
tsc script.ts
```

This creates:

```text
script.js
```

Open `index.html` in Chrome.

After editing `script.ts`, compile again:

```bash
tsc script.ts
```

Or use:

```bash
tsc script.ts --watch
```

Edit `script.ts`, not the generated `script.js`.
