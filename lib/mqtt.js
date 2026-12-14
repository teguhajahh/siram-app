import mqtt from 'mqtt';

export const T = {
  sensor:         process.env.TOPIC_SENSOR          || 'siramli-brmp-a1/sensor',
  control:        process.env.TOPIC_CONTROL         || 'siramli-brmp-a1/control',
  status:         process.env.TOPIC_STATUS          || 'siramli-brmp-a1/status',
  scheduleSet:    process.env.TOPIC_SCHEDULE_SET    || 'siramli-brmp-a1/schedule/set',
  scheduleStatus: process.env.TOPIC_SCHEDULE_STATUS || 'siramli-brmp-a1/schedule/status',
};

// Serverless tidak bisa menjaga koneksi MQTT terus-menerus, jadi tiap request:
// connect -> kerjakan -> putus.
export async function withMqtt(fn) {
  const host = process.env.MQTT_HOST || 'test.mosquitto.org';
  const port = process.env.MQTT_PORT || 1883;
  const opts = {
    clientId: 'siramli-web-' + Math.random().toString(16).slice(2, 10),
    connectTimeout: 5000,
    reconnectPeriod: 0,
  };
  if (process.env.MQTT_USER) {
    opts.username = process.env.MQTT_USER;
    opts.password = process.env.MQTT_PASS;
  }
  const client = await mqtt.connectAsync(`mqtt://${host}:${port}`, opts);
  try {
    return await fn(client);
  } finally {
    // Tutup dengan sopan (force=false) supaya pesan yang baru dikirim tidak terpotong.
    // Dibatasi 2 detik agar fungsi tidak menggantung kalau broker lambat.
    await Promise.race([
      client.endAsync(false).catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
    client.end(true); // pastikan benar-benar tertutup
  }
}
