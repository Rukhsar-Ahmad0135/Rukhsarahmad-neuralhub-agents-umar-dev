import { FormEvent, ReactNode } from "react";
import { Panel } from "./Panel";
import { primaryButton } from "../../../../../styles/ai-back-office-admin/constants";
import { LoadingButton } from "./LoadingButton";

export function ModuleWithForm({
  title,
  form,
  onSubmit,
  children,
  submitDisabled = false,
  submitLabel = "Save",
  loading = false,
}: {
  title: string;
  form: ReactNode;
  onSubmit: (event: FormEvent) => void;
  children: ReactNode;
  submitDisabled?: boolean;
  submitLabel?: string;
  loading?: boolean;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[370px_1fr]">
      <Panel title={title}>
        <form onSubmit={onSubmit} className="space-y-3">
          {form}
          <LoadingButton
            type="submit"
            loading={loading}
            className={primaryButton}
            disabled={submitDisabled}
          >
            {submitLabel}
          </LoadingButton>
        </form>
      </Panel>
      <Panel title="Records">{children}</Panel>
    </div>
  );
}