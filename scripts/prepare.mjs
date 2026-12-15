// Intentionally lightweight: keeps `npm install` fast and side-effect free.
// Prisma-style postinstall generation is not required for this project.
const major = Number(process.versions.node.split(".")[0]);
if (Number.isNaN(major) || major < 20) {
  console.warn("[cs2-hub] Node.js 20.9+ is recommended.");
}
