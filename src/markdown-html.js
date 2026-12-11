import createDOMPurify from 'dompurify'

const htmlPolicy = {
  ALLOWED_TAGS: [
    'a', 'aside', 'blockquote', 'br', 'code', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
    'img', 'input', 'li', 'ol', 'p', 'pre', 'span', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
  ],
  ALLOWED_ATTR: [
    'alt', 'aria-hidden', 'checked', 'class', 'contenteditable', 'decoding', 'disabled', 'height',
    'href', 'loading', 'referrerpolicy', 'rel', 'src', 'start', 'target', 'title', 'type', 'width',
    'data-callout', 'data-link-kind', 'data-local-path', 'data-markdown-href', 'data-markdown-src',
    'data-outline-index', 'data-tag', 'data-task', 'data-vault-root', 'data-wiki-embed', 'data-wikilink',
  ],
  ALLOW_DATA_ATTR: false,
  // These fields carry original Markdown targets. Navigation and image loading
  // validate them independently before treating them as URLs or file paths.
  ADD_URI_SAFE_ATTR: ['data-local-path', 'data-markdown-href', 'data-markdown-src', 'data-vault-root', 'data-wikilink'],
  TRUSTED_TYPES_POLICY: null,
}
const fragmentPolicy = { ...htmlPolicy, RETURN_DOM_FRAGMENT: true }

export function createMarkdownSanitizer(canLoadRemoteImages) {
  let sanitizer
  function getSanitizer(window) {
    if (!sanitizer) {
      sanitizer = createDOMPurify(window)
      sanitizer.addHook('uponSanitizeAttribute', function(node, attribute) {
        if (attribute.attrName !== 'src') return
        const source = attribute.attrValue
        const inlinedRaster = /^data:image\/(?:png|jpeg|gif|webp|bmp|avif);base64,/i.test(source)
        const allowedRemote = canLoadRemoteImages() && /^(?:https?:|\/\/)/i.test(source)
        attribute.keepAttr = node.nodeName === 'IMG' && (inlinedRaster || allowedRemote)
      })
    }
    return sanitizer
  }
  return {
    html: (window, value) => getSanitizer(window).sanitize(value, htmlPolicy),
    fragment: (window, value) => getSanitizer(window).sanitize(value, fragmentPolicy),
  }
}
