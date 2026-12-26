// src/core/store.js — progresso salvo no navegador (localStorage)

const Store = (() => {
  const KEY = 'anaAdventure_v1'

  const defaults = () => ({
    muted: false,
    recifeDone: false,
    maceioDone: false,
    maceioBest: 0,
    brasilia: {
      started: false,
      symbols: [false, false, false],
      npcs: [false, false, false, false],
      finished: false
    }
  })

  let data = defaults()

  function load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      const base = defaults()
      data = {
        ...base,
        ...parsed,
        brasilia: { ...base.brasilia, ...(parsed.brasilia || {}) }
      }
      while (data.brasilia.symbols.length < 3) data.brasilia.symbols.push(false)
      while (data.brasilia.npcs.length < 4) data.brasilia.npcs.push(false)
    } catch (e) {
      data = defaults()
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)) } catch (e) {}
  }

  function reset() {
    const muted = data.muted
    data = defaults()
    data.muted = muted
    save()
  }

  load()

  return {
    get data() { return data },
    save,
    reset,
    hasProgress: () => data.recifeDone || data.maceioDone || data.brasilia.started,
    nextScene() {
      if (!data.recifeDone) return 'recife'
      if (!data.maceioDone) return 'maceio'
      if (!data.brasilia.finished) return 'brasilia'
      return 'finale'
    }
  }
})()
