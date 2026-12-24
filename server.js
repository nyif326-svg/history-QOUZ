import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const OWNER_EMAIL = process.env.OWNER_EMAIL || "nyif326@gmail.com";
const FROM_EMAIL = process.env.FROM_EMAIL;

app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

app.post("/api/location-consent", async (req, res) => {
  try {
    const { latitude, longitude, accuracy, consent } = req.body || {};
    if (consent !== true) return res.status(400).json({ error: "Consent is required." });
    if (![latitude, longitude].every(v => Number.isFinite(v))) {
      return res.status(400).json({ error: "Invalid coordinates." });
    }
    if (!RESEND_API_KEY || !FROM_EMAIL) {
      return res.status(503).json({ error: "Email delivery is not configured yet." });
    }

    const mapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(latitude)},${encodeURIComponent(longitude)}`;
    const email = {
      from: FROM_EMAIL,
      to: [OWNER_EMAIL],
      subject: "مشاركة موقع بموافقة لاعب - تحدي التاريخ",
      html: `
        <div dir="rtl" style="font-family:Arial,sans-serif">
          <h2>تمت مشاركة موقع لاعب بموافقته</h2>
          <p>وافق اللاعب صراحةً على مشاركة موقعه مع صاحب اللعبة.</p>
          <p><b>خط العرض:</b> ${latitude}</p>
          <p><b>خط الطول:</b> ${longitude}</p>
          <p><b>دقة الموقع التقريبية:</b> ${Math.round(accuracy || 0)} متر</p>
          <p><a href="${mapsUrl}">عرض الموقع على خرائط Google</a></p>
          <p style="color:#666">تم إرسال هذه الرسالة بعد موافقة اللاعب عبر المتصفح.</p>
        </div>`
    };

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(email)
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Email provider error:", detail);
      return res.status(502).json({ error: "Could not deliver the email." });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error." });
  }
});

app.listen(PORT, () => console.log(`History Challenge running on port ${PORT}`));