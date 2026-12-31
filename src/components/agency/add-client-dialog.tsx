'use client';

// ============================================================
// AddClientDialog — create a client workspace + owner login.
//
// Form step: workspace name, owner name, owner email → POST
// /api/agency/accounts. Result step: the owner's login email and
// the temporary password, shown once with a copy button.
// ============================================================

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Check, Copy, Loader2 } from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
  AgencyCreateClientInput,
  AgencyCreateClientResponse,
} from '@/lib/agency/types';
import { cn } from '@/lib/utils';

const EMPTY_VALUES: AgencyCreateClientInput = {
  workspaceName: '',
  ownerName: '',
  ownerEmail: '',
};

export function AddClientFormView({
  values,
  submitting,
  error,
  onFieldChange,
  onSubmit,
  onCancel,
}: {
  values: AgencyCreateClientInput;
  submitting: boolean;
  error: string | null;
  onFieldChange: (field: keyof AgencyCreateClientInput, value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations('Agency.addClient');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="add-client-workspace">{t('workspaceLabel')}</Label>
        <Input
          id="add-client-workspace"
          value={values.workspaceName}
          onChange={(e) => onFieldChange('workspaceName', e.target.value)}
          placeholder={t('workspacePlaceholder')}
          maxLength={80}
          required
          disabled={submitting}
          autoComplete="off"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="add-client-owner-name">{t('ownerNameLabel')}</Label>
        <Input
          id="add-client-owner-name"
          value={values.ownerName}
          onChange={(e) => onFieldChange('ownerName', e.target.value)}
          placeholder={t('ownerNamePlaceholder')}
          maxLength={80}
          required
          disabled={submitting}
          autoComplete="off"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="add-client-owner-email">{t('ownerEmailLabel')}</Label>
        <Input
          id="add-client-owner-email"
          type="email"
          value={values.ownerEmail}
          onChange={(e) => onFieldChange('ownerEmail', e.target.value)}
          placeholder={t('ownerEmailPlaceholder')}
          maxLength={254}
          required
          disabled={submitting}
          autoComplete="off"
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('submitting')}
            </>
          ) : (
            t('submit')
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AddClientResultView({
  result,
  copied,
  onCopy,
  onDone,
}: {
  result: AgencyCreateClientResponse;
  copied: boolean;
  onCopy: () => void;
  onDone: () => void;
}) {
  const t = useTranslations('Agency.addClient');

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>{t('doneTitle')}</DialogTitle>
        <DialogDescription>
          {t('doneBody', { email: result.owner.email })}
        </DialogDescription>
      </DialogHeader>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={result.password}
          aria-label={t('copyPassword')}
          className="font-mono text-sm"
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button type="button" variant="outline" onClick={onCopy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? t('copied') : t('copyPassword')}
        </Button>
      </div>
      <DialogFooter className="gap-2 sm:justify-between">
        <a
          href={`/agency/${result.account.id}`}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          {t('openWorkspace')}
        </a>
        <Button type="button" onClick={onDone}>
          {t('done')}
        </Button>
      </DialogFooter>
    </div>
  );
}

export default function AddClientDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const t = useTranslations('Agency.addClient');
  const [values, setValues] = useState<AgencyCreateClientInput>(EMPTY_VALUES);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AgencyCreateClientResponse | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    setValues(EMPTY_VALUES);
    setError(null);
    setSubmitting(false);
    setResult(null);
    setCopied(false);
  }

  function handleOpenChange(next: boolean) {
    if (!next && submitting) return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/agency/accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          workspaceName: values.workspaceName.trim(),
          ownerName: values.ownerName.trim(),
          ownerEmail: values.ownerEmail.trim(),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((payload as { error?: string }).error || t('failed'));
        return;
      }
      setResult(payload as AgencyCreateClientResponse);
      setCopied(false);
      onCreated();
    } catch (err) {
      console.error('[agency] create client failed:', err);
      setError(t('failed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      toast.success(t('copied'));
    } catch {
      // Clipboard can be unavailable on insecure origins; the password
      // stays visible in the field so the operator can copy manually.
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="border-border bg-popover sm:max-w-md">
        {result ? (
          <AddClientResultView
            result={result}
            copied={copied}
            onCopy={() => void handleCopy()}
            onDone={() => handleOpenChange(false)}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t('title')}</DialogTitle>
              <DialogDescription>{t('description')}</DialogDescription>
            </DialogHeader>
            <AddClientFormView
              values={values}
              submitting={submitting}
              error={error}
              onFieldChange={(field, value) =>
                setValues((prev) => ({ ...prev, [field]: value }))
              }
              onSubmit={() => void handleSubmit()}
              onCancel={() => handleOpenChange(false)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
