# 🛒 CartShare — Collaborative Shopping

A real-time collaborative shopping cart for shared living or group orders.

## Features
- **Create or Join a Room** with a unique 6-character code
- **Shared Cart** — add/remove items that everyone in the room can see
- **Real-time Sync** — changes broadcast instantly across all open tabs via BroadcastChannel API
- **Activity Log** — live feed showing who added or removed what
- **Participants Panel** — see everyone in the room and their item count
- **Free Shipping Tracker** — visual progress bar toward the $75 threshold
- **Receipt Generator** — printable order summary with per-person cost breakdown
- **Responsive** — works on mobile and desktop

## Running Locally

No build step required. Just open the file in your browser:

```
open index.html
```

Or serve it with any static server:

```bash
npx serve .
# or
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

## Testing Multi-User Collaboration

1. Open `index.html` in **two separate browser tabs**
2. In Tab 1 — enter your name and click **Create a Room**
3. Copy the 6-letter room code shown in the header
4. In Tab 2 — enter a different name, paste the code, and click **Join Room**
5. Add items in either tab and watch them appear in real time on the other

## Folder Structure

```
cartshare/
├── index.html          # Main app
├── css/
│   └── style.css       # All styles (responsive, print)
├── js/
│   └── app.js          # App logic (state, sync, storage)
└── README.md
```

## Technologies Used

- **HTML5** — semantic structure, form inputs
- **CSS3** — Flexbox, Grid, CSS variables, `@media print`, animations
- **Vanilla JavaScript** — BroadcastChannel API, localStorage, DOM events
- **Google Fonts** — Space Grotesk + Inter

## Deployment

Deploy to any static host:
- **Vercel**: `vercel --prod`
- **Netlify**: drag the folder into the Netlify dashboard
- **GitHub Pages**: push to a repo and enable Pages in Settings

## Submission

Format: `BatchID_FullName_CartShare`
