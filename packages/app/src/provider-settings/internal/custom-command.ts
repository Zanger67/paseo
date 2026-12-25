// A custom command provider is a config entry that extends ACP with a command the user typed.
// A registry provider is stored the same way under its registry ID, so the ID tells them apart.
import { getAcpProviderCatalog } from "@/hooks/use-acp-provider-catalog";
import { firstFreeProviderId, slugify } from "./provider-id";

export const CUSTOM_COMMAND_BASE = "acp";

export interface NewCustomCommand {
  name: string;
  command: string[];
}

/** The launch command of a custom command provider, or null for any other provider. */
export function readCustomCommand(
  providerId: string,
  configured: Record<string, { extends?: string; command?: string[] }>,
): string[] | null {
  const config = configured[providerId];
  if (config?.extends !== CUSTOM_COMMAND_BASE) return null;
  if (getAcpProviderCatalog().some((entry) => entry.id === providerId)) return null;
  return config.command ?? null;
}

export function createCustomCommandId(name: string, taken: ReadonlySet<string>): string {
  const registry = getAcpProviderCatalog().map((entry) => entry.id);
  return firstFreeProviderId(slugify(name), new Set([...taken, ...registry]));
}

/** The config entry that adds a custom command provider. */
export function newCustomCommandConfig({ name, command }: NewCustomCommand): {
  extends: string;
  label: string;
  command: string[];
} {
  return { extends: CUSTOM_COMMAND_BASE, label: name.trim(), command };
}
