# QueueFlow

A real-time Queue & Token Management System built with **React 18**, **Tailwind CSS**, and **Firebase Realtime Database**—running directly in the browser with zero build steps.

## Features

### Public Landing Page (`index.html`)
- **One-Click Navigation:** Direct access to the **User Portal** and **Live Queue Status**.
- **Live Queue Load Indicator:** Displays current branch/queue load (`Light`, `Moderate`, or `Busy`) based on real-time wait times.

### User Portal (`user.html`)
- **Digital Token Issuance:** Select a service category to generate a token with an estimated wait time.
- **Running Late (Swap Down):** Users can move their own waiting token down by 2 spots if they need extra time.
- **"You're Up Next" Alerts:** Triggers a native browser notification and a pulsing visual banner when the user's token is 1–2 spots away.

### Staff Desk / Admin Portal
- **Queue Controls:** Call the next token, complete active services, and track the **Served Today** counter.
- **No-Show Grace Timer:** Starts a 30-second countdown when a token is called, with one-click **Mark No-Show** and **Push Back** actions.
- **Audio Controls:** Built-in toggle on the Staff Desk to enable or disable audio announcements/chimes.

### Live Display & Dynamic Metrics (`store.js`)
- **Real-Time Sync:** Powered by Firebase Realtime Database listeners so all screens update instantaneously.
- **Dynamic Wait Times:** Records `calledAt` and `completedAt` timestamps to calculate actual average service times on the fly.

---

## Tech Stack
- **Frontend:** React 18 (CDN), Tailwind CSS (CDN), Lucide Icons
- **Backend / Realtime Sync:** Firebase Realtime Database (`store.js`)
- **Hosting:** Static deployment (Vercel / Netlify)

---

## Running Locally

Because the app uses ES modules (`store.js`), open it via a local server rather than double-clicking the HTML file:

1. Clone the repository:
   ```bash
   git clone [https://github.com/adityavishnoi29october-star/QueueFlow.git](https://github.com/adityavishnoi29october-star/QueueFlow.git)
   cd QueueFlow
