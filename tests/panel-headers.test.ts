import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

afterEach(() => vi.unstubAllEnvs());

async function panelPolicy() {
  const routes = await nextConfig.headers?.();
  return routes?.find((route) => route.source === "/panel/:path*")?.headers
    .find((header) => header.key === "Content-Security-Policy")?.value;
}

describe("panel response policy", () => {
  it("allows Next.js development bundles to evaluate their source maps", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(await panelPolicy()).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
  });

  it("keeps eval disabled in production panels", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const policy = await panelPolicy();
    expect(policy).toContain("script-src 'self' 'unsafe-inline';");
    expect(policy).not.toContain("'unsafe-eval'");
  });
});
