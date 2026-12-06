// Lihat isi tabel: /api/history?limit=100  (maks 1000)
import { sql, ensureSchema } from '../lib/db.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 100));
  try {
    await ensureSchema();
    const rows = await sql`
      SELECT id, device_id, temperature, humidity, soil_moisture, created_at
      FROM sensor_readings ORDER BY created_at DESC LIMIT ${limit}`;
    return res.status(200).json({ count: rows.length, rows });
  } catch (err) {
    console.error('[history]', err);
    return res.status(500).json({ error: 'Gagal membaca database' });
  }
}
