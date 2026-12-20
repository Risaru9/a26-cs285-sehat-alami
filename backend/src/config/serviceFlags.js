// Master off-switch keeps web-only staging safely disabled. When ON, AE and
// DS can be staged independently. Unset sub-flags preserve legacy behavior.
function value(env, name, fallback) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (raw !== 'true' && raw !== 'false') {
    throw new Error(`${name} must be true or false`);
  }
  return raw === 'true';
}

export function getServiceFlags(env = process.env) {
  const master = value(env, 'AI_SERVICES_ENABLED', true);
  const ae = value(env, 'AE_SERVICE_ENABLED', true);
  const ds = value(env, 'DS_SERVICE_ENABLED', true);
  return { ae: master && ae, ds: master && ds };
}

export function validateServiceConfig(env = process.env) {
  const enabled = getServiceFlags(env);
  const services = [];
  if (enabled.ae) services.push(['AI_SERVICE_URL', 'AI_SERVICE_API_KEY']);
  if (enabled.ds) services.push(['PREDICTION_SERVICE_URL', 'PREDICTION_API_KEY']);

  for (const [urlKey, key] of services) {
    let url;
    try { url = new URL(env[urlKey]); }
    catch { throw new Error(`${urlKey} wajib berupa URL layanan internal.`); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error(`${urlKey} wajib berupa origin HTTP(S) layanan internal tanpa kredensial.`);
    }
    if (!/^[\x21-\x7e]{32,}$/.test(env[key] || '') || env[key] === env.JWT_SECRET) {
      throw new Error(`${key} wajib berisi kunci unik, minimal 32 karakter ASCII tanpa spasi.`);
    }
  }

  if (enabled.ae && enabled.ds && env.AI_SERVICE_API_KEY === env.PREDICTION_API_KEY) {
    throw new Error('Layanan AE dan DS memerlukan kunci yang berbeda.');
  }
  if (enabled.ds && env.PREDICTION_API_ENDPOINT !== '/predict/return-30d') {
    throw new Error('PREDICTION_API_ENDPOINT harus /predict/return-30d.');
  }
  return enabled;
}
