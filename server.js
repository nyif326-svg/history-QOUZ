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

app.use(express.json({ limit: "10kb" }));

// قراءة عنوان IP من اتصال اللاعب عبر Render
app.set("trust proxy", true);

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

    // عنوان IP الخاص باللاعب
    const playerIP = req.ip || "غير متوفر";

    const apiKey = process.env.RESEND_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;
    const fromEmail = process.env.FROM_EMAIL;

    if (!apiKey || !ownerEmail || !fromEmail) {
      console.error("Missing Resend environment variables.");
      return res.status(503).json({ error: "Email service not configured" });
    }

    const mapsLink =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    const emailResponse = await fetch("https://api.resend.com/emails", {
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
          <p><strong>IP Address:</strong> ${playerIP}</p>
          <p><strong>Latitude:</strong> ${latitude}</p>
          <p><strong>Longitude:</strong> ${longitude}</p>
          <p><strong>Accuracy:</strong> ${
            Number.isFinite(accuracy) ? accuracy : "غير متوفر"
          } متر</p>
          <p><a href="${mapsLink}">عرض الموقع على Google Maps</a></p>
        `
      })
    });

    const result = await emailResponse.json();

    if (!emailResponse.ok) {
      console.error("Resend error:", result);
      return res.status(502).json({ error: "Email delivery failed" });
    }

    console.log("Location email accepted by Resend.");
    return res.json({ success: true });

  } catch (error) {
    console.error("Location endpoint error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.use(express.static(root));

app.get("/", (req, res) => {
  res.sendFile(path.join(root, "index.html"));
});

app.listen(PORT, () => {
  console.log(`History Challenge running on port ${PORT}`);
});
