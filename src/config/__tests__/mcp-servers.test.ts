/**
 * Chained CMS server credentials (umbraco/Umbraco-Forms-MCP-Dev#166).
 *
 * The chained server's env must come from the credentials the entry point resolved after
 * loadServerConfig(), not from process.env when this module is imported: at that point an
 * --env file has not been loaded yet, and the stale values would override the real ones.
 */

import { describe, it, expect, afterAll } from "@jest/globals";

const UMBRACO_VARS = ["UMBRACO_BASE_URL", "UMBRACO_CLIENT_ID", "UMBRACO_CLIENT_SECRET"] as const;
const saved = Object.fromEntries(UMBRACO_VARS.map((name) => [name, process.env[name]]));
const savedMockChain = process.env.USE_MOCK_MCP_CHAIN;

// Values in the environment when the module is imported, which must not reach the chained server.
for (const name of UMBRACO_VARS) process.env[name] = `stale-${name}`;
delete process.env.USE_MOCK_MCP_CHAIN;

const { mcpServers, configureChainedServerAuth } = await import("../mcp-servers.js");

afterAll(() => {
  for (const name of UMBRACO_VARS) {
    if (saved[name] === undefined) delete process.env[name];
    else process.env[name] = saved[name];
  }
  if (savedMockChain === undefined) delete process.env.USE_MOCK_MCP_CHAIN;
  else process.env.USE_MOCK_MCP_CHAIN = savedMockChain;
});

const cmsServer = () => {
  const server = mcpServers.find((s) => s.name === "cms");
  if (!server || !("command" in server)) throw new Error("no stdio cms server configured");
  return server;
};

describe("chained CMS server credentials", () => {
  it("does not take credentials from process.env at import time", () => {
    expect(cmsServer().env).toBeUndefined();
  });

  it("passes the resolved credentials to the chained server", () => {
    configureChainedServerAuth({
      baseUrl: "https://umbraco.example.test",
      clientId: "client-from-env-file",
      clientSecret: "secret-from-env-file",
    });

    expect(cmsServer().env).toEqual({
      UMBRACO_BASE_URL: "https://umbraco.example.test",
      UMBRACO_CLIENT_ID: "client-from-env-file",
      UMBRACO_CLIENT_SECRET: "secret-from-env-file",
    });
  });
});
