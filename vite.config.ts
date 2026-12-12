import netlify from "@netlify/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Hop-by-hop headers that must not be forwarded into a fetch Request. */
const SKIP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
]);

/**
 * Serves `netlify/functions/contact.ts` during `vite dev`.
 *
 * Netlify's own emulation bundles each function with zip-it-and-ship-it, which
 * creates symlinks under .netlify/functions-serve. On Windows that needs
 * Developer Mode or admin rights; without them it throws EPERM and takes the
 * entire dev server down with it. This runs the exact same handler module
 * through Vite's SSR loader instead - no bundling, no symlinks - so local dev
 * exercises the real code path. Production is untouched: Netlify builds and
 * deploys the function from netlify.toml.
 */
const devContactApi = (): Plugin => ({
  name: "dev-contact-api",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url ?? "";
      if (!url.startsWith("/api/contact")) return next();
      if (req.method !== "POST") return next();

      void (async () => {
        try {
          const mod = await server.ssrLoadModule("/netlify/functions/contact.ts");
          const handler = mod.default as (r: Request) => Promise<Response>;

          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (SKIP_HEADERS.has(key.toLowerCase()) || value === undefined) continue;
            headers.set(key, Array.isArray(value) ? value.join(", ") : value);
          }

          const response = await handler(
            new Request(`http://localhost${url}`, {
              method: "POST",
              headers,
              body: chunks.length ? Buffer.concat(chunks) : undefined,
            }),
          );

          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          console.error("[dev /api/contact] handler failed:", error);
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "Contact handler failed in dev." }));
        }
      })();
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [
      tailwindcss(),
      react(),
      // Must precede the Netlify plugin so it owns /api/contact in dev.
      devContactApi(),
      netlify({
        edgeFunctions: { enabled: false },
        // See devContactApi: local function bundling cannot create symlinks on
        // Windows and crashes the dev server. Deployment is unaffected.
        functions: { enabled: false },
      }),
    ],
  };
});
