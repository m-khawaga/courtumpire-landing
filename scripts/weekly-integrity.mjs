import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const requireMatch = (actual, expected, label) => {
  // Never interpolate environment variables, binding values or a remote response.
  if (!isDeepStrictEqual(actual, expected)) throw Error('Review required: '+label);
};

export function manifestFor({shell,assets,staticSitemap,analytics}) {
  const sources = {
    shell: 'weekly/index.html', staticSitemap: 'sitemap.xml', analytics: 'analytics.js'
  };
  const manifest = {};
  for (const [key, {body, type}] of Object.entries({
    ...assets, shell:{body:shell,type:'text/html'},
    staticSitemap:{body:staticSitemap,type:'application/xml'},
    analytics:{body:analytics,type:'text/javascript'}
  }).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)) {
    const source = sources[key] ?? (key==='/weekly/privacy/' ? 'weekly/privacy/index.html' : key.slice(1));
    manifest[key] = {source, type, bytes:Buffer.byteLength(body), sha256:sha(body),
      normalized:sha(body.replaceAll('\r\n','\n'))};
  }
  return manifest;
}

export function compareAssets(manifest, lock) {
  const diff = Object.keys(manifest).filter(key => manifest[key].normalized !== lock.liveAssets[key]).sort();
  requireMatch(Object.keys(manifest).sort(), Object.keys(lock.liveAssets).sort(), 'asset inventory');
  for (const key of Object.keys(manifest)) {
    requireMatch(manifest[key],lock.candidate[key],'unreviewed asset '+key);
  }
  requireMatch(diff, lock.allowedChanges, 'asset change scope');
  return diff;
}

export function verifySnapshot(observation, lock, now=Date.now()) {
  const {observedAt,...snapshot} = observation;
  const age=now-Date.parse(observedAt);
  if (!Number.isFinite(age) || age < -30000 || age > 5*60*1000) throw Error('Missing or stale live snapshot');
  const rollback = snapshot.rollback;
  if (!rollback || !snapshot.deployment || !snapshot.moduleHash || !snapshot.bindings ||
      snapshot.latest!==rollback || !['true','false'].includes(snapshot.writes)) {
    throw Error('No verified single-version rollback');
  }
  requireMatch(snapshot.allocation,[{version_id:rollback,percentage:100}],'traffic allocation');
  for (const key of Object.keys(lock.production)) {
    requireMatch(snapshot[key],lock.production[key],'production '+key);
  }
  requireMatch(snapshot,lock.production,'unknown production metadata');
}

export function verifyConfig(config, routePlan, lock) {
  if (Object.hasOwn(config.vars,'PUBLISHING_WRITES_OPEN') || config.keep_vars!==true) {
    throw Error('Publishing writes must stay under live operational control');
  }
  const prod=lock.production;
  requireMatch(config.vars.DIRECT_PUBLISHING,'true','direct publishing');
  requireMatch(config.main,'src/public-entry.mjs','public entry point');
  requireMatch(config.limits,prod.runtime.limits,'CPU limit');
  requireMatch(config.compatibility_date,prod.runtime.compatibility_date,'compatibility date');
  requireMatch(config.compatibility_flags,prod.runtime.compatibility_flags,'compatibility flags');
  requireMatch([...config.triggers.crons].sort(),prod.crons,'retention schedules');
  const bypass=routePlan.bypassRoutes.map(r=>[r.pattern,r.script??'bypass']);
  const worker=config.routes.filter(r=>!r.custom_domain).map(r=>[r.pattern,config.name]);
  requireMatch([...bypass,...worker].sort(),prod.routes,'zone route plan');
  requireMatch(config.routes.filter(r=>r.custom_domain).map(r=>[r.pattern,config.name]),
    prod.domains.filter(d=>d[1]===config.name),'custom domains');
  requireMatch(sha(JSON.stringify(config)),lock.configHash,'configuration or binding drift');
  requireMatch(sha(JSON.stringify(routePlan)),lock.routeHash,'route plan drift');
}

export function verifyBundle(bytes,lock) {
  requireMatch(sha(bytes),lock.candidateModule,'compiled module or backend drift');
}
