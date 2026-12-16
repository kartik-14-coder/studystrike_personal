import mysql from 'mysql2/promise';

const EXPECTED_AUTH = process.env.STUDY_AUTH_HASH || '87252b6d';

let cachedPool = globalThis._mysqlStudySprintPool;
let schemaReady = false;

function hasMysqlConfig() {
  return Boolean(process.env.MYSQL_URL || process.env.MYSQL_HOST);
}

function getPool() {
  if (!hasMysqlConfig()) return null;
  if (!cachedPool) {
    const useSsl =
      process.env.MYSQL_SSL === 'true' ||
      Boolean(process.env.MYSQL_URL && process.env.MYSQL_URL.includes('tidbcloud.com'));
    const sslOption = useSsl
      ? {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: Boolean(
            process.env.MYSQL_URL && process.env.MYSQL_URL.includes('tidbcloud.com')
          ),
        }
      : undefined;

    if (process.env.MYSQL_URL) {
      cachedPool = mysql.createPool({
        uri: process.env.MYSQL_URL,
        ssl: sslOption,
        waitForConnections: true,
        connectionLimit: 5,
      });
    } else {
      cachedPool = mysql.createPool({
        host: process.env.MYSQL_HOST || '127.0.0.1',
        port: Number(process.env.MYSQL_PORT || 3306),
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'Studystrike',
        ssl: sslOption,
        waitForConnections: true,
        connectionLimit: 5,
      });
    }
    globalThis._mysqlStudySprintPool = cachedPool;
  }
  return cachedPool;
}

async function ensureSchema(pool) {
  if (schemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS workspaces (
      user_id VARCHAR(64) PRIMARY KEY,
      weekly_goal_hours DECIMAL(5, 1) NOT NULL DEFAULT 10.0,
      sessions_count INT NOT NULL DEFAULT 0,
      state_json LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  schemaReady = true;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  const authHeader = req.headers['x-study-auth'];
  if (!authHeader || authHeader !== EXPECTED_AUTH) {
    res.statusCode = 401;
    res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
    return;
  }

  const pool = getPool();
  if (!pool) {
    res.statusCode = 503;
    res.end(
      JSON.stringify({
        ok: false,
        configured: false,
        error: 'MYSQL_URL or MYSQL_HOST is not configured',
      })
    );
    return;
  }

  try {
    await ensureSchema(pool);
    const userId = 'kartik';

    if (req.method === 'GET') {
      const [rows] = await pool.query(
        'SELECT state_json FROM workspaces WHERE user_id = ? LIMIT 1',
        [userId]
      );
      const row = Array.isArray(rows) ? rows[0] : null;
      const parsed = row && row.state_json ? JSON.parse(row.state_json) : null;

      res.statusCode = 200;
      res.end(
        JSON.stringify({
          ok: true,
          configured: true,
          state: parsed,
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

      const goalHours = Number(payload.settings.weeklyGoalHours) || 10;
      const sessionsCount = payload.sessions.length;
      const stateJson = JSON.stringify({
        version: 1,
        sessions: payload.sessions,
        exams: payload.exams,
        settings: payload.settings,
      });

      await pool.query(
        `INSERT INTO workspaces (user_id, weekly_goal_hours, sessions_count, state_json)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           weekly_goal_hours = VALUES(weekly_goal_hours),
           sessions_count = VALUES(sessions_count),
           state_json = VALUES(state_json)`,
        [userId, goalHours, sessionsCount, stateJson]
      );

      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, configured: true }));
      return;
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: err?.message || 'MySQL error' }));
  }
}
