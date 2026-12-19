const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const Database = require("better-sqlite3");
const path = require("path");
require("dotenv").config?.();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const db = new Database(path.join(__dirname, "bookings.sqlite"));

db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    wilaya TEXT NOT NULL,
    preferred_date TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

const WILAYAS = [
  "Adrar","Chlef","Laghouat","Oum El Bouaghi","Batna","Béjaïa","Biskra","Béchar",
  "Blida","Bouira","Tamanrasset","Tébessa","Tlemcen","Tiaret","Tizi Ouzou","Alger",
  "Djelfa","Jijel","Sétif","Saïda","Skikda","Sidi Bel Abbès","Annaba","Guelma",
  "Constantine","Médéa","Mostaganem","M'Sila","Mascara","Ouargla","Oran","El Bayadh",
  "Illizi","Bordj Bou Arréridj","Boumerdès","El Tarf","Tindouf","Tissemsilt","El Oued",
  "Khenchela","Souk Ahras","Tipaza","Mila","Aïn Defla","Naâma","Aïn Témouchent",
  "Ghardaïa","Relizane","Timimoun","Bordj Badji Mokhtar","Ouled Djellal","Béni Abbès",
  "In Salah","In Guezzam","Touggourt","Djanet","El M'Ghair","El Meniaa"
];

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "12kb" }));
app.use(express.static(path.join(__dirname, "public")));

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Trop de demandes. Réessayez dans quelques minutes." }
});

const insertBooking = db.prepare(`
  INSERT INTO bookings (full_name, phone, wilaya, preferred_date)
  VALUES (@full_name, @phone, @wilaya, @preferred_date)
`);

app.get("/api/config", (_req, res) => {
  res.json({
    phone: process.env.BUSINESS_PHONE || "",
    instagram: process.env.INSTAGRAM_URL || "",
    whatsapp: process.env.WHATSAPP_NUMBER || ""
  });
});

app.post("/api/bookings", bookingLimiter, (req, res) => {
  const { fullName, phone, wilaya, preferredDate } = req.body || {};
  const cleanName = typeof fullName === "string" ? fullName.trim().replace(/\s+/g, " ") : "";
  const cleanPhone = typeof phone === "string" ? phone.replace(/[\s().-]/g, "") : "";
  const cleanWilaya = typeof wilaya === "string" ? wilaya.trim() : "";
  const cleanDate = typeof preferredDate === "string" && preferredDate ? preferredDate : null;

  if (cleanName.length < 2 || cleanName.length > 80) {
    return res.status(400).json({ error: "Veuillez saisir un nom valide." });
  }
  // Accept common Algerian formats: 0XXXXXXXXX, 05/06/07..., or +213 / 00213.
  if (!/^(?:(?:\+213|00213)0?|0)([5-7]\d{8})$/.test(cleanPhone)) {
    return res.status(400).json({ error: "Veuillez saisir un numéro mobile algérien valide." });
  }
  if (!WILAYAS.includes(cleanWilaya)) {
    return res.status(400).json({ error: "Veuillez choisir une wilaya valide." });
  }
  if (cleanDate) {
    const parsed = new Date(`${cleanDate}T00:00:00`);
    const today = new Date(); today.setHours(0,0,0,0);
    if (Number.isNaN(parsed.getTime()) || parsed < today || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return res.status(400).json({ error: "Veuillez choisir une date valide à partir d'aujourd'hui." });
    }
  }

  const result = insertBooking.run({
    full_name: cleanName,
    phone: cleanPhone,
    wilaya: cleanWilaya,
    preferred_date: cleanDate
  });
  res.status(201).json({
    success: true,
    bookingId: result.lastInsertRowid,
    message: "Votre demande a bien été enregistrée. Nous vous contacterons pour confirmer le rendez-vous."
  });
});

function requireAdmin(req, res, next) {
  if (!ADMIN_TOKEN || req.get("x-admin-token") !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Accès non autorisé." });
  }
  next();
}

app.get("/api/admin/bookings", requireAdmin, (req, res) => {
  const rows = db.prepare(`
    SELECT id, full_name AS fullName, phone, wilaya, preferred_date AS preferredDate, created_at AS createdAt
    FROM bookings ORDER BY id DESC LIMIT 500
  `).all();
  res.json({ bookings: rows });
});

app.delete("/api/admin/bookings/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Identifiant invalide." });
  const result = db.prepare("DELETE FROM bookings WHERE id = ?").run(id);
  if (!result.changes) return res.status(404).json({ error: "Réservation introuvable." });
  res.json({ success: true });
});

app.get("/admin", (_req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.listen(PORT, () => {
  console.log(`Lissage by A&R is running at http://localhost:${PORT}`);
  if (!ADMIN_TOKEN) console.warn("Set ADMIN_TOKEN in your environment before exposing this site publicly.");
});
