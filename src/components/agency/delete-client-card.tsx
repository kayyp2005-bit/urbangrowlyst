'use client';

// ============================================================
// DeleteClientCard — permanently delete a client workspace from the
// Agency Console: the workspace (and all of its data, cascaded by the
// database) plus every login that belonged to it, owner included.
// ============================================================

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';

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

export function DeleteClientCardView({
  workspaceName,
  deleting,
  confirmOpen,
  onConfirmOpenChange,
  onDelete,
}: {
  workspaceName: string;
  deleting: boolean;
  confirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  onDelete: () => void;
}) {
  const t = useTranslations('Agency.deleteClient');

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-destructive">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Trash2 className="h-4 w-4" />
          </span>
          {t('title')}
        </CardTitle>
        <CardDescription className="mt-1 max-w-[70ch]">
          {t('description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="destructive"
          onClick={() => onConfirmOpenChange(true)}
          disabled={deleting}
        >
          <Trash2 className="h-4 w-4" />
          {t('button')}
        </Button>
      </CardContent>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!deleting) onConfirmOpenChange(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('confirmTitle', { workspace: workspaceName })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirmBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              {t('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={onDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('deleting')}
                </>
              ) : (
                t('confirm')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export function DeleteClientCard({
  accountId,
  workspaceName,
}: {
  accountId: string;
  workspaceName: string;
}) {
  const t = useTranslations('Agency.deleteClient');
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/agency/accounts/${accountId}`, {
        method: 'DELETE',
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        workspaceDeleted?: boolean;
      };
      if (!res.ok && !payload.workspaceDeleted) {
        toast.error(payload.error || t('failed'));
        return;
      }
      setConfirmOpen(false);
      if (!res.ok) {
        // The workspace is gone but at least one login could not be removed;
        // leave the detail page anyway and surface the server's instructions.
        toast.error(payload.error || t('failed'));
      } else {
        toast.success(t('success'));
      }
      router.push('/agency');
      router.refresh();
    } catch (err) {
      console.error('[agency] delete client failed:', err);
      toast.error(t('failed'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DeleteClientCardView
      workspaceName={workspaceName}
      deleting={deleting}
      confirmOpen={confirmOpen}
      onConfirmOpenChange={setConfirmOpen}
      onDelete={() => void handleDelete()}
    />
  );
}
