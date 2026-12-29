// Roda antes da tela aparecer, para não piscar no tema errado.
;(function () {
  var t = null
  try { t = localStorage.getItem('365-tema') } catch (e) {}
  if (t !== 'dark' && t !== 'light') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#0e1211' : '#f1f3ef'
})()
