import '@testing-library/jest-dom/vitest'

// jsdom doesn't implement scrolling (server-side tests run without a DOM at all)
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = function scrollIntoView() {}
}
