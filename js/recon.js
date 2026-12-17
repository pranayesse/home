// Only the homepage sends a record. No page, referrer, location or session data.
(() => {
    const ua = navigator.userAgent;
    const browser =
      /Edg\//.test(ua) ? 'Edge' :
      /OPR\//.test(ua) ? 'Opera' :
      /Firefox\//.test(ua) ? 'Firefox' :
      /Chrome\//.test(ua) ? 'Chrome' :
      /Safari\//.test(ua) ? 'Safari' : 'unknown agent';
    const os =
      /Windows/.test(ua) ? 'Windows' :
      /Android/.test(ua) ? 'Android' :
      /iPhone|iPad|iPod/.test(ua) ? 'iOS' :
      /Mac OS X/.test(ua) ? 'macOS' :
      /Linux/.test(ua) ? 'Linux' : 'unknown OS';

    const RECON_LOG_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxmb7_JlIxvw-FDDItAr9qobGNaxbKuseIxYVG4CG_Huz4ag_9rVRQ33U1e0488EBld5g/exec';
    const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      ? 'Tablet' : /Mobile|iPhone|iPod/i.test(ua) ? 'Phone' : 'Desktop';
    const blocked = navigator.globalPrivacyControl || navigator.doNotTrack === '1';
    const details = {browser, os, device};
    const line = document.getElementById('recon-line');
    if (line) {
      line.textContent = [browser, os, device].join(' · ');
      if (blocked || !RECON_LOG_ENDPOINT) {
        document.getElementById('ip-notice').textContent = 'Homepage logging is off for this visit.';
        return;
      }
      const send = ip => fetch(RECON_LOG_ENDPOINT, {
        method:'POST', mode:'no-cors', keepalive:true, referrerPolicy:'no-referrer',
        credentials:'omit', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({ip,...details})
      }).catch(() => {});
      fetch('https://api.ipify.org?format=json', {
        referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(4500)
      }).then(r => r.ok ? r.json() : null).catch(() => null)
        .then(data => send(/^[a-f0-9:.]{2,45}$/i.test(data?.ip || '') ? data.ip : null));
    } else {
      for (const [id,value] of Object.entries(details)) document.getElementById(id).textContent = value;
      document.getElementById('logging').textContent = blocked
        ? 'Your browser’s privacy signal disables homepage logging.'
        : 'On each homepage visit, I log your public IP, the three device details above and the time. This page only displays your details locally.';
    }
})();
