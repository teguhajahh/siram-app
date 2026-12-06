# SIRAMLI V3 — Dashboard IoT di Vercel + Neon (Postgres)

## Alur data
- ESP2 (sensor) -> MQTT retained tiap 12 dtk -> `/api/sensor` -> dashboard (live, tanpa database)
- ESP2 (sensor) -> HTTPS POST tiap 5 menit -> `/api/ingest` -> tabel `sensor_readings` di Neon
- ESP1 (relay) tetap lewat MQTT: `/api/relay` (status + perintah) dan `/api/schedule` (jadwal)

## Struktur
```
api/ingest.js     simpan ke database (dipanggil ESP2 tiap 5 menit)
api/sensor.js     data live untuk dashboard
api/history.js    isi tabel sensor_readings (JSON)
api/relay.js      status & kontrol pompa
api/schedule.js   jadwal penyiraman
lib/db.js         koneksi Neon + pembuatan tabel otomatis
lib/mqtt.js       koneksi MQTT singkat per request
public/           index.html (dashboard), history.html (riwayat), styles.css
esp2_sensor/      firmware ESP2 (sensor)
```

## Langkah pasang
1. Upload folder ini ke repo GitHub, lalu **Add New Project** di Vercel dan import repo-nya.
2. Di project Vercel: **Storage -> Marketplace -> Neon -> Install / Create**, lalu hubungkan ke project ini.
   `DATABASE_URL` terisi otomatis.
3. **Settings -> Environment Variables**, tambahkan:
   - `INGEST_KEY` = string acak panjang (contoh: hasil `openssl rand -hex 24`)
   - (opsional) variabel lain di `.env.example`; nilai bawaannya sudah cocok dengan kode ESP.
4. **Redeploy** project.
5. Edit `esp2_sensor/esp2_sensor.ino`:
   - `API_URL`  = `https://<domain-vercel-kamu>/api/ingest`
   - `API_KEY`  = nilai `INGEST_KEY` yang sama persis
   - Library: DHT sensor library, Adafruit Unified Sensor, PubSubClient, ArduinoJson
   - Upload ke ESP2. `esp1_relay` tidak perlu diubah.

## Cek berhasil
- Serial Monitor ESP2: `[HTTP POST database] ... -> kode 200`
- Buka `/history.html` : baris baru muncul tiap 5 menit
- Buka `/api/sensor` : `stale` bernilai `false` selama ESP2 menyala
- Neon console -> Tables -> `sensor_readings`

## Catatan
- Tabel `sensor_readings` dibuat otomatis saat request pertama ke `/api/ingest` atau `/api/history`.
- Broker `test.mosquitto.org` bersifat publik; untuk penggunaan nyata, pakai broker pribadi dan isi `MQTT_HOST/USER/PASS`.
- Jangan commit file `.env` atau menaruh password di repo publik.
