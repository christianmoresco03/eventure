/* Minimal line icon set (24px grid, 1.8 stroke, round caps). */
(function (EV) {
  'use strict';
  const P = {
    home: '<path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.6v-5.6H9.6V20H5a1 1 0 0 1-1-1z"/>',
    explore: '<circle cx="12" cy="12" r="8.5"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    create: '<rect x="3.5" y="3.5" width="17" height="17" rx="5.5"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
    plans: '<rect x="3.5" y="5" width="17" height="15" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.6 20c1.2-3.6 4-5.5 7.4-5.5s6.2 1.9 7.4 5.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    sliders: '<path d="M4 7h9.5M18.5 7H20M4 17h3.5M12.5 17H20"/><circle cx="16" cy="7" r="2.3"/><circle cx="10" cy="17" r="2.3"/>',
    pin: '<path d="M12 21s-6.6-5.6-6.6-11a6.6 6.6 0 0 1 13.2 0c0 5.4-6.6 11-6.6 11z"/><circle cx="12" cy="10" r="2.4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.6V12l2.9 1.9"/>',
    users: '<circle cx="9" cy="8.6" r="3.3"/><path d="M3 19.5c.8-3 3.1-4.8 6-4.8s5.2 1.8 6 4.8"/><path d="M15.6 5.6a3.2 3.2 0 0 1 0 6M17.6 14.9c1.7.5 3 1.9 3.4 4.6"/>',
    chat: '<path d="M20 11.8a7.6 7.6 0 0 1-11.2 6.7L4 20l1.4-4.5A7.6 7.6 0 1 1 20 11.8z"/>',
    back: '<path d="M14.5 5 7.5 12l7 7"/>',
    chevron: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    check: '<path d="m5 12.6 4.4 4.4L19 7.4"/>',
    send: '<path d="M4.5 11.6 19.5 4.5l-5.6 15-2.6-6.3z"/><path d="m11.3 13.2 8.2-8.7"/>',
    camera: '<path d="M4 8.6A1.6 1.6 0 0 1 5.6 7h2.1l1.5-2.2h5.6L16.3 7h2.1A1.6 1.6 0 0 1 20 8.6V18a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18z"/><circle cx="12" cy="13" r="3.4"/>',
    edit: '<path d="M4.5 19.5h3.8L19 8.8l-3.8-3.8L4.5 15.7z"/><path d="m13.4 6.8 3.8 3.8"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5"/>',
    logout: '<path d="M14 4h3.8A2.2 2.2 0 0 1 20 6.2v11.6a2.2 2.2 0 0 1-2.2 2.2H14"/><path d="m10 16-4-4 4-4M6 12h10"/>',
    refresh: '<path d="M19.6 10.4A7.8 7.8 0 0 0 5.4 7M4.4 13.6A7.8 7.8 0 0 0 18.6 17"/><path d="M5 3.2V7h3.8M19 20.8V17h-3.8"/>',
    heart: '<path d="M12 19.6S4.4 15 4.4 9.6A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.6 2.4c0 5.4-7.6 10-7.6 10z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.8"/><path d="m4.2 7.3 7.8 5.9 7.8-5.9"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.4 3.8 3.3 3-2.4 4.2 3.5"/>',
    flag: '<path d="M5.5 20.5V4M5.5 4.5h11l-2.2 4 2.2 4h-11"/>',
    trash: '<path d="M5 7h14M9.5 7V5h5v2M7 7l1 13h8l1-13"/>',
    minus: '<path d="M6 12h12"/>',
    plus: '<path d="M12 6v12M6 12h12"/>',
    shield: '<path d="M12 3.6 18.8 6v5.6c0 4.2-2.9 7.6-6.8 8.8-3.9-1.2-6.8-4.6-6.8-8.8V6z"/><path d="m9.2 12 2 2 3.8-3.8"/>',
    bell: '<path d="M6.4 16.5V11a5.6 5.6 0 0 1 11.2 0v5.5l1.4 1.8H5z"/><path d="M10 20.4a2.2 2.2 0 0 0 4 0"/>',
    spark: '<path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5z"/>',
    share: '<path d="M12 14.5V4M8 7.5 12 3.5l4 4"/><path d="M8.5 10.5H7A2.5 2.5 0 0 0 4.5 13v5A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5v-5A2.5 2.5 0 0 0 17 10.5h-1.5"/>',
    dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    ticket: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v11" stroke-dasharray="1.6 2"/>',
  };

  function icon(name, cls = '') {
    return `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  }

  /* Logo mark (pin + two overlapping circles). `variant`: 'color' | 'mono-light' */
  function logoMark(size = 28, variant = 'color') {
    const pin = variant === 'mono-light' ? '#FFFFFF' : '#FF6B35';
    const circles = variant === 'mono-light' ? '#FF6B35' : '#FFFFFF';
    return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <path fill="${pin}" d="M32 6C20.4 6 11.5 14.9 11.5 26.3c0 14.4 16.6 28.2 19.3 30.4a1.9 1.9 0 0 0 2.4 0c2.7-2.2 19.3-16 19.3-30.4C52.5 14.9 43.6 6 32 6Z"/>
      <circle cx="27" cy="26" r="8" fill="${circles}"/><circle cx="37" cy="26" r="8" fill="${circles}"/>
      <path fill="#181818" d="M32 19.76A8 8 0 0 1 32 32.24A8 8 0 0 1 32 19.76Z"/></svg>`;
  }

  const logo = (size = 28) => `<span class="logo">${logoMark(size)}<span class="logo__word">eventure</span></span>`;

  const google = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.2z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z"/></svg>';

  EV.icons = { icon, logoMark, logo, google };
})(window.EV = window.EV || {});
