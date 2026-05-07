const express = require("express");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");
const multer = require("multer");
const nodemailer = require("nodemailer");
const mjml2html = require("mjml");
const { buildNewsletterMjml } = require("./src/mjml-template");

const app = express();
const PORT = process.env.PORT || 3000;
const DRAFTS_DIR = path.join(__dirname, "data", "drafts");
const UPLOADS_DIR = path.join(__dirname, "data", "uploads");
const SMTP_CONFIG_PATH = path.join(__dirname, "data", "smtp-config.json");

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(UPLOADS_DIR));

function sanitizeDraftName(input = "") {
  return String(input)
    .trim()
    .replace(/[^a-zA-Z0-9-_]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 80);
}

async function ensureDraftsDir() {
  await fs.mkdir(DRAFTS_DIR, { recursive: true });
}

async function ensureUploadsDir() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function loadSmtpConfig() {
  try {
    const raw = await fs.readFile(SMTP_CONFIG_PATH, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        user: "",
        pass: "",
        from: "",
        to: "",
        subject: "Prueba boletín MJML"
      };
    }
    throw error;
  }
}

async function saveSmtpConfig(config) {
  await fs.mkdir(path.dirname(SMTP_CONFIG_PATH), { recursive: true });
  await fs.writeFile(SMTP_CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
}

async function inlineLocalUploads(html) {
  const srcRegex = /src=(["'])([^"']+)\1/gi;
  const matches = [...html.matchAll(srcRegex)];
  const uniqueSources = [...new Set(matches.map((m) => m[2]))];
  const attachments = [];
  let resultHtml = html;
  let counter = 0;

  for (const src of uniqueSources) {
    if (!src.startsWith("/uploads/") && !src.startsWith("uploads/")) {
      continue;
    }

    const relative = src.replace(/^\/?uploads\//, "");
    const safe = path.normalize(relative);
    if (!safe || safe.startsWith("..") || path.isAbsolute(safe)) {
      continue;
    }

    const fullPath = path.join(UPLOADS_DIR, safe);
    try {
      await fs.access(fullPath);
    } catch {
      continue;
    }

    counter += 1;
    const cid = `img${counter}@boletin-local`;
    attachments.push({
      filename: path.basename(fullPath),
      path: fullPath,
      cid
    });

    resultHtml = resultHtml.split(`src="${src}"`).join(`src="cid:${cid}"`);
    resultHtml = resultHtml.split(`src='${src}'`).join(`src='cid:${cid}'`);
  }

  return { html: resultHtml, attachments };
}

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      fsSync.mkdirSync(UPLOADS_DIR, { recursive: true });
      cb(null, UPLOADS_DIR);
    } catch (error) {
      cb(error);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".png";
    const safeBase = path
      .basename(file.originalname || "imagen", ext)
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .slice(0, 50);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  }
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
      return;
    }
    cb(new Error("Solo se permiten archivos de imagen."));
  }
});

app.post("/api/preview", (req, res) => {
  try {
    const mjml = buildNewsletterMjml(req.body || {});
    const { html, errors } = mjml2html(mjml, { validationLevel: "soft" });
    res.json({ html, errors: errors || [] });
  } catch (error) {
    res.status(400).json({ error: error.message || "No se pudo generar la vista previa." });
  }
});

app.post("/api/export", (req, res) => {
  try {
    const mjml = buildNewsletterMjml(req.body || {});
    const { html } = mjml2html(mjml, { validationLevel: "soft" });
    const fileName = `boletin-${Date.now()}.html`;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(html);
  } catch (error) {
    res.status(400).json({ error: error.message || "No se pudo exportar el HTML." });
  }
});

app.post("/api/upload-image", upload.single("image"), async (req, res) => {
  try {
    await ensureUploadsDir();
    if (!req.file) {
      return res.status(400).json({ error: "No se ha recibido ninguna imagen." });
    }

    const publicUrl = `/uploads/${req.file.filename}`;
    res.json({ ok: true, url: publicUrl, name: req.file.originalname });
  } catch (error) {
    res.status(400).json({ error: error.message || "No se pudo subir la imagen." });
  }
});

app.get("/api/smtp-config", async (_req, res) => {
  try {
    const config = await loadSmtpConfig();
    res.json({ config });
  } catch {
    res.status(500).json({ error: "No se pudo leer la configuración SMTP." });
  }
});

