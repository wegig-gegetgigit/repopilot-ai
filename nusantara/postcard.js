import { photoStop, photoStops } from "./downtown.js";
const $ = (id) => document.getElementById(id);

// Take a single clean WebGL frame. No persistent extra render target on small GPUs.
export function postcard({
  gl,
  scene,
  cam,
  progress,
  subject,
  contact,
  shadow,
  beacon,
  arrows,
  notify,
  updateRank,
  brief,
}) {
  const preview = $("postcard"),
    card = $("print"),
    save = $("saveImage");
  let objectURL;
  const android = location.hostname === "appassets.androidplatform.net";
  const close = () => preview.close();
  $("backToGame").onclick = close;
  $("albumMap").onclick = () => {
    close();
    $("locate").click();
    document.querySelector('[data-grup="ikon"]').click();
  };
  preview.addEventListener("close", () => {
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
    save.removeAttribute("href");
    card.width = card.height = 1;
  });
  save.hidden = android;
  $("androidShot").hidden = !android;

  return function capture(x, z, night, ride) {
    const stop = photoStop(x, z);
    const title = stop?.name || $("place").textContent;
    const hidden = [beacon, ...(!ride ? [subject, contact, shadow] : [])];
    const previous = hidden.map((m) => m.visible);
    try {
      for (const o of hidden) o.visible = false;
      arrows([]);
      gl.render(scene, cam);
      const src = gl.domElement;
      const scale = Math.min(1, 1920 / Math.max(src.width, src.height));
      const w = (card.width = Math.round(src.width * scale)),
        h = (card.height = Math.round(src.height * scale));
      const c = card.getContext("2d");
      c.drawImage(src, 0, 0, w, h);
      const u = Math.min(w / 760, h / 420);
      const shade = c.createLinearGradient(0, h - 122 * u, 0, h);
      shade.addColorStop(0, "#07141600");
      shade.addColorStop(1, "#041115ee");
      c.fillStyle = shade;
      c.fillRect(0, h - 122 * u, w, 122 * u);
      c.fillStyle = "#f9d48c";
      c.font = "bold " + 12 * u + "px sans-serif";
      c.fillText(
        "L I N T A S    J A W A    /    " + (night ? "MALAM" : "SIANG"),
        23 * u,
        h - 54 * u,
        w * 0.8,
      );
      c.fillStyle = "#fff5df";
      c.font = "bold " + 32 * u + "px Georgia,serif";
      c.fillText(title, 22 * u, h - 21 * u, w * 0.68);
      c.textAlign = "right";
      c.font = 11 * u + "px sans-serif";
      c.fillText(
        "© OpenStreetMap contributors · SRTM",
        w - 19 * u,
        h - 20 * u,
        w * 0.28,
      );
      card.ariaLabel = "Foto dalam game di " + title;
      if (!android) {
        save.download =
          "Lintas-Jawa-" + title.replace(/[^a-zA-Z0-9]+/g, "-") + ".jpg";
        save.hidden = true;
        card.toBlob(
          (blob) => {
            if (!blob || !preview.open || preview.dataset.frame !== frame)
              return;
            objectURL = URL.createObjectURL(blob);
            save.href = objectURL;
            save.hidden = false;
          },
          "image/jpeg",
          0.94,
        );
      }
      const frame = String(performance.now());
      preview.dataset.frame = frame;
      const added = stop && progress.stamp(stop.name);
      if (added) updateRank();
      $("stampCount").textContent =
        progress.stamps + " / " + photoStops.length + " cap";
      $("stampTitle").textContent = added
        ? progress.stamps === photoStops.length
          ? "Paspor lengkap! +1 XP"
          : "Cap baru  ·  +1 XP"
        : stop
          ? "Sudah dicap"
          : "Foto bebas";
      $("stampInfo").textContent = stop
        ? stop.name
        : "Dekati titik Ikon kota hingga 12 m untuk mendapat cap.";
      const feedback = brief(stop, night);
      if (feedback) $("stampInfo").textContent = feedback;
      preview.showModal();
    } catch {
      notify("Foto gagal diambil. Coba lagi dalam mode Ringan.");
    } finally {
      hidden.forEach((m, i) => (m.visible = previous[i]));
    }
  };
}
