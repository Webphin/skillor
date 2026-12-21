/**
 * Track the section crossing the reading line beneath the sticky header.
 * Use actual document positions (not the last clicked URL fragment), so manual
 * scrolling, deep links, smooth anchor movement and browser history agree.
 */
export function useSectionProgress(getIds: () => readonly string[]) {
  const current = ref(getIds()[0] ?? '')
  let mounted = false
  let tracking = false
  let frame = 0
  let observer: ResizeObserver | undefined

  function update() {
    frame = 0
    const root = document.documentElement
    const headerBottom = document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? 0
    const scrollPadding = Number.parseFloat(getComputedStyle(root).scrollPaddingBlockStart) || 0
    const atBottom = window.scrollY > 0 && root.scrollHeight - window.innerHeight - window.scrollY <= 2
    const readingLine = Math.min(
      window.innerHeight - 16,
      atBottom ? window.innerHeight - 24 : Math.max(headerBottom + 40, scrollPadding + 24),
    )

    let first = ''
    let active = ''
    for (const id of getIds()) {
      const heading = document.getElementById(id)
      if (!heading || !heading.getClientRects().length) continue
      if (!first) first = id
      if (heading.getBoundingClientRect().top <= readingLine) active = id
    }
    current.value = active || first
  }

  function schedule() {
    if (tracking && !frame) frame = requestAnimationFrame(update)
  }

  function stop() {
    if (!tracking) return
    tracking = false
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('hashchange', schedule)
    window.removeEventListener('pageshow', schedule)
    observer?.disconnect()
    observer = undefined
    cancelAnimationFrame(frame)
    frame = 0
  }

  function sync() {
    if (!mounted) return
    if (!getIds().length) {
      stop()
      current.value = ''
      return
    }
    if (!tracking) {
      tracking = true
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule, { passive: true })
      window.addEventListener('hashchange', schedule)
      window.addEventListener('pageshow', schedule)
      // Deferred catalogue data, font loading and images can move headings.
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(schedule)
        const main = document.querySelector('main')
        const header = document.querySelector('.app-header')
        if (main) observer.observe(main)
        if (header) observer.observe(header)
      }
      void document.fonts?.ready.then(schedule)
    }
    schedule()
  }

  watch(getIds, sync, { flush: 'post' })
  onMounted(() => {
    mounted = true
    sync()
  })
  onBeforeUnmount(() => {
    mounted = false
    stop()
  })

  return current
}
