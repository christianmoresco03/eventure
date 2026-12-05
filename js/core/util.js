/* Shared helpers. Everything hangs off the global EV namespace so the app runs from file:// without a bundler. */
(function (EV) {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);

  const uid = (prefix = 'id') =>
    `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

  const DAY = 864e5;

  function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

  /** ISO timestamp `offset` days from today at "HH:MM". */
  function atDay(offset, hhmm) {
    const d = startOfDay(new Date());
    d.setDate(d.getDate() + offset);
    const [h, m] = hhmm.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  }

  /** ISO timestamp for the next given weekday (0 = Sunday) at least `minOffset` days away. */
  function nextWeekday(weekday, hhmm, minOffset = 1) {
    const today = startOfDay(new Date());
    for (let off = minOffset; off < minOffset + 7; off++) {
      const t = new Date(today); t.setDate(t.getDate() + off);
      if (t.getDay() === weekday) return atDay(off, hhmm);
    }
    return atDay(minOffset, hhmm);
  }

  function dayDiff(iso) {
    return Math.round((startOfDay(iso) - startOfDay(new Date())) / DAY);
  }

  const fmt = {
    dayNum: (iso) => new Date(iso).getDate(),
    month: (iso) => new Date(iso).toLocaleDateString('en-GB', { month: 'short' }),
    weekday: (iso) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short' }),
    time: (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    relDay(iso) {
      const diff = dayDiff(iso);
      if (diff === 0) return 'Today';
      if (diff === 1) return 'Tomorrow';
      if (diff === -1) return 'Yesterday';
      if (diff > 1 && diff < 7) return new Date(iso).toLocaleDateString('en-GB', { weekday: 'long' });
      return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    },
    when: (iso) => `${fmt.relDay(iso)}, ${fmt.time(iso)}`,
    ago(iso) {
      const s = Math.round((Date.now() - new Date(iso)) / 1000);
      if (s < 45) return 'now';
      if (s < 3600) return `${Math.round(s / 60)}m`;
      if (s < 86400) return `${Math.round(s / 3600)}h`;
      return `${Math.round(s / 86400)}d`;
    },
    chatTime(iso) {
      return dayDiff(iso) === 0 ? fmt.time(iso) : `${fmt.relDay(iso)} ${fmt.time(iso)}`;
    },
  };

  /** Date and time parts for <input type="date"> / <input type="time">. */
  function toInputParts(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
  }

  function fromInputParts(date, time) {
    if (!date || !time) return null;
    const [y, mo, d] = date.split('-').map(Number);
    const [h, mi] = time.split(':').map(Number);
    const out = new Date(y, mo - 1, d, h, mi, 0, 0);
    return isNaN(out) ? null : out.toISOString();
  }

  const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Downscale an uploaded image to a JPEG data URL so it fits in localStorage. */
  function compressImage(file, max = 1000, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('Choose an image file (JPG, PNG or WebP).'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('That image could not be read. Try another one.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('That image could not be read. Try another one.'));
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

  EV.screens = EV.screens || {}; // screen registry, filled by js/screens/*.js
  EV.util = { esc, uid, DAY, atDay, nextWeekday, dayDiff, fmt, toInputParts, fromInputParts, debounce, clamp, delay, compressImage, pick, plural };
})(window.EV = window.EV || {});
