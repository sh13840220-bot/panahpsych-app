import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.112.2';
import { dispatch, type Job } from './dispatch.ts';

Deno.serve(async req => {
  const env = Deno.env;
  const token = req.headers.get('x-panah-cron') || '';
  if (req.method !== 'POST' || !/^[a-f0-9]{64}$/.test(token)) {
    return new Response(null, { status: 403 });
  }
  try {
    const db = createClient(env.get('SUPABASE_URL')!, env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    let runtime = await db.rpc('panah_owner_runtime', { p_token: token });
    if (runtime.error) throw Error();
    if (!runtime.data) return new Response(null, { status: 403 });
    if (!runtime.data.publicKey) {
      const pair = webpush.generateVAPIDKeys();
      runtime = await db.rpc('panah_owner_runtime', {
        p_token: token, p_public: pair.publicKey, p_private: pair.privateKey,
      });
      if (runtime.error || !runtime.data?.publicKey) throw Error();
    }
    webpush.setVapidDetails('https://panahpsych.ir', runtime.data.publicKey, runtime.data.privateKey);
    const { data, error } = await db.rpc('panah_owner_claim');
    if (error || !Array.isArray(data)) throw Error();
    const result = await dispatch(data as Job[], async (job, payload) => {
      const request = webpush.generateRequestDetails(
        { endpoint: job.endpoint, keys: job.keys }, payload, { TTL: 3600 },
      );
      const response = await fetch(job.endpoint, {
        method: 'POST', headers: request.headers, body: new Uint8Array(request.body),
        redirect: 'error', signal: AbortSignal.timeout(10000),
      });
      await response.body?.cancel();
      return response.status;
    }, async (job, status) => {
      const result = await db.rpc('panah_owner_ack', { p_id: job.id, p_lease: job.lease, p_status: status });
      if (result.error) throw Error();
    });
    return Response.json(result);
  } catch {
    return new Response(null, { status: 503 });
  }
});
