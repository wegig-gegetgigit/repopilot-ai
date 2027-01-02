# Lintas Jawa 0.15 — shadow mapping dan procedural geometry lanjutan

## Cakupan
- Jelajah dan Misi Jalan Pulang: peta bayangan directional matahari/bulan mengikuti area pemain. Frustum panorama meluas untuk Candi Borobudur. Atlas memakai peta bayangan statis yang diperbarui saat fokus atau tile berubah.
- Caster/receiver: tapak dan atap bangunan, objek jalan, permukaan terrain/aspal, model candi, batang/kanopi/semak, rumpun padi (depth pass memakai shader angin yang sama), avatar, motor/mobil, angkot, lalu lintas, NPC, pedagang, polisi, petani, paket padi, penumpang dan pelanggan. Jarak/budget actor membatasi caster dinamis, tetapi mereka masih menerima bayangan saat berada dalam frustum map. Prioritaskan avatar/motor aktif. Batas ini tidak mengubah tabrakan, jalan, posisi peta atau misi.
- Lampu jalan terdekat memberi spot shadow lokal pada malam hari, bersama directional moon shadow; lampu jauh memakai pencahayaan yang sudah ada. Interior memiliki satu directional shadow dari jendela untuk penghuni, furnitur dan ruangan.
- Efek transparan, UI, marker, langit dan horizon jauh tidak diberi bayangan fisik yang keliru. Billboard jauh tetap hemat; sawah dan pohon dekat area aktif memakai mesh prosedural asli. Misi pendek sekarang memakai mesh pohon dan rumpun padi di sepanjang plot dekat jalan.
- Resolusi 512, 1024, 1536, 2048 dari Hemat ke Detail, PCF, bias terpisah, target light-space texel snapping, interval 220/135/85/50ms. Adaptif memperjarang update dan mengurangi jumlah caster dinamis saat frame sangat lambat, bukan mematikan shadow mapping. Bukan CSM, ray tracing, atau jaminan FPS pada perangkat fisik.
- Shadow map diperbarui secara berkala setelah animasi/misi, bahkan tanpa berpindah 12 m. Bayangan decal pemain ditahan saat mesh caster aktif; contact shade tetap halus untuk actor jauh.

## Reproduksi
`npm ci` ; `npm test` ; `npm run build`. Untuk preview gabungan 396 tile, gabungkan PR #1 GPS, PR #3 data delta, PR #4 cargo, PR #5 procedural geometry. Patch ini source-only, tidak mengubah aset binary/release APK atau PC.
Uji Node memeriksa budget, light-space snapping, material eligibility, actor selection, pembaruan aktif, dan day/night switch. Uji software WebGL menggunakan Chromium 158/SwiftShader; periksa screenshot dan log draw depth. Uji fisik dan laju FPS aktual tidak diklaim.

Hasil staging 2 Jan 2027: 57/57 Node dan 6/6 Python lulus; Vite dan offline build berhasil. Chromium: siang/malam Magelang dengan draw depth bertambah saat berjalan; Hemat sawah (312 indeks per rumpun, depth pass instanced); kunjungan interior; Misi Jalan Pulang; Atlas 9/9 tile lokal; Seimbang/Detail panorama Borobudur, alokasi depth texture 1536 dan 2048, tanpa error JS/WebGL yang teramati. Tidak mengukur FPS GPU perangkat asli.
