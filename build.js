const fs = require("fs");
const path = require("path");

const outDir = path.join(__dirname, "public");
const files = ["index.html", "styles.css", "app.js"];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const file of files) {
  fs.copyFileSync(path.join(__dirname, file), path.join(outDir, file));
}
