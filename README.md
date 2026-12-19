# Lissage by A&R

A premium, mobile-first hair treatment website with a real appointment request backend.

## Requirements
- Node.js 20+
- npm

## Run locally
1. Extract the project.
2. In the project folder, run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `ADMIN_TOKEN` to a long, private random secret.
5. Run `npm start`.
6. Open `http://localhost:3000`.

The SQLite database (`bookings.sqlite`) is created automatically in the project folder when the server starts.

## Owner dashboard
Open `http://localhost:3000/admin`, enter the `ADMIN_TOKEN` value from your `.env`, and view incoming booking requests. The dashboard supports CSV export and deletion.

## Before publishing
- Replace the placeholder business phone number and Instagram URL in `.env`.
- Set a strong `ADMIN_TOKEN` (at least 24 random characters).
- Deploy to a Node.js host that supports persistent disk storage. SQLite requires a persistent volume; do not deploy on an ephemeral filesystem.
- Use HTTPS and restrict access to the admin dashboard at the hosting layer if possible.
- Replace the sample Unsplash photos with licensed photos of your own work.
- Add a real WhatsApp number and contact channel after confirming the business details.

## Booking behavior
- All 58 Algerian wilayas are listed.
- Only Algerian mobile numbers (05/06/07) are accepted.
- Name, phone, wilaya and contact consent are required.
- Preferred date is optional and cannot be in the past.
- Valid requests are stored in SQLite and receive a confirmation message.
- The confirmation means the request was received, not that the appointment time is confirmed. The business must contact the customer to confirm availability.

## Security notes
The app uses Helmet security headers, JSON body limits, rate limiting on booking submissions, server-side validation, parameterized SQLite queries, and a token-protected owner API. For a public production deployment, use HTTPS, keep secrets out of source control, back up the SQLite database, and consider a managed database plus stronger owner authentication if multiple staff need access.
