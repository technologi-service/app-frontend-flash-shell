// app/page.tsx — consumer panel entry point
// Route Groups don't add URL segments, so (consumer)/page.tsx also renders at "/".
// This root page re-exports the consumer page to avoid ambiguity and ensure
// the consumer layout wraps the root route properly.
export { default } from './(consumer)/page'
