// Keep local previews and privacy opt-outs free of analytics requests.
if (location.origin === 'https://hao1937.github.io' &&
    !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
  const tracker = document.createElement('script')
  tracker.src = 'https://cloud.umami.is/script.js'
  tracker.dataset.websiteId = 'ba0def25-4a7c-49bf-8513-e16fdab6c9f0'
  tracker.dataset.autoTrack = 'false'
  tracker.dataset.doNotTrack = 'true'
  tracker.referrerPolicy = 'no-referrer'

  // Only send the canonical page, short campaign labels and the referring origin.
  const page = new URL(document.querySelector('link[rel="canonical"]').href)
  const params = new URLSearchParams(location.search)
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = params.get(key)
    if (value && /^[a-z0-9_-]{1,48}$/i.test(value)) page.searchParams.set(key, value)
  }
  const source = /^https?:\/\//i.test(document.referrer) ? new URL(document.referrer).origin : ''
  const referrer = source === location.origin ? '' : source

  tracker.onload = () => {
    const track = name => window.umami?.track(props => ({...props, url: page.href, referrer, name}))
    track()
    document.querySelector('a[href="Yuhao-Wang-CV.pdf"]')?.addEventListener('click', () => track('cv_open'))
  }
  document.head.append(tracker)
}
