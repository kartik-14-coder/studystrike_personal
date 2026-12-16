import { MongoClient } from 'mongodb';

const DB_NAME = process.env.MONGODB_DB || 'studysprint_personal';
const COLLECTION_NAME = 'workspaces';
const EXPECTED_AUTH = process.env.STUDY_AUTH_HASH || '87252b6d';

let cachedPromise = globalThis._mongoStudySprintPromise;

function getClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  if (!cachedPromise) {
    const client = new MongoClient(uri);
    cachedPromise = client.connect();
    globalThis._mongoStudySprintPromise = cachedPromise;
  }
  return cachedPromise;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  const authHeader = req.headers['x-study-auth'];
  if (!authHeader || authHeader !== EXPECTED_AUTH) {
    res.statusCode = 401;
    res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    res.statusCode = 503;
    res.end(JSON.stringify({ ok: false, configured: false, error: 'MONGODB_URI not configured' }));
    return;
  }

  try {
    const client = await getClient();
    const col = client.db(DB_NAME).collection(COLLECTION_NAME);
    const userId = 'kartik';

    if (req.method === 'GET') {
      const doc = await col.findOne({ _id: userId });
      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ok: true,
          configured: true,
          state: doc
            ? {
                version: 1,
                sessions: Array.isArray(doc.sessions) ? doc.sessions : [],
                exams: Array.isArray(doc.exams) ? doc.exams : [],
                settings: doc.settings || { weeklyGoalHours: 10, theme: 'light' },
              }
            : null,
        })
      );
      return;
    }

    if (req.method === 'PUT') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      const payload = bodyStr ? JSON.parse(bodyStr) : null;

      if (!payload || !Array.isArray(payload.sessions) || !Array.isArray(payload.exams) || !payload.settings) {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false, error: 'Invalid study state payload' }));
        return;
      }

      await col.updateOne(
        { _id: userId },
        {
          $set: {
            version: 1,
            sessions: payload.sessions,
            exams: payload.exams,
            settings: payload.settings,
            updatedAt: new Date().toISOString(),
          },
        },
        { upsert: true }
      );

      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, configured: true }));
      return;
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: err?.message || 'MongoDB error' }));
  }
}
