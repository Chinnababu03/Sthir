(function () {
  try {
    var pref = localStorage.getItem('sthir:appearance') || 'auto';
    var prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = pref === 'dark' || (pref !== 'light' && prefersDark);
    var root = document.documentElement;
    var themeColor = isDark ? '#0a0d16' : '#e8ecf4';
    var accent = localStorage.getItem('sthir:accent');
    var wallpaper = localStorage.getItem('sthir:wallpaper');
    root.setAttribute('data-theme', isDark ? 'twilight' : 'pearl');
    root.setAttribute('data-sky', isDark ? 'dusk' : 'midday');
    if (accent) root.setAttribute('data-accent', accent);
    if (wallpaper) root.setAttribute('data-wallpaper', wallpaper);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColor);
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
})();
