import { createServer } from "../src/server.js";

const port = Number(process.env.PORT ?? 3000);
createServer().listen(port, () => {
  console.log(`todo API listening on http://localhost:${port}`);
});
