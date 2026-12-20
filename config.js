const settings = require("./settings");

// Global branding variables (Knightbot plugins compatibility ke liye)
global.owner = [settings.ownerNumber || "923443400194"];
global.premium = [settings.ownerNumber || "923443400194"];
global.botname = "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃";
global.packname = "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃";
global.author = "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃";
global.wm = "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃";
global.footer = "© 2026 𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃 • 𝐕𝐈𝐏 𝐄𝐝𝐢𝐭𝐢𝐨𝐧";
global.channelLink = "https://whatsapp.com/channel/0029VbDDJ76CnA82kpk2d40X";

module.exports = {
  botName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃",
  ownerName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃",
  ownerNumber: ["923443400194"],
  prefix: ".",
  customPairingCode: "FAHADXMD",
  footer: "© 2026 𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃 • 𝐕𝐈𝐏 𝐄𝐝𝐢𝐭𝐢𝐨𝐧",

  // Official WhatsApp Channel
  channelLink: "https://whatsapp.com/channel/0029VbDDJ76CnA82kpk2d40X",
  channelInviteCode: "0029VbDDJ76CnA82kpk2d40X",
  channelName: "𝐅𝐀𝐇𝐀𝐃 𝐗 𝐌𝐃 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥",

  // Default Bot Settings
  WARN_COUNT: 3,
  botLogo: "./assets/bot_image.jpg",
  antidelete: true,
  antilink: false,
  welcome: true
};