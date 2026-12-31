import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

import messages from '@app-messages';

// The confirmation AlertDialog is portalled (client-only), so it is checked
// in the browser; these tests cover the card that is server-renderable.
import { DeleteClientCardView } from './delete-client-card';

const noop = () => {};

function wrap(node: ReactNode) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  );
}

describe('DeleteClientCardView', () => {
  it('renders the danger zone with its delete button', () => {
    const html = wrap(
      <DeleteClientCardView
        workspaceName="Sugar & Crumb"
        deleting={false}
        confirmOpen={false}
        onConfirmOpenChange={noop}
        onDelete={noop}
      />,
    );
    expect(html).toContain('Danger zone');
    expect(html).toContain(
      'Permanently delete this workspace, all of its data, and the logins of everyone in it. This cannot be undone.',
    );
    expect(html).toContain('Delete client</button>');
    expect(html).not.toContain('disabled=""');
  });

  it('disables the delete button while a deletion is in flight', () => {
    const html = wrap(
      <DeleteClientCardView
        workspaceName="Sugar & Crumb"
        deleting
        confirmOpen={false}
        onConfirmOpenChange={noop}
        onDelete={noop}
      />,
    );
    expect(html).toContain('disabled=""');
    expect(html).toContain('Delete client</button>');
  });
});
