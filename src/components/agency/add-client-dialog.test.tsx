import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import messages from '@app-messages';

import { Dialog } from '@/components/ui/dialog';

import { AddClientFormView, AddClientResultView } from './add-client-dialog';

const noop = () => {};

function wrap(node: ReactNode) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

describe('AddClientFormView', () => {
  it('renders the three client fields with labels and values', () => {
    const html = wrap(
      <AddClientFormView
        values={{
          workspaceName: 'Sugar & Crumb',
          ownerName: 'Meera Kapoor',
          ownerEmail: 'owner@example.com',
        }}
        submitting={false}
        error={null}
        onFieldChange={noop}
        onSubmit={noop}
        onCancel={noop}
      />,
    );
    expect(html).toContain('Workspace name');
    expect(html).toContain('Owner full name');
    expect(html).toContain('Owner email');
    expect(html).toContain('value="Sugar &amp; Crumb"');
    expect(html).toContain('value="Meera Kapoor"');
    expect(html).toContain('value="owner@example.com"');
    expect(html).toContain('Create client');
    expect(html).toContain('Cancel');
    expect(html).not.toContain('role="alert"');
  });

  it('shows the server error and disables actions while submitting', () => {
    const html = wrap(
      <AddClientFormView
        values={{ workspaceName: '', ownerName: '', ownerEmail: '' }}
        submitting
        error="A login with this email already exists"
        onFieldChange={noop}
        onSubmit={noop}
        onCancel={noop}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('A login with this email already exists');
    expect(html).toContain('Creating…');
  });
});

describe('AddClientResultView', () => {
  const result = {
    account: { id: 'acc-new', name: 'Sugar & Crumb' },
    owner: { name: 'Meera Kapoor', email: 'owner@example.com' },
    password: 'Ug!AbCdEfGhIjKl9',
  };

  function wrapResult(copied = false) {
    return wrap(
      <Dialog open>
        <AddClientResultView
          result={result}
          copied={copied}
          onCopy={noop}
          onDone={noop}
        />
      </Dialog>,
    );
  }

  it('shows the temporary password once with copy, workspace link, and done', () => {
    const html = wrapResult();
    expect(html).toContain('Client workspace ready');
    expect(html).toContain('owner@example.com');
    expect(html).toContain('value="Ug!AbCdEfGhIjKl9"');
    expect(html).toContain('readOnly=""');
    expect(html).toContain('Copy password</button>');
    expect(html).toContain('href="/agency/acc-new"');
    expect(html).toContain('Open workspace');
    expect(html).toContain('Done');
  });

  it('switches the copy button label after copying', () => {
    const html = wrapResult(true);
    expect(html).toContain('Copied</button>');
    expect(html).not.toContain('Copy password</button>');
  });
});
