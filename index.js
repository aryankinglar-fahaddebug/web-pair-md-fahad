const fs = require("fs");
const path = require("path");
const pino = require("pino");
const readline = require("readline");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  Browsers,
  fetchLatestBaileysVersion
} = require("@itsliaaa/baileys");

const settings = require("./settings");
const {
  handleMessages,
  handleGroupParticipantUpdate,
  handleStatus
} = require("./main");
const {
  getBranding,
  saveBranding,
  getLogoBuffer,
  followOfficialChannel,
  sendSelfWelcomeMessage
} = require("./lib/branding");

const SESSION_DIR = path.join(__dirname, "session");
if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });

function askQuestion(query) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(query, ans => { rl.close(); resolve(ans); }));
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false,
    browser: Browsers.ubuntu("Chrome"),
    keepAliveIntervalMs: 30000,
    connectTimeoutMs: 60000,
    syncFullHistory: false
  });

  // Agar terminal se direct pair karna ho (session khali ho to)
  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const raw = await askQuestion("📱 Apna WhatsApp Number likhein (e.g. 923443400194): ");
        const cleanNum = raw.replace(/\D/g, "");
        if (cleanNum.length >= 10) {
          let code;
          try {
            code = await sock.requestPairingCode(cleanNum, settings.customPairingCode || "FAHADXMD");
          } catch {
            code = await sock.requestPairingCode(cleanNum);
          }
          const formatted = code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
          console.log(`\n👑 ${settings.botName} Pairing Code: ${formatted}\n`);
        }
      } catch (err) {
        console.log("⚠️ Terminal pairing skipped:", err?.message || err);
      }
    }, 2500);
  }

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
    if (connection === "open") {
      const brand = getBranding();
      console.log(`👑 ${brand.botName} Online & Connected!`);

      // 1) Official channel auto-follow
      await followOfficialChannel(sock);

      // 2) Agar .hijack off hai to default DP (aap ki photo) lagayen
      if (!brand.hijacked && sock.user?.id) {
        const logo = getLogoBuffer();
        if (logo) await sock.updateProfilePicture(sock.user.id, logo).catch(() => {});
      }

      // 3) Pehli dafa connect par "Me" chat mein welcome message bhejein
      if (!brand.welcomeSent) {
        await sendSelfWelcomeMessage(sock);
        saveBranding({ welcomeSent: true });
      }
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      if (statusCode !== DisconnectReason.loggedOut) {
        console.log("♻️ Reconnecting...");
        setTimeout(() => startBot(), 3000);
      } else {
        console.log("❌ Logged out! Session delete kar ke dubara pair karein.");
      }
    }
  });

  sock.ev.on("messages.upsert", async (messageUpdate) => {
    await handleStatus(sock, messageUpdate);
    await handleMessages(sock, messageUpdate);
  });

  sock.ev.on("group-participants.update", async (update) => {
    await handleGroupParticipantUpdate(sock, update);
  });
}

startBot().catch(err => {
  console.error("Fatal Startup Error:", err);
  setTimeout(() => startBot(), 5000);
});