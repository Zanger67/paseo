import { useTranslation } from "react-i18next";
import { SettingsCard, SettingsRow, SettingsSection } from "@/components/settings";
import { useDaemonConfig } from "@/hooks/use-daemon-config";
import { EnvironmentVariableRows } from "./environment-variables";

const NO_VARIABLES: Record<string, string> = {};

/**
 * What config.json passes to this provider's program at launch. The command is read-only here: a
 * config patch can set one but cannot remove it.
 */
export function AdvancedSection({ serverId, provider }: { serverId: string; provider: string }) {
  const { t } = useTranslation();
  const { config } = useDaemonConfig(serverId);
  // What the host holds is unknown until its config has loaded.
  if (!config) return null;
  const configured = config.providers?.[provider];
  return (
    <SettingsSection title={t("settings.providers.instance.advanced")} testID="provider-advanced">
      <SettingsCard>
        <SettingsRow
          label={t("settings.providers.instance.launchCommand")}
          hint={configured?.command?.join(" ") ?? t("settings.providers.instance.defaultValue")}
        />
        <EnvironmentVariableRows
          serverId={serverId}
          provider={provider}
          variables={configured?.env ?? NO_VARIABLES}
        />
      </SettingsCard>
    </SettingsSection>
  );
}
