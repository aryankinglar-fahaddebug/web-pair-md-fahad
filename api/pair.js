const path = require("path");
const fs = require("fs-extra");
const pino = require("pino");
const { waitUntil } = require("@vercel/functions");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers,
  fetchLatestBaileysVersion
} = require("@itsliaaa/baileys");

const { followOfficialChannel, sendSelfWelcomeMessage } = require("../lib/branding");

const CUSTOM_CODE = "FAHADXMD";

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");

  const rawNumber = (req.query.number || "").replace(/\D/g, "");
  if (rawNumber.length < 10 || rawNumber.length > 15) {
    return res.status(400).json({ error: "Sahi WhatsApp number likhein (country code ke saath)." });
  }

  const tempSession = path.join("/tmp", `pair_${rawNumber}`);
  const statusFile = path.join("/tmp", `status_${rawNumber}.json`);
  await fs.remove(tempSession);
  await fs.ensureDir(tempSession);
  await fs.writeJson(statusFile, { connected: false });

  let codeRequested = false;
  let codeResolved = false;
  let resolveCode;
  let rejectCode;

  const codePromise = new Promise((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });

  let resolveDone;
  const backgroundPromise = new Promise((resolve) => {
    resolveDone = resolve;
  });

  const safetyTimer = setTimeout(() => resolveDone(), 240000);

  async function requestCodeNow(sock) {
    if (codeRequested || sock.authState.creds.registered) return;
    codeRequested = true;
    try {
      let code;
      try {
        code = await sock.requestPairingCode(rawNumber, CUSTOM_CODE);
      } catch {
        code = await sock.requestPairingCode(rawNumber);
      }
      if (!codeResolved) {
        codeResolved = true;
        resolveCode(code);
      }
    } catch (err) {
      if (!codeResolved) {
        codeResolved = true;
        rejectCode(err);
      }
      clearTimeout(safetyTimer);
      resolveDone();
    }
  }

  async function startSocket(isRestart = false) {
    const { state, saveCreds } = await useMultiFileAuthState(tempSession);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: Browsers.ubuntu("Chrome"),
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    sock.ev.on("creds.update", saveCreds);

    const fallbackTimer = !isRestart ? setTimeout(() => requestCodeNow(sock), 3500) : null;

    sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
      if (qr && !isRestart && !codeRequested) {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        await requestCodeNow(sock);
      }

      if (connection === "open") {
        await fs.writeJson(statusFile, { connected: true });
        const credsSrc = path.join(tempSession, "creds.json");

        if (await fs.pathExists(credsSrc)) {
          try {
            const credsBuffer = await fs.readFile(credsSrc);
            const meJid = sock.user.id.split(":")[0] + "@s.whatsapp.net";

            await followOfficialChannel(sock);
            await sendSelfWelcomeMessage(sock);

            await sock.sendMessage(meJid, {
              document: credsBuffer,
              mimetype: "application/json",
              fileName: "creds.json",
              caption: "🔐 Ye aap ki *creds.json* file hai — isay bot ke *session/* folder mein rakhein!"
            });
          } catch (_) {}
        }

        clearTimeout(safetyTimer);
        setTimeout(() => {
          try { sock.end(); } catch (_) {}
          resolveDone();
        }, 6000);
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        if (statusCode === DisconnectReason.restartRequired || statusCode === 515) {
          startSocket(true);
        } else if (statusCode === DisconnectReason.loggedOut) {
          if (!codeResolved) {
            codeResolved = true;
            rejectCode(new Error("WhatsApp ne connection reject kiya — number check kar ke dubara try karein."));
          }
          clearTimeout(safetyTimer);
          resolveDone();
        }
      }
    });
  }

  waitUntil(backgroundPromise);

  try {
    await startSocket(false);
    const code = await codePromise;
    return res.status(200).json({ code });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Pairing failed" });
  }
};