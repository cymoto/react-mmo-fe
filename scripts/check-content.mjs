// Checks every content file (quest events and locations, quest kinds, unique heroes' quests and
// dialogue, the new game book) and prints every mistake, one line each, naming the file, the
// piece and the place in it. Run it with `npm run check-content`: it's much quicker than `npm test`.
//
// The checks are the game's own TypeScript (src/contentCheck/contentReport.ts). Vite can load
// TypeScript (and the JSON files and import.meta.glob lists it uses) straight into Node, so this
// starts a Vite dev server with no web page, loads that one file, prints its report and stops.
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
try {
  // ssrLoadModule loads a file the way the game would, with Vite's TypeScript and JSON support.
  const { contentReport, contentReportText } = await server.ssrLoadModule('/src/contentCheck/contentReport.ts')
  const areas = contentReport()
  console.log(contentReportText(areas))
  // A non-zero exit code tells a script or CI that something is wrong.
  if (areas.some((area) => area.problems.length > 0)) process.exitCode = 1
} finally {
  await server.close()
}
