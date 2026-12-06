// POST -> kirim seluruh daftar jadwal ke ESP1: [{ jam, menit, durasi }, ...]
import { withMqtt, T } from '../lib/mqtt.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const list = req.body;
  const valid =
    Array.isArray(list) && list.length <= 10 &&
    list.every((i) =>
      Number.isInteger(i?.jam) && i.jam >= 0 && i.jam <= 23 &&
      Number.isInteger(i?.menit) && i.menit >= 0 && i.menit <= 59 &&
      Number.isInteger(i?.durasi) && i.durasi > 0);

  if (!valid) return res.status(400).json({ error: 'Format jadwal tidak valid (maks 10 item)' });

  try {
    await withMqtt((client) => client.publishAsync(T.scheduleSet, JSON.stringify(list)));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[schedule]', err);
    return res.status(502).json({ error: 'Gagal terhubung ke broker MQTT' });
  }
}
