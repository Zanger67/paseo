import { readLaunchCommand, type LaunchCommandProblem } from "./command-line";
import type { NewCustomCommand } from "./custom-command";

/**
 * The Custom command form for one opening of its sheet. Plain data and commands with no React, so
 * what a late creation may do is testable. See docs/forms.md.
 */

export interface CustomCommandFormHost {
  /** A creation is under way, whichever opening started it. */
  creating: boolean;
}

export interface CustomCommandFormState {
  creating: boolean;
  canCreate: boolean;
  /** What is wrong with the command, once the user has tried to create with it. */
  problem: LaunchCommandProblem | null;
}

export type AddCustomCommand = (provider: NewCustomCommand) => {
  providerId: string;
  added: Promise<boolean>;
};

export interface CustomCommandFormModel {
  getState(): CustomCommandFormState;
  subscribe(listener: () => void): () => void;
  applyHost(host: CustomCommandFormHost): void;
  setName(name: string): void;
  setCommand(command: string): void;
  /**
   * Creates the provider. Resolves with the ID to open, or null when there is none: nothing was
   * ready to create, the command could not run, the creation failed, or the form closed before it
   * finished.
   */
  submit(add: AddCustomCommand): Promise<string | null>;
  close(): void;
}

interface Inputs extends CustomCommandFormHost {
  name: string;
  command: string;
  problem: LaunchCommandProblem | null;
}

export function openCustomCommandForm(host: CustomCommandFormHost): CustomCommandFormModel {
  const listeners = new Set<() => void>();
  let closed = false;
  let inputs: Inputs = { creating: host.creating, name: "", command: "", problem: null };

  function derive(): CustomCommandFormState {
    const { creating, name, command, problem } = inputs;
    const canCreate = name.trim() !== "" && command.trim() !== "" && !creating;
    return { creating, canCreate, problem };
  }

  let state = derive();

  function publish(next: Partial<Inputs>): void {
    inputs = { ...inputs, ...next };
    state = derive();
    for (const listener of listeners) listener();
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    applyHost({ creating }) {
      if (creating !== inputs.creating) publish({ creating });
    },
    setName: (name) => publish({ name }),
    setCommand: (command) => publish({ command, problem: null }),
    async submit(add) {
      const launch = readLaunchCommand(inputs.command);
      if (!state.canCreate || launch.status === "empty") return null;
      if (launch.status === "invalid") {
        publish({ problem: launch.problem });
        return null;
      }
      const { providerId, added } = add({ name: inputs.name, command: launch.argv });
      return (await added) && !closed ? providerId : null;
    },
    close() {
      closed = true;
    },
  };
}
