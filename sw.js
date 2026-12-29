// Guarda o aplicativo no aparelho para ele abrir sem internet.
// Aqui ficam só os arquivos públicos do app. Metas, registros e senhas nunca passam por este arquivo.
const VERSAO = 'd37068ca9a77'
const ARQUIVOS = {"./apple-touch-icon.png":"4fa60362bf5f4638fb0653be4a2c7d47653abc9ad81384dad5296d6376275146","./assets/hanken-grotesk-cyrillic-ext-wght-normal-D2edcKhE.woff2":"fae6ad976c5fedef4032c447e6531b4ab6eaff6f27a9331f139b24012bfbb1fd","./assets/hanken-grotesk-extra-wght-normal-BG6FhH5l.woff2":"b2443dc56971858742d8a0e4afc1ad04f5b3a5653dadedfcdc424a1504e5e69f","./assets/hanken-grotesk-latin-ext-wght-normal-dVlIs5W7.woff2":"19b66dd5a7d0e60afe2dd881d5267d3d718f4ec68adfb0dfc1962d34c0231fec","./assets/hanken-grotesk-latin-wght-normal-BBq6WAQ2.woff2":"d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85","./assets/hanken-grotesk-vietnamese-wght-normal-pcuEjCY6.woff2":"e53f8f2cee8c2d88b16aaed6e8724c181c399ac15a8a3056eea87ba36c46cc75","./assets/index-B49zMetM.js":"f15eb9bac92a3a156464579cc32502b0c9fb2177b681ed6344136c3644c8f51a","./assets/index-B6jfKayt.css":"037922c74dd4518c584c8dbb2057f556254a3d3a069e8f4e52958627d1e7ed9d","./icone-192.png":"2ea2f0298645c71ce347a4d91afcdeabdbe56f974fe7dd4c7cf2b033f80a1f0c","./icone-512.png":"b81582787657010526edb0023b50224f6c557c189d9f7dbb34986c33855a1a1a","./icone-mascara-512.png":"eea0e9c7174c8fcbe10b501b2d48484293912b30b563fc6b6eff11c4750f67b4","./":"85628bc4e026f46bf43728c5701072e0b4c101abb03b0af80a902f7e25426b6d","./manifest.webmanifest":"07b26669b9c56be401ca3d506057fa4f41d76c5c7d9fb8b2f6daf94ecb650773","./tema.js":"87bbaae4bdf8051a46e229999d20cc878fce7dd6e90cddfa912467bb7e6f81c3"} // endereço: impressão digital (SHA-256)
const PREFIXO = '365-app-'
const CAIXA = PREFIXO + VERSAO
const PAGINA = new URL('./', location.href).href
const conhecidos = new Set(Object.keys(ARQUIVOS).map((a) => new URL(a, location.href).href))

async function baixar(caixa, endereco, digital) {
  const r = await fetch(new Request(endereco, { cache: 'reload', credentials: 'omit' }))
  if (!r.ok) throw new Error('Arquivo indisponível: ' + endereco)
  const dados = await r.arrayBuffer()
  const resumo = [...new Uint8Array(await crypto.subtle.digest('SHA-256', dados))].map((b) => b.toString(16).padStart(2, '0')).join('')
  // Durante uma publicação, podem chegar arquivos de duas versões misturadas. Nesse caso, a versão atual continua valendo.
  if (resumo !== digital) throw new Error('Arquivo de outra versão: ' + endereco)
  await caixa.put(endereco, new Response(dados, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } }))
}

// A versão nova só vale quando todos os arquivos chegaram inteiros.
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const caixa = await caches.open(CAIXA)
      try {
        await Promise.all(Object.entries(ARQUIVOS).map(([a, digital]) => baixar(caixa, a, digital)))
      } catch (erro) {
        await caches.delete(CAIXA)
        throw erro
      }
    })(),
  ),
)

// Só apaga versões antigas do 365. O endereço pode ter outros sites da mesma conta.
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome.startsWith(PREFIXO) && nome !== CAIXA) await caches.delete(nome)
      await self.clients.claim()
    })(),
  ),
)

// A troca de versão espera a pessoa tocar em "Atualizar" ou fechar o app.
self.addEventListener('message', (e) => {
  if (e.data === 'atualizar') self.skipWaiting()
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  const endereco = request.mode === 'navigate' ? request.url.split(/[?#]/)[0] : request.url
  const alvo = request.mode === 'navigate' && (endereco === PAGINA || endereco === PAGINA + 'index.html') ? PAGINA : endereco
  // Qualquer outro pedido segue direto para a rede e nunca é guardado.
  if (!conhecidos.has(alvo)) return
  e.respondWith(caches.open(CAIXA).then((c) => c.match(alvo)).then((guardado) => guardado || fetch(request)))
})
