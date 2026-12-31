# Warehouse 013

The website from the Home-V0.3 design: an Express server, an SQLite database and a plain HTML/CSS/JS frontend.

## Run it

1. Install Node.js 22.13 or newer from https://nodejs.org (the LTS version is fine).
2. Open a terminal in this folder and run:

       npm install
       npm start

3. Open http://localhost:3000

The first start prints the admin password in the terminal and saves it in `data/admin-password.txt`.
To set your own, copy `.env.example` to `.env` and fill in `ADMIN_PASSWORD`.
Node may print a warning that SQLite is experimental. It is harmless.

## Pages

| Address | What it is |
| --- | --- |
| `/` | The home page from the design |
| `/work`, `/work/<slug>` | All projects, one project |
| `/services`, `/services/<slug>` | All services, one service |
| `/booking` | Book a service, free consultation, or send an idea |
| `/admin` | Read bookings; edit projects, services, testimonials, social links and the coupon code |

The home page shows the first 5 projects and the first 6 services. The "+4" is the number of remaining services.

## Deploying on Vercel

The Vercel deployment uses Neon Postgres for site content and bookings, and Vercel Blob for uploaded images. Connect both stores to the `warehouse013` Vercel project and set `ADMIN_PASSWORD` in the Vercel environment variables before deploying. The database creates its tables and starter content on first use.

Local development continues to use `data/warehouse.db`. Local database contents and uploaded images are not automatically copied to the hosted stores.

## Where things are

- `server.js` starts the local site, `index.js` exposes the Vercel handler, `src/site-app.js` has the routes, `src/api.js` the API, `src/db.js` the database and starting content.
- `src/views/` has the HTML, `public/css/style.css` the look, `public/js/` the browser code.
- `public/assets/` has the artwork taken from the design PDF.
- `data/` (database) and `public/uploads/` (images) are created on your machine. Back these up.

`npm test` runs the tests. `npm run dev` restarts the server when you change a file.

## Putting it online

Use a host that runs a Node server and keeps files on disk, because the database and images are files.
Set `ADMIN_PASSWORD`, and `BEHIND_PROXY=1` when the host provides HTTPS.
