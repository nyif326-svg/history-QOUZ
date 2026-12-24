import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = process.env.PORT || 3000;

const dir = path.dirname(fileURLToPath(import.meta.url));

const root = fs.existsSync(path.join(dir, "public", "index.html"))
  ? path.join(dir, "public")
  : dir;

const visitorsFile = path.join(dir, "visitors.jsonl");

app.use(express.json({ limit: "10kb" }));

// Render reverse proxy
app.set("trust proxy", 1);

// تسجيل الزيارة وتخمين موقع IP
async function recordVisitor(req) {
  try {
    const ip = (req.ip || "").replace(/^::ffff:/, "");

    if (
      !ip ||
      ip === "::1" ||
      ip === "127.0.0.1" ||
      ip.startsWith("10.") ||
      ip.startsWith("192.168.") ||
      ip.startsWith("fc") ||
      ip.startsWith("fe80:")
    ) {
      console.log("Public IP unavailable.");
      return;
    }

    const response = await fetch(
      `https://ipwho.is/${encodeURIComponent(ip)}`
    );

    if (!response.ok) throw new Error("IP lookup failed");

    const geo = await response.json();

    const visitor = {
      ip,
      country: geo.country || "Unknown",
      region: geo.region || "Unknown",
      city: geo.city || "Unknown",
      latitude: geo.latitude ?? null,
      longitude: geo.longitude ?? null,
      isp: geo.connection?.isp || "Unknown",
      time: new Date().toISOString()
    };

    if (geo.success !== true) {
      visitor.locationStatus = "Unavailable";
    } else {
      visitor.locationStatus = "Approximate";
    }

    await fs.promises.appendFile(
      visitorsFile,
      JSON.stringify(visitor) + "\n",
      "utf8"
    );

    console.log("Visitor recorded:", visitor.city);
  } catch (error) {
    console.error("Visitor tracking error:", error.message);
  }
}

// تسجيل زيارة الصفحة الرئيسية تلقائياً
app.use((req, res, next) => {
  if (req.method === "GET" && req.path === "/") {
    void recordVisitor(req);
  }
  next();
});

// لوحة عرض الزيارات محمية بكلمة مرور
app.get("/admin/visitors", async (req, res) => {
  const password = process.env.DASHBOARD_PASSWORD;

  if (!password) {
    return res.status(503).send("Dashboard password not configured");
  }

  const auth = req.headers.authorization || "";
  let supplied = "";

  try {
    if (auth.startsWith("Basic ")) {
      const decoded = Buffer.from(auth.slice(6), "base64").toString();
      supplied = decoded.split(":").slice(1).join(":");
    }
  } catch {}

  const a = Buffer.from(supplied);
  const b = Buffer.from(password);

  const valid =
    a.length === b.length &&
    a.length > 0 &&
    (await import("node:crypto")).timingSafeEqual(a, b);

  if (!valid) {
    res.set("WWW-Authenticate", 'Basic realm="Visitor Dashboard"');
    return res.status(401).send("Authentication required");
  }

  try {
    const content = await fs.promises.readFile(
      visitorsFile,
      "utf8"
    ).catch(() => "");

    const visitors = content
      .split("\n")
      .filter(Boolean)
      .map(line => JSON.parse(line))
      .reverse();

    res.json({
      total: visitors.length,
      visitors
    });
  } catch {
    res.status(500).json({ error: "Cannot read visitors" });
  }
});

// نظام مشاركة الموقع الحالي - محفوظ كما هو
app.post("/api/location-consent", async (req, res) => {
  try {
    const { consent, latitude, longitude, accuracy } = req.body || {};

    if (consent !== true) {
      return res.status(403).json({ error: "Consent required" });
    }

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({ error: "Invalid coordinates" });
    }

    const playerIP = req.ip || "غير متوفر";

    const apiKey = process.env.RESEND_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;
    const fromEmail = process.env.FROM_EMAIL;

    if (!apiKey || !ownerEmail || !fromEmail) {
      return res.status(503).json({
        error: "Email service not configured"
      });
    }

    const mapsLink =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    const emailResponse = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [ownerEmail],
          subject: "موقع لاعب وافق على المشاركة",
          html: `
            <h2>تمت مشاركة الموقع بموافقة اللاعب</h2>
            <p>IP: ${playerIP}</p>
            <p>Latitude: ${latitude}</p>
            <p>Longitude: ${longitude}</p>
            <p>Accuracy: ${accuracy} متر</p>
            <a href="${mapsLink}">Google Maps</a>
          `
        })
      }
    );

    const result = await emailResponse.json();

    if (!emailResponse.ok) {
      console.error("Resend error:", result);
      return res.status(502).json({
        error: "Email delivery failed"
      });
    }

    return res.json({ success: true });

  } catch (error) {
    console.error("Location endpoint error:", error);
    return res.status(500).json({
      error: "Internal server error"
    });
  }
});

app.use(express.static(root));

app.get("/", (req, res) => {
  res.sendFile(path.join(root, "index.html"));
});

app.listen(PORT, () => {
  console.log(`History Challenge running on port ${PORT}`);
});
