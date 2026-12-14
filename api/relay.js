// GET  -> baca status pompa & jadwal terakhir (pesan retained dari ESP1 di broker MQTT)
// POST -> kirim perintah ON/OFF ke ESP1 lewat MQTT: { "pompa_air": true|false }
import { withMqtt, T } from '../lib/mqtt.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method === 'GET') {
      const result = { status: null, schedule: null };

      await withMqtt((client) => new Promise((resolve) => {
        const timer = setTimeout(resolve, 3500);
        client.on('message', (topic, payload) => {
          let data;
          try { data = JSON.parse(payload.toString()); } catch { return; }
          if (topic === T.status) result.status = { pompa_air: !!data.pompa_air };
          if (topic === T.scheduleStatus) result.schedule = Array.isArray(data) ? data : [];
          if (result.status !== null && result.schedule !== null) {
            clearTimeout(timer);
            resolve();
          }
        });
        client.subscribe([T.status, T.scheduleStatus]);
      }));

      return res.status(200).json(result);
    }

    if (req.method === 'POST') {
      const { pompa_air } = req.body ?? {};
      if (typeof pompa_air !== 'boolean') {
        return res.status(400).json({ error: 'pompa_air harus boolean' });
      }
      // qos 1: publishAsync baru selesai setelah broker membalas PUBACK (tanda terima),
      // jadi kalau pesan tidak sampai broker, hasilnya error 502, bukan sukses palsu.
      await withMqtt((client) =>
        client.publishAsync(T.control, JSON.stringify({ pompa_air }), { qos: 1 })
      );
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[relay]', err);
    return res.status(502).json({ error: 'Gagal terhubung ke broker MQTT' });
  }
}
