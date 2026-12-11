import {
  Virtualizer,
  defaultRangeExtractor,
  elementScroll,
  observeElementOffset,
  observeElementRect,
} from '@tanstack/virtual-core'

export { createMarkdownSanitizer } from './markdown-html.js'
export { defaultRangeExtractor }

// Hermes provides React, while Virtual Core is independent of a renderer.
// Follow the lifecycle used by TanStack's React adapter with host React hooks.
export function useVirtualizer(options, useState, useLayoutEffect) {
  const [, setRevision] = useState(0)
  const [virtualizer] = useState(() => new Virtualizer({
    observeElementRect, observeElementOffset, scrollToFn: elementScroll, ...options,
  }))
  virtualizer.setOptions({
    observeElementRect, observeElementOffset, scrollToFn: elementScroll, ...options,
    onChange(instance, sync) {
      setRevision(previous => previous + 1)
      options.onChange?.(instance, sync)
    },
  })
  useLayoutEffect(() => virtualizer._didMount(), [virtualizer])
  useLayoutEffect(() => { virtualizer._willUpdate() })
  return virtualizer
}
