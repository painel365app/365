// Guarda o aplicativo no aparelho para ele abrir sem internet.
// Aqui ficam só os arquivos públicos do app. Metas, registros e senhas nunca passam por este arquivo.
const VERSAO = '8304c4f59288'
const ARQUIVOS = {"./apple-touch-icon.png":"39ca8c07f57a43c650053470851f2017f8cb91a5d6aec2a39234bc501e62252f","./assets/hanken-grotesk-cyrillic-ext-wght-normal-D2edcKhE.woff2":"fae6ad976c5fedef4032c447e6531b4ab6eaff6f27a9331f139b24012bfbb1fd","./assets/hanken-grotesk-extra-wght-normal-BG6FhH5l.woff2":"b2443dc56971858742d8a0e4afc1ad04f5b3a5653dadedfcdc424a1504e5e69f","./assets/hanken-grotesk-latin-ext-wght-normal-dVlIs5W7.woff2":"19b66dd5a7d0e60afe2dd881d5267d3d718f4ec68adfb0dfc1962d34c0231fec","./assets/hanken-grotesk-latin-wght-normal-BBq6WAQ2.woff2":"d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85","./assets/hanken-grotesk-vietnamese-wght-normal-pcuEjCY6.woff2":"e53f8f2cee8c2d88b16aaed6e8724c181c399ac15a8a3056eea87ba36c46cc75","./assets/index-BHPiLqbT.js":"0c66e2e1a2cbb397cc95536a46f477d154d3cba458e61818153c1d4e19733df7","./assets/index-DBMONKdr.css":"0ac5778b946866fc1cb51b17640702cf27fd0c60f572ca43d25dddb421199bb8","./icone-192.png":"5eb1bcbde59a4484aa9a7e1245ae40759282aecc54dc4696cd383e4b2766adb7","./icone-512.png":"3498a9b995e103facf269ce15ffe3bf17659d6037e246b599f5f87f388d8dfd2","./icone-mascara-512.png":"a7b080bef17583a0d478f0ff1e91f52868adb075302eae97c3209031a14e032c","./":"026a8d83872fa569c7ddcc5e80e47dfdab9b382c7763e6a19b00256af0c629a0","./manifest.webmanifest":"5915e869a8d7ce1faba64d259ea6d0aabb3a16d20ea4be999d337080413db344","./tema.js":"87bbaae4bdf8051a46e229999d20cc878fce7dd6e90cddfa912467bb7e6f81c3"} // endereço: impressão digital (SHA-256)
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
