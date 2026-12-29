const messages = {
  applications: 'درخواست همکاری تازه‌ای ثبت شد.',
  contracts: 'قرارداد جدیدی برای بررسی ثبت شد.',
  tickets: 'پیام تازه‌ای در بخش تیکت‌ها دارید.',
  articles: 'مقاله‌ای برای بررسی ارسال شد.',
  test: 'اعلان آزمایشی مدیریت پناه به این دستگاه رسید.',
};
export type Job = {
  id: string;
  lease: string;
  event: string;
  topic: keyof typeof messages;
  endpoint: string;
  keys: { auth: string; p256dh: string };
};

export function pushPayload(job: Job) {
  const url = new URL(job.endpoint);
  const supported = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
  if (url.protocol !== 'https:' || !supported.test(url.host) || url.username || url.password ||
      !Object.hasOwn(messages, job.topic)) throw Error('unsupported');
  return JSON.stringify({
    title: 'مدیریت پناه',
    body: messages[job.topic],
    url: '/?section=' + (job.topic === 'test' ? 'push' : job.topic),
    tag: 'panah-' + job.event,
  });
}

export async function dispatch(
  jobs: Job[],
  send: (job: Job, payload: string) => Promise<number>,
  ack: (job: Job, status: number) => Promise<void>,
) {
  let accepted = 0;
  await Promise.all(jobs.map(async job => {
    let code = 0;
    try {
      code = await send(job, pushPayload(job));
      if (code >= 200 && code < 300) accepted++;
    } catch {
      // No request details in logs. The queue handles retries.
    }
    await ack(job, code);
  }));
  return { processed: jobs.length, accepted };
}
