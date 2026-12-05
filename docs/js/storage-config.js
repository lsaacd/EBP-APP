// Stream recordings from Cloudflare R2 on live/preview domains and from /audio/ on localhost.
// scripts/preview-web.js automatically falls back to R2 if local docs/audio/ was skipped in a sparse clone.
(() => {
  const host = typeof location !== 'undefined' ? location.hostname : '';
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  window.EBP_AUDIO_BASE_URL = isLocal ? '/audio/' : 'https://audio.himnarioebp.com/';
})();
