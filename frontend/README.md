# Hand Gesture Mouse Controller – Frontend

React + Vite frontend for the Hand Gesture Mouse Controller app.

## How to run

### 1. Install dependencies

From the project root (or from `frontend`):

```bash
cd frontend
npm install
```

If you use pnpm:

```bash
cd frontend
pnpm install
```

### 2. Start the dev server

```bash
npm run dev
```

Or with pnpm:

```bash
pnpm dev
```

The app will be available at **http://localhost:5173** (or the next free port, e.g. **http://localhost:5174**, if 5173 is in use—check the terminal output).

### 3. Build for production

```bash
npm run build
```

Output is in the `dist/` folder.

### 4. Preview production build

```bash
npm run preview
```

---

## Scripts

| Script    | Command           | Description                    |
|----------|-------------------|--------------------------------|
| **dev**  | `npm run dev`     | Start Vite dev server         |
| **build**| `npm run build`   | Build for production          |
| **preview** | `npm run preview` | Serve production build locally |

---

## Is the frontend complete?

Yes. The frontend is wired end-to-end for the gesture controller:

- **Login / Signup / Guest** – All go to the dashboard (no backend auth).
- **Dashboard** – Master control, camera preview, gesture detection, sensitivity, system status.
- **Backend integration** – Calls `http://localhost:8000/api` for:
  - Start/stop tracking
  - Status polling (FPS, camera, gesture)
  - Sensitivity updates
  - Camera stream (`/api/camera/stream/`).

### What was added so it runs

- **`index.html`** – Vite entry page and mount point for the app.
- **`src/main.tsx`** – React entry: mounts `App` and imports global styles.
- **`src/styles/fonts.css`** – Stub file so `index.css` can import it without errors.
- **Missing npm deps** – Added to `package.json`: `@radix-ui/react-label`, `@radix-ui/react-checkbox`, `@radix-ui/react-switch`, `@radix-ui/react-slider`, `@radix-ui/react-slot`, `class-variance-authority`, and `tw-animate-css`. Run `npm install` once after pulling.

### Using the app

1. Start the **backend** first (Django on port 8000).
2. Start the **frontend** with `npm run dev`.
3. Open **http://localhost:5173**.
4. Use **Login**, **Signup**, or **Continue as Guest** to reach the dashboard.
5. On the dashboard, turn **Master Control** ON to start gesture tracking and see the camera feed.

---

## Tech stack

- **React 18** + **TypeScript**
- **Vite 6**
- **React Router 7**
- **Tailwind CSS 4** + **tw-animate-css**
- **Radix UI** (dialogs, dropdowns, etc.)
- **Lucide React** (icons)

---

## Project structure

```
frontend/
├── index.html          # Entry HTML (Vite)
├── src/
│   ├── main.tsx       # React entry
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   ├── components/   # Reusable UI + gesture components
│   │   └── pages/        # Login, Signup, Dashboard, Profile
│   └── styles/          # Global CSS, Tailwind, theme
├── package.json
└── vite.config.ts
```

---

## Troubleshooting

- **Blank page** – Ensure the backend is running and CORS allows `http://localhost:5173`.
- **Camera feed not loading** – Turn Master Control ON and check that `http://localhost:8000/api/camera/stream/` works in the browser.
- **Port in use** – Vite will pick another port (e.g. 5174); use the URL shown in the terminal.
