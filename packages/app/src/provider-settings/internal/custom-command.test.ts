import { describe, expect, it } from "vitest";
import { getAcpProviderCatalog } from "@/hooks/use-acp-provider-catalog";
import { createCustomCommandId, newCustomCommandConfig, readCustomCommand } from "./custom-command";

const registryId = getAcpProviderCatalog()[0].id;
const none = new Set<string>();

describe("custom command providers", () => {
  it("takes its ID from the name", () => {
    expect(createCustomCommandId("My agent!", none)).toBe("my-agent");
    expect(createCustomCommandId("2nd Agent", none)).toBe("provider-2nd-agent");
    expect(createCustomCommandId("私のエージェント", none)).toBe("provider");
  });

  it("numbers an ID another provider holds", () => {
    expect(createCustomCommandId("Claude", new Set(["claude", "claude-2"]))).toBe("claude-3");
  });

  it("never takes a registry provider's ID", () => {
    expect(createCustomCommandId(registryId, none)).toBe(`${registryId}-2`);
  });

  it("saves the name and command as an ACP provider", () => {
    expect(newCustomCommandConfig({ name: " My agent ", command: ["my-agent", "--acp"] })).toEqual({
      extends: "acp",
      label: "My agent",
      command: ["my-agent", "--acp"],
    });
  });

  it("is an ACP provider that did not come from the registry", () => {
    const command = ["my-agent"];
    expect(readCustomCommand("my-agent", { "my-agent": { extends: "acp", command } })).toEqual(
      command,
    );
    expect(readCustomCommand(registryId, { [registryId]: { extends: "acp", command } })).toBeNull();
    expect(readCustomCommand("work", { work: { extends: "claude", command } })).toBeNull();
    expect(readCustomCommand("claude", {})).toBeNull();
  });
});
