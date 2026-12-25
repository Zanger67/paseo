import SquareTerminal from "lucide-react-native/icons/square-terminal";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { withUnistyles } from "react-native-unistyles";
import { SettingsCard, SettingsInput, SettingsRow } from "@/components/settings";
import { FormTextInput } from "@/components/ui/form-field";
import { foregroundIconColorMapping } from "@/components/ui/icon-color";
import { ICON_SIZE } from "@/styles/theme";
import type { AddProviderStep } from "./add-provider-step";
import { openCustomCommandForm } from "./custom-command-form-model";
import { FormFooter } from "./form-footer";
import { useProviderConfigActions } from "./provider-config";
import { useSheetForm } from "./use-sheet-form";

const ThemedSquareTerminal = withUnistyles(SquareTerminal);
const customCommandIcon = (
  <ThemedSquareTerminal size={ICON_SIZE.md} uniProps={foregroundIconColorMapping} />
);

/** Adding a provider from a launch command, as a step of Add provider. */
export function useCustomCommandStep({
  serverId,
  onCancel,
  onCreated,
}: {
  serverId: string;
  /** Cancel was pressed; the form has already started over. */
  onCancel: () => void;
  /** The provider is in config and listed; open its detail. */
  onCreated: (providerId: string) => void;
}): AddProviderStep {
  const { t } = useTranslation();
  const { addCustomCommand, addingProviderId } = useProviderConfigActions(serverId);
  const adding = addingProviderId !== null;
  const host = useMemo(() => ({ creating: adding }), [adding]);
  const { opening, form, reopen } = useSheetForm(openCustomCommandForm, host);
  const { creating, canCreate, problem } = useSyncExternalStore(
    form.subscribe,
    form.getState,
    form.getState,
  );

  const handleCreate = useCallback(() => {
    void form.submit(addCustomCommand).then((providerId) => {
      if (providerId !== null) {
        reopen();
        onCreated(providerId);
      }
      return providerId;
    });
  }, [addCustomCommand, form, onCreated, reopen]);

  const handleCancel = useCallback(() => {
    reopen();
    onCancel();
  }, [onCancel, reopen]);

  const commandLabel = t("settings.providers.instance.launchCommand");

  return {
    reset: reopen,
    icon: customCommandIcon,
    label: t("settings.providers.addKind.customCommand"),
    hint: t("settings.providers.addKind.customCommandHint"),
    body: (
      <SettingsCard key={opening} testID="custom-command-form">
        <SettingsInput
          label={t("settings.providers.instance.name")}
          placeholder={t("settings.providers.customCommand.namePlaceholder")}
          initialValue=""
          onChangeText={form.setName}
          onSubmitEditing={handleCreate}
        />
        {/* The error takes the hint's line, so nothing moves when it shows. */}
        <SettingsRow
          label={commandLabel}
          controlLayout="stacked"
          hint={problem ? undefined : t("settings.providers.customCommand.commandHint")}
          error={problem ? t(`settings.providers.customCommand.problems.${problem}`) : undefined}
        >
          <FormTextInput
            accessibilityLabel={commandLabel}
            placeholder="my-agent --acp"
            initialValue=""
            onChangeText={form.setCommand}
            onSubmitEditing={handleCreate}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </SettingsRow>
      </SettingsCard>
    ),
    footer: (
      <FormFooter
        submitLabel={t("settings.providers.instance.create")}
        onCancel={handleCancel}
        onSubmit={handleCreate}
        canSubmit={canCreate}
        submitting={creating}
        submitTestID="custom-command-create"
      />
    ),
  };
}
