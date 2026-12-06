// Dashboard -> GET data sensor LIVE (10-15 dtk).
// ESP2 mem-publish ke MQTT dengan flag retained, jadi broker menyimpan pesan terakhir.
// Di sini kita cukup connect, ambil pesan retained itu, lalu putus. Tanpa database.
// Payload ESP2: { tanah, udara, suhu, ts }  (ts = epoch detik dari NTP)
import { withMqtt, T } from '../lib/mqtt.js';

const STALE_MS = Number(process.env.STALE_TIMEOUT_MS || 45000);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    let last = null;
    await withMqtt((client) => new Promise((resolve) => {
      const timer = setTimeout(resolve, 3500);
      client.on('message', (topic, payload) => {
        if (topic !== T.sensor) return;
        try { last = JSON.parse(payload.toString()); } catch { return; }
        clearTimeout(timer);
        resolve();
      });
      client.subscribe(T.sensor);
    }));

    if (!last || typeof last.ts !== 'number') {
      return res.status(200).json({ data: null, stale: true });
    }
    const updatedAt = new Date(last.ts * 1000);
    return res.status(200).json({
      data: { tanah: last.tanah, udara: last.udara, suhu: last.suhu, updatedAt: updatedAt.toISOString() },
      stale: Date.now() - updatedAt.getTime() > STALE_MS,
    });
  } catch (err) {
    console.error('[sensor]', err);
    return res.status(502).json({ error: 'Gagal terhubung ke broker MQTT' });
  }
}
