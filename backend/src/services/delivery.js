// Small in-process delivery queue (backend.md §8.6): sends emails / SMS AFTER the
// request has finished, retries 3 times, and records each result on the document
// (Alert or Notification → deliveries[]). A failure never reaches the customer.
// If volume grows a lot, move this to a real queue (BullMQ + Redis).
import { logger } from '../utils/logger.js';

const RETRY_MS = process.env.NODE_ENV === 'test' ? [0, 0, 0] : [0, 5_000, 30_000];
const pending = new Set(); // running jobs (tests and shutdown can wait for them)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// jobs: [{ channel: 'email'|'sms', to, send: async () => {} }]
export function deliver(Model, docId, jobs) {
  if (!jobs.length) return Promise.resolve();
  const run = (async () => {
    const queued = jobs.map((j) => ({ channel: j.channel, to: j.to, status: 'queued', at: new Date() }));
    const doc = await Model.findOneAndUpdate({ _id: docId }, { $push: { deliveries: { $each: queued } } }, { returnDocument: 'after' });
    if (!doc) return;
    const start = doc.deliveries.length - queued.length;

    await Promise.all(
      jobs.map(async (job, k) => {
        let error = '';
        for (const wait of RETRY_MS) {
          if (wait) await sleep(wait);
          try {
            await job.send();
            error = '';
            break;
          } catch (err) {
            error = String(err?.message ?? err).slice(0, 300);
          }
        }
        const i = start + k;
        await Model.updateOne(
          { _id: docId },
          { $set: { [`deliveries.${i}.status`]: error ? 'failed' : 'sent', [`deliveries.${i}.error`]: error, [`deliveries.${i}.at`]: new Date() } }
        );
        if (error) logger.warn({ channel: job.channel, error }, 'delivery failed after retries');
      })
    );
  })().catch((err) => logger.error({ err: err.message }, 'delivery queue error'));

  pending.add(run);
  run.finally(() => pending.delete(run));
  return run;
}

// Wait until everything queued so far has finished (tests, graceful shutdown)
export const idle = () => Promise.all([...pending]);
