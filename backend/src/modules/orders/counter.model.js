// Atomic counters, so order numbers never repeat even with two orders at once.
//   const no = await nextSeq('order');   // 1001, 1002, …
import mongoose from 'mongoose';

const schema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

export const Counter = mongoose.models.Counter ?? mongoose.model('Counter', schema);

const START = { order: 1000 }; // first order = SB-1001

export async function nextSeq(name, session) {
  // one atomic update: creates the counter at START the first time, then +1
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    [{ $set: { seq: { $add: [{ $ifNull: ['$seq', START[name] ?? 0] }, 1] } } }],
    { upsert: true, returnDocument: 'after', session, updatePipeline: true }
  );
  return doc.seq;
}
