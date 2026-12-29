'use client';

// ============================================================
// PasswordResetCard — set a fresh temporary password on the
// workspace owner's login and show it once for sharing.
// ============================================================

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Check, Copy, KeyRound, Loader2 } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { AgencyResetPasswordResponse } from '@/lib/agency/types';

export function PasswordResetCard({
  accountId,
  ownerEmail,
}: {
  accountId: string;
  ownerEmail: string | null;
}) {
  const t = useTranslations('Agency');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [result, setResult] = useState<AgencyResetPasswordResponse | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleReset() {
    setResetting(true);
    try {
      const res = await fetch(
        `/api/agency/accounts/${accountId}/reset-password`,
        { method: 'POST' },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(payload.error || t('detail.resetFailed'));
        return;
      }
      setConfirmOpen(false);
      setCopied(false);
      setResult(payload as AgencyResetPasswordResponse);
    } catch (err) {
      console.error('[agency] password reset failed:', err);
      toast.error(t('detail.resetFailed'));
    } finally {
      setResetting(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      toast.success(t('detail.copied'));
    } catch {
      // Clipboard can be unavailable on insecure origins; the password
      // stays visible in the field so the operator can copy manually.
    }
  }

  const email = result?.email || ownerEmail || '';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary-text">
            <KeyRound className="h-4 w-4" />
          </span>
          {t('detail.passwordTitle')}
        </CardTitle>
        <CardDescription className="mt-1 max-w-[62ch]">
          {t('detail.passwordDesc')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmOpen(true)}
          disabled={resetting}
        >
          <KeyRound className="h-4 w-4" />
          {t('detail.resetPassword')}
        </Button>
      </CardContent>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!resetting) setConfirmOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('detail.resetTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('detail.resetBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetting}>
              {t('detail.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleReset}
              disabled={resetting}
            >
              {resetting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('detail.saving')}
                </>
              ) : (
                t('detail.resetConfirm')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={result !== null}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
      >
        <DialogContent className="bg-popover border-border sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-popover-foreground">
              {t('detail.resetDoneTitle')}
            </DialogTitle>
            <DialogDescription>
              {t('detail.resetDoneBody', { email })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={result?.password ?? ''}
              aria-label={t('detail.resetDoneTitle')}
              className="font-mono text-sm"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button type="button" variant="outline" onClick={() => void handleCopy()}>
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied ? t('detail.copied') : t('detail.copyPassword')}
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setResult(null)}>
              {t('detail.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
