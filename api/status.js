const path = require("path");
const fs = require("fs-extra");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const num = (req.query.number || "").replace(/\D/g, "");
  const statusFile = path.join("/tmp", `status_${num}.json`);
  try {
    if (await fs.pathExists(statusFile)) {
      const data = await fs.readJson(statusFile);
      return res.status(200).json(data);
    }
  } catch (_) {}
  return res.status(200).json({ connected: false });
};