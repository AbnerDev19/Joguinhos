import { onlineCommand, RoomError, type OnlineStore, type StoredRoom } from '../../../src/services/onlineServer.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

function storeForProject(): OnlineStore {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Faltam as credenciais do servidor.');
  const table = url + '/rest/v1/caos_online_rooms';
  async function db(query: string, init: RequestInit) {
    return fetch(table + query, {
      ...init,
      headers: { apikey: key!, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...init.headers },
      signal: AbortSignal.timeout(8000),
    });
  }
  return {
    async load(code) {
      const result = await db('?code=eq.' + encodeURIComponent(code), { method: 'GET' });
      if (!result.ok) throw new Error('Falha ao ler sala.');
      return (await result.json() as StoredRoom[])[0];
    },
    async create(room) {
      const result = await db('?on_conflict=code', {
        method: 'POST', body: JSON.stringify(room), headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      });
      if (!result.ok) throw new Error('Falha ao criar sala.');
      return (await result.json() as StoredRoom[]).length === 1;
    },
    async replace(room, oldRevision) {
      const result = await db('?code=eq.' + encodeURIComponent(room.code) + '&revision=eq.' + oldRevision, {
        method: 'PATCH', body: JSON.stringify({ revision: room.revision, state: room.state }),
        headers: { Prefer: 'return=representation' },
      });
      if (!result.ok) throw new Error('Falha ao salvar sala.');
      return (await result.json() as StoredRoom[]).length === 1;
    },
  };
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return Response.json({ error: 'Use POST.' }, { status: 405, headers: cors });
  try {
    const body = await request.text();
    if (body.length > 2048) throw new RoomError('A solicitação é grande demais.', 413);
    let input: unknown;
    try { input = JSON.parse(body); } catch { throw new RoomError('Solicitação inválida.', 400); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new RoomError('Solicitação inválida.', 400);
    return Response.json(await onlineCommand(storeForProject(), input as Record<string, unknown>), { headers: cors });
  } catch (error) {
    if (error instanceof RoomError) return Response.json({ error: error.message }, { status: error.status, headers: cors });
    console.error(error instanceof Error ? error.message : 'Falha inesperada');
    return Response.json({ error: 'Não foi possível conectar à sala. Tente novamente.' }, { status: 503, headers: cors });
  }
});
