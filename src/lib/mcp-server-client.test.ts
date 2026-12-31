import { afterEach, describe, expect, it, vi } from 'vitest';

// The MCP server package has no test runner of its own; its API client is
// plain TypeScript with no MCP SDK imports, so it runs under the main suite.
import {
  UrbanGrowlystApiError,
  UrbanGrowlystClient,
} from '../../mcp-server/src/client';

function mockFetch(body: string, init: ResponseInit = { status: 200 }) {
  // 204 responses must be constructed with a null body.
  const res = init.status === 204 ? new Response(null, init) : new Response(body, init);
  const fetchMock = vi.fn(async () => res);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('mcp-server UrbanGrowlystClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unwraps a JSON envelope', async () => {
    mockFetch(JSON.stringify({ data: { id: 'c1' } }));
    const client = new UrbanGrowlystClient({ baseUrl: 'https://crm.example', apiKey: 'k' });

    await expect(client.getContact('c1')).resolves.toEqual({ data: { id: 'c1' } });
  });

  it('throws UrbanGrowlystApiError (not TypeError) on an empty 2xx body', async () => {
    mockFetch('', { status: 204 });
    const client = new UrbanGrowlystClient({ baseUrl: 'https://crm.example', apiKey: 'k' });

    const err = await client.getContact('c1').catch((e: unknown) => e);

    expect(err).toBeInstanceOf(UrbanGrowlystApiError);
    expect((err as UrbanGrowlystApiError).code).toBe('invalid_response');
  });

  it('throws UrbanGrowlystApiError (not TypeError) on a non-JSON 2xx body', async () => {
    mockFetch('<html>Bad gateway</html>', { status: 200 });
    const client = new UrbanGrowlystClient({ baseUrl: 'https://crm.example', apiKey: 'k' });

    const err = await client.getContact('c1').catch((e: unknown) => e);

    expect(err).toBeInstanceOf(UrbanGrowlystApiError);
    expect((err as UrbanGrowlystApiError).code).toBe('invalid_response');
    expect((err as UrbanGrowlystApiError).message).toContain('Bad gateway');
  });

  it('throws UrbanGrowlystApiError on a JSON 2xx body that is not an envelope', async () => {
    mockFetch('null', { status: 200 });
    const client = new UrbanGrowlystClient({ baseUrl: 'https://crm.example', apiKey: 'k' });

    await expect(client.getContact('c1')).rejects.toBeInstanceOf(UrbanGrowlystApiError);
  });
});
