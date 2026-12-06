import { neon } from '@neondatabase/serverless';

// DATABASE_URL terisi otomatis kalau Neon dihubungkan lewat Vercel Marketplace.
export const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

let ready = null;

// Tabel dibuat otomatis saat request pertama (IF NOT EXISTS, aman dipanggil berulang).
// Nama tabel & kolom sama dengan spesifikasi: sensor_readings.
export function ensureSchema() {
  if (!sql) throw new Error('DATABASE_URL belum diisi');
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS sensor_readings (
      id            SERIAL PRIMARY KEY,
      device_id     VARCHAR(50) NOT NULL,
      temperature   REAL NULL,
      humidity      REAL NULL,
      soil_moisture REAL NULL,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_device_id  ON sensor_readings (device_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_created_at ON sensor_readings (created_at)`;
  })().catch((e) => { ready = null; throw e; });
  return ready;
}