app.post("/api/smtp-config", async (req, res) => {
  try {
    const current = await loadSmtpConfig();
    const body = req.body || {};
    const config = {
      ...current,
      host: String(body.host || current.host || "").trim(),
      port: Number(body.port || current.port || 587),
      secure: Boolean(body.secure),
      user: String(body.user || "").trim(),
      pass: String(body.pass || ""),
      from: String(body.from || "").trim(),
      to: String(body.to || "").trim(),
      subject: String(body.subject || current.subject || "").trim()
    };
    await saveSmtpConfig(config);
    res.json({ ok: true, config });
  } catch {
    res.status(500).json({ error: "No se pudo guardar la configuración SMTP." });
  }
});

app.post("/api/send-email", async (req, res) => {
  try {
    const { newsletterData, smtpConfig: incomingConfig, subject } = req.body || {};
    const stored = await loadSmtpConfig();
    const config = {
      ...stored,
      ...(incomingConfig || {})
    };

    if (!config.host || !config.port || !config.from || !config.to) {
      return res.status(400).json({ error: "Faltan campos SMTP obligatorios (host, port, from, to)." });
    }

    const mjml = buildNewsletterMjml(newsletterData || {});
    const { html } = mjml2html(mjml, { validationLevel: "soft" });
    const inlined = await inlineLocalUploads(html);

    const transportOptions = {
      host: config.host,
      port: Number(config.port),
      secure: Boolean(config.secure)
    };
    if (config.user) {
      transportOptions.auth = { user: config.user, pass: config.pass || "" };
    }

    const transporter = nodemailer.createTransport(transportOptions);
    const info = await transporter.sendMail({
      from: config.from,
      to: config.to,
      subject: String(subject || config.subject || "Boletín MJML"),
      html: inlined.html,
      attachments: inlined.attachments
    });

    await saveSmtpConfig(config);
    res.json({ ok: true, messageId: info.messageId });
  } catch (error) {
    res.status(400).json({ error: error.message || "No se pudo enviar el correo." });
  }
});

app.get("/api/drafts", async (_req, res) => {
  try {
    await ensureDraftsDir();
    const entries = await fs.readdir(DRAFTS_DIR, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && e.name.endsWith(".json"))
      .map((e) => e.name);

    const drafts = await Promise.all(
      files.map(async (file) => {
        const fullPath = path.join(DRAFTS_DIR, file);
        const stat = await fs.stat(fullPath);
        return {
          name: file.replace(/\.json$/, ""),
          updatedAt: stat.mtime.toISOString()
        };
      })
    );

    drafts.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    res.json({ drafts });
  } catch (error) {
    res.status(500).json({ error: "No se pudo listar borradores." });
  }
});

app.get("/api/drafts/:name", async (req, res) => {
  try {
    await ensureDraftsDir();
    const name = sanitizeDraftName(req.params.name);
    if (!name) {
      return res.status(400).json({ error: "Nombre de borrador no válido." });
    }
    const fullPath = path.join(DRAFTS_DIR, `${name}.json`);
    const raw = await fs.readFile(fullPath, "utf8");
    const data = JSON.parse(raw);
    res.json({ name, data });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({ error: "Borrador no encontrado." });
    }
    res.status(500).json({ error: "No se pudo cargar el borrador." });
  }
});

app.post("/api/drafts/:name", async (req, res) => {
  try {
    await ensureDraftsDir();
    const name = sanitizeDraftName(req.params.name);
    if (!name) {
      return res.status(400).json({ error: "Nombre de borrador no válido." });
    }
    const fullPath = path.join(DRAFTS_DIR, `${name}.json`);
    await fs.writeFile(fullPath, JSON.stringify(req.body || {}, null, 2), "utf8");
    res.json({ ok: true, name });
  } catch (error) {
    res.status(500).json({ error: "No se pudo guardar el borrador." });
  }
});

app.delete("/api/drafts/:name", async (req, res) => {
  try {
    await ensureDraftsDir();
    const name = sanitizeDraftName(req.params.name);
    if (!name) {
      return res.status(400).json({ error: "Nombre de borrador no válido." });
    }
    const fullPath = path.join(DRAFTS_DIR, `${name}.json`);
    await fs.unlink(fullPath);
    res.json({ ok: true, name });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({ error: "Borrador no encontrado." });
    }
    res.status(500).json({ error: "No se pudo eliminar el borrador." });
  }
});

app.use((error, _req, res, _next) => {
  if (error && (error.name === "MulterError" || /imagen/i.test(error.message || ""))) {
    res.status(400).json({ error: error.message || "Error subiendo imagen." });
    return;
  }
  res.status(500).json({ error: "Error interno del servidor." });
});

const server = app.listen(PORT, () => {
  console.log(`Plantillas MJML disponible en http://localhost:${PORT}`);
});

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    console.log(`El puerto ${PORT} ya esta en uso. Usa la instancia ya abierta en http://localhost:${PORT}`);
    process.exit(0);
    return;
  }
  throw error;
});
