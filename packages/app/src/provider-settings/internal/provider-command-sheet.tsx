import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AdaptiveModalSheet, type SheetHeader } from "@/components/adaptive-modal-sheet";
import { Field, FormTextInput } from "@/components/ui/form-field";
import { useDaemonConfig } from "@/hooks/use-daemon-config";
import { toErrorMessage } from "@/utils/error-messages";
import { formatCommandLine, readLaunchCommand, type LaunchCommandProblem } from "./command-line";
import { readCustomCommand } from "./custom-command";
import { FormFooter } from "./form-footer";

interface ProviderCommandSheetProps {
  serverId: string;
  providerId: string;
  visible: boolean;
  /** How many times the sheet has been opened. */
  opening: number;
  onClose: () => void;
}

/** The launch command of a custom command provider. It can be replaced, never cleared. */
export function ProviderCommandSheet({
  serverId,
  providerId,
  visible,
  opening,
  onClose,
}: ProviderCommandSheetProps) {
  const { config } = useDaemonConfig(serverId);
  const command = config ? readCustomCommand(providerId, config.providers) : null;
  // Each opening is a new form, so a dismissed edit never comes back, and a closed one stays
  // mounted to fade out.
  if (opening === 0 || !command) return null;
  return (
    <CommandForm
      key={opening}
      serverId={serverId}
      providerId={providerId}
      savedCommand={command}
      visible={visible}
      onClose={onClose}
    />
  );
}

function CommandForm({
  serverId,
  providerId,
  savedCommand,
  visible,
  onClose,
}: {
  serverId: string;
  providerId: string;
  savedCommand: string[];
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { patchConfig } = useDaemonConfig(serverId);
  const [opened] = useState(() => formatCommandLine(savedCommand));
  const [text, setText] = useState(opened);
  const [problem, setProblem] = useState<LaunchCommandProblem | null>(null);

  const save = useMutation({
    mutationFn: async (command: string[]) => {
      const saved = await patchConfig({ providers: { [providerId]: { command } } });
      // Nothing was written without a connection to the host.
      if (!saved) throw new Error(t("workspace.terminal.hostDisconnected"));
    },
    onSuccess: onClose,
  });
  const saving = save.isPending;
  const canSave = text.trim() !== "" && text.trim() !== opened && !saving;

  const change = useCallback((next: string) => {
    setText(next);
    setProblem(null);
  }, []);
  const { mutate } = save;
  const submit = useCallback(() => {
    if (!canSave) return;
    const launch = readLaunchCommand(text);
    if (launch.status === "ready") mutate(launch.argv);
    if (launch.status === "invalid") setProblem(launch.problem);
  }, [canSave, mutate, text]);
  const close = useCallback(() => {
    if (!saving) onClose();
  }, [onClose, saving]);

  const header = useMemo<SheetHeader>(
    () => ({ title: t("settings.providers.actions.editCommand") }),
    [t],
  );
  const footer = useMemo(
    () => (
      <FormFooter
        submitLabel={t("common.actions.save")}
        onCancel={close}
        onSubmit={submit}
        canSubmit={canSave}
        submitting={saving}
        cancelDisabled={saving}
        cancelTestID="provider-command-cancel"
        submitTestID="provider-command-save"
      />
    ),
    [canSave, close, saving, submit, t],
  );

  let error: string | null = null;
  if (problem) error = t(`settings.providers.customCommand.problems.${problem}`);
  else if (save.error) error = toErrorMessage(save.error);
  const label = t("settings.providers.instance.launchCommand");

  return (
    <AdaptiveModalSheet
      header={header}
      footer={footer}
      visible={visible}
      onClose={close}
      dismissible={!saving}
      testID="provider-command-sheet"
    >
      <Field label={label} hint={t("settings.providers.customCommand.commandHint")} error={error}>
        <FormTextInput
          accessibilityLabel={label}
          initialValue={opened}
          onChangeText={change}
          onSubmitEditing={submit}
          editable={!saving}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
    </AdaptiveModalSheet>
  );
}
