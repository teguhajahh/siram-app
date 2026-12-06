// ESP2 -> POST ke sini tiap 5 MENIT. Data disimpan ke tabel sensor_readings (Postgres/Neon):
//   suhu  -> temperature
//   udara -> humidity
//   tanah -> soil_moisture
import { sql, ensureSchema } from '../lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const key = process.env.INGEST_KEY;
  if (!key || req.headers['x-api-key'] !== key) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { tanah, udara, suhu } = req.body ?? {};
  const deviceId = String(req.body?.device_id || process.env.DEVICE_ID_DEFAULT || 'esp32-sensor-01').slice(0, 50);

  if (![tanah, udara, suhu].every((v) => typeof v === 'number' && Number.isFinite(v))) {
    return res.status(400).json({ error: 'Payload harus berisi angka: tanah, udara, suhu' });
  }

  const minGap = Math.max(0, parseInt(process.env.MIN_GAP_SECONDS || '240', 10));

  try {
    await ensureSchema();

    // Pengaman: kalau ESP restart-restart, jangan banjiri tabel.
    // INSERT hanya jalan kalau belum ada baris dari device ini dalam minGap detik terakhir.
    const saved = await sql`
      INSERT INTO sensor_readings (device_id, temperature, humidity, soil_moisture)
      SELECT ${deviceId}::varchar, ${suhu}::real, ${udara}::real, ${tanah}::real
      WHERE NOT EXISTS (
        SELECT 1 FROM sensor_readings
        WHERE device_id = ${deviceId}
          AND created_at > now() - make_interval(secs => ${minGap}::double precision)
      )
      RETURNING id`;

    return res.status(200).json(
      saved.length > 0
        ? { ok: true, saved: true }
        : { ok: true, saved: false, reason: 'terlalu cepat dari data sebelumnya' }
    );
  } catch (err) {
    console.error('[ingest]', err);
    return res.status(500).json({ error: 'Gagal menyimpan ke database' });
  }
}
