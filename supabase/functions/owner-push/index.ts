import { timingSafeEqual } from 'node:crypto';
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.112.2';
import { dispatch, type Job } from './dispatch.ts';

Deno.serve(async req => {
  const env = Deno.env;
  const encoder = new TextEncoder();
  const key = encoder.encode(env.get('OWNER_PUSH_CRON_SECRET') || '');
  const supplied = encoder.encode(req.headers.get('x-panah-cron') || '');
  if (req.method !== 'POST' || key.length < 32 || key.length !== supplied.length || !timingSafeEqual(key, supplied)) {
    return new Response(null, { status: 403 });
  }
  try {
    const subject = env.get('VAPID_SUBJECT')!;
    const publicKey = env.get('VAPID_PUBLIC_KEY')!;
    const privateKey = env.get('VAPID_PRIVATE_KEY')!;
    if (!subject || !publicKey || !privateKey) throw Error();
    webpush.setVapidDetails(subject, publicKey, privateKey);
    const db = createClient(env.get('SUPABASE_URL')!, env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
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
