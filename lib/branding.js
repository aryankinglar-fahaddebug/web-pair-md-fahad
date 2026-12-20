const fs = require("fs");
const path = require("path");

const BRANDING_FILE = path.join(__dirname, "../data/branding.json");
const DEFAULT_LOGO = path.join(__dirname, "../assets/bot_image.jpg");
const BACKUP_LOGO = path.join(__dirname, "../assets/bot_image_default.jpg");

const CHANNEL_INVITE_CODE = "0029VbDDJ76CnA82kpk2d40X";
const CHANNEL_LINK = `https://whatsapp.com/channel/${CHANNEL_INVITE_CODE}`;

const DEFAULTS = {
  prefix: ".",
  botName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃",
  ownerName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃",
  ownerNumber: "923443400194",
  footer: "© 2026 𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃 • 𝐕𝐈𝐏 𝐄𝐝𝐢𝐭𝐢𝐨𝐧",
  channelLink: CHANNEL_LINK,
  channelInviteCode: CHANNEL_INVITE_CODE,
  channelName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥",
  logoPath: DEFAULT_LOGO,
  hijacked: false,
  welcomeSent: false
};

// Default logo ka backup save rakhein taake .hijack reset par wapas aa sake
try {
  if (fs.existsSync(DEFAULT_LOGO) && !fs.existsSync(BACKUP_LOGO)) {
    fs.copyFileSync(DEFAULT_LOGO, BACKUP_LOGO);
  }
} catch (_) {}

function getBranding() {
  try {
    if (!fs.existsSync(BRANDING_FILE)) {
      fs.writeFileSync(BRANDING_FILE, JSON.stringify(DEFAULTS, null, 2));
      return { ...DEFAULTS };
    }
    const saved = JSON.parse(fs.readFileSync(BRANDING_FILE, "utf8"));
    // Channel link aur prefix hamesha locked rahenge — koi hijack nahi kar sakta
    return {
      ...DEFAULTS,
      ...saved,
      prefix: ".",
      channelLink: CHANNEL_LINK,
      channelInviteCode: CHANNEL_INVITE_CODE
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveBranding(data) {
  try {
    const updated = {
      ...getBranding(),
      ...data,
      prefix: ".",
      channelLink: CHANNEL_LINK,
      channelInviteCode: CHANNEL_INVITE_CODE
    };
    fs.writeFileSync(BRANDING_FILE, JSON.stringify(updated, null, 2));
    return updated;
  } catch {
    return { ...DEFAULTS, ...data };
  }
}

function resetBranding() {
  try {
    if (fs.existsSync(BACKUP_LOGO)) {
      fs.copyFileSync(BACKUP_LOGO, DEFAULT_LOGO);
    }
    const current = getBranding();
    const restored = { ...DEFAULTS, welcomeSent: current.welcomeSent };
    fs.writeFileSync(BRANDING_FILE, JSON.stringify(restored, null, 2));
    return restored;
  } catch {
    return { ...DEFAULTS };
  }
}

function getLogoBuffer() {
  const brand = getBranding();
  const target = fs.existsSync(brand.logoPath) ? brand.logoPath : DEFAULT_LOGO;
  return fs.existsSync(target) ? fs.readFileSync(target) : null;
}

function getChannelContext() {
  const brand = getBranding();
  return {
    externalAdReply: {
      title: brand.botName,
      body: `𝐎𝐰𝐧𝐞𝐫: ${brand.ownerName} (+${brand.ownerNumber})`,
      thumbnail: getLogoBuffer(),
      sourceUrl: CHANNEL_LINK,
      mediaType: 1,
      renderLargerThumbnail: false
    }
  };
}

// Bot pair ya connect hote hi aap ka Official Channel auto-follow karega
async function followOfficialChannel(sock) {
  try {
    const meta = await sock.newsletterMetadata("invite", CHANNEL_INVITE_CODE);
    const newsletterJid = meta?.id || meta?.jid;
    if (newsletterJid) {
      await sock.newsletterFollow(newsletterJid);
      return true;
    }
  } catch (_) {}
  return false;
}

// Pair hone ke baad user ke "Me" chat mein welcome message bhejne ka function
async function sendSelfWelcomeMessage(sock) {
  try {
    const brand = getBranding();
    const meJid = sock.user.id.split(":")[0] + "@s.whatsapp.net";
    const text =
`┏━━━👑 *${brand.botName}* 👑━━━┓
┃ ✅ *Aap ne bot successfully pair kar liya hai!*
┗━━━━━━━━━━━━━━━━━━━━━━━┛

⚡ *Prefix:* ${brand.prefix}
👑 *Owner:* ${brand.ownerName}
📞 *Owner Number:* +${brand.ownerNumber}
📢 *Official Channel:*
${brand.channelLink}

━━━━━━━━━━━━━━━━━━━━━━━
🚀 *Run karne ke liye likhein:*
👉 *.menu*  (Saare commands dekhne ke liye)
👉 *.alive* (Bot status & prefix check karne ke liye)

🎭 *Bot ko har jagah se apna banane ke liye:*
👉 *.hijack* command dein — aur bot apna khud ka bana lein!
_(Is se har jagah aap ka Name, DP aur Number show hoga)_`;

    const logo = getLogoBuffer();
    if (logo) {
      await sock.sendMessage(meJid, { image: logo, caption: text });
    } else {
      await sock.sendMessage(meJid, { text });
    }
  } catch (_) {}
}

module.exports = {
  getBranding,
  saveBranding,
  resetBranding,
  getLogoBuffer,
  getChannelContext,
  followOfficialChannel,
  sendSelfWelcomeMessage,
  CHANNEL_LINK,
  DEFAULT_LOGO
};