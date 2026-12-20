// Read-only Cloudflare connector expression. Run against the approved account.
// Return counts and digests only. Never return bindings, credentials or script source.
export default async () => {
  const root = '/accounts/' + accountId;
  const path = root + '/workers/scripts/courtumpire-weekly';
  const get = async (path, query) => {
    const response = await cloudflare.request({method:'GET', path, query});
    if (response.result_info?.total_pages > 1 && path.endsWith('/domains')) throw Error('Incomplete domains');
    return response.result;
  };
  const hash = async bytes => Array.from(new Uint8Array(
    await crypto.subtle.digest('SHA-256', typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes)
  ), b => b.toString(16).padStart(2, '0')).join('');
  const zone = (await get('/zones', {name:'courtumpire.com'})).find(z => z.account.id === accountId && z.status === 'active');
  if (!zone) throw Error('Wrong zone or account');
  const current = async () => (await get(path+'/deployments')).deployments[0];
  const deployment = await current();
  const version = deployment.versions[0].version_id;
  const {resources} = await get(path+'/versions/'+version);
  const settings = await get(path+'/settings');
  const digest = bindings => hash(JSON.stringify(bindings.map(b => [
    b.type, b.name, b.type === 'plain_text' ? b.text : b.type === 'd1' ? b.database_id || b.id : null
  ]).sort()));
  const bindings = await digest(resources.bindings);
  if (bindings !== await digest(settings.bindings)) throw Error('Settings changed since deployment');
  // The unversioned content endpoint can return a staged upload while the previous version serves.
  const active = await get(root+'/workers/workers/courtumpire-weekly/versions/'+version, {include:'modules'});
  const [entry] = active.modules;
  if (active.id !== version || active.main_module !== 'public-entry.js' || active.modules.length !== 1 ||
      entry.name !== active.main_module || entry.content_type !== 'application/javascript+module' ||
      !entry.content_base64) throw Error('Unexpected active version or module layout');
  if (bindings !== await digest(active.bindings)) throw Error('Active version bindings differ');
  const moduleHash = await hash(Uint8Array.from(atob(entry.content_base64), c => c.charCodeAt(0)));
  const routes = (await get('/zones/'+zone.id+'/workers/routes')).map(x=>[x.pattern,x.script||'bypass']).sort();
  const domains = (await get(root+'/workers/domains')).filter(x=>x.zone_id===zone.id).map(x=>[x.hostname,x.service]).sort();
  const crons = (await get(path+'/schedules')).schedules.map(s=>s.cron).sort();
  const sub = await get(path+'/subdomain');
  const latest = (await get(path+'/versions')).items[0].id;
  if (deployment.id !== (await current()).id) throw Error('Deployment changed during observation');
  return {
    observedAt: new Date().toISOString(), deployment:deployment.id, allocation:deployment.versions, latest,
    rollback:version, moduleHash, bindings, count:resources.bindings.length,
    writes:resources.bindings.find(b=>b.name==='PUBLISHING_WRITES_OPEN')?.text,
    direct:resources.bindings.find(b=>b.name==='DIRECT_PUBLISHING')?.text,
    runtime:resources.script_runtime, handlers:resources.script.handlers.sort(), crons, routes, domains,
    workersDev:sub.enabled, previews:sub.previews_enabled
  };
}
