/* Service worker do sistema de gestão.
   Estratégia: rede primeiro, cache só como reserva offline.
   Assim versão nova subida no GitHub entra na hora, sem prender cache velho.
   Nunca cacheia Supabase, Google ou qualquer chamada fora do próprio site. */
var CACHE = 'gestao-nl-v40'; /* contrato documento 1 · modelos configurações 1 · excluir proposta contrato 1 · capa inicial 2 · capa inicial 3 */
var SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'config.js', 'obra.js', 'vendor/supabase.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'js/core.js','js/inicio.js','js/clientes.js','js/projetos.js','js/agenda.js','js/equipe-horas.js',
  'js/orcamentos.js','js/conversas.js','js/financeiro.js','js/padroes.js','js/pessoal-config.js',
  'js/administracao.js','js/freelas.js','js/cloud-horas.js','js/formularios.js','js/geral.js',
  'js/etapa6.js','js/integracoes.js','js/briefing.js','js/escopo.js','js/convite.js','js/du.js','js/crm.js','js/contas-esc.js','js/analise3.js','js/init.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return; // Supabase/Google: rede direta, sem cache
  e.respondWith(
    /* Navegação sempre busca a versão nova sem cache HTTP: link de convite
       não pode abrir numa casca antiga guardada no aparelho. */
    fetch(e.request, e.request.mode === 'navigate' ? { cache: 'no-store' } : undefined).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (m) {
        return m || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error());
      });
    })
  );
});
