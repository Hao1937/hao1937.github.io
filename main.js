const portrait = document.querySelector('.portrait')
const toggle = portrait.querySelector('button')
const [front, back] = portrait.querySelectorAll('img')
toggle.addEventListener('click', () => {
  portrait.classList.toggle('formal')
  const label = toggle.title
  toggle.title = toggle.dataset.reverse
  toggle.dataset.reverse = label
  toggle.setAttribute('aria-label', toggle.title)
  for (const key of ['src', 'alt']) {
    const value = front.getAttribute(key)
    front.setAttribute(key, back.getAttribute(key))
    back.setAttribute(key, value)
  }
})

const viewer = document.querySelector('dialog')
const content = viewer.querySelector('.content')
const speed = viewer.querySelector('.playback-speed')
speed.addEventListener('change', () => {
  const video = content.querySelector('video')
  if (video) video.playbackRate = Number(speed.value)
})

// Red intervals in the 25 fps RoboClock video, excluding the first green frame.
const redIntervals = [[19, 99], [229, 274], [423, 466], [607, 648]]

function captionRUA(video) {
  content.append(document.querySelector('#rua-caption').content.cloneNode(true))
  const label = content.querySelector('.signal-action')
  const rate = content.querySelector('.clip-speed')
  const originalSpeed = rate.textContent
  let previous
  function paint(time) {
    const frame = Math.round(time * 25)
    const red = redIntervals.some(([start, end]) => start <= frame && frame < end)
    if (red === previous) return
    previous = red
    label.textContent = red ? label.dataset.stop : label.dataset.go
    label.classList.toggle('braking', red)
  }
  paint(0)
  video.addEventListener('ratechange', () => {
    rate.textContent = video.playbackRate === 1 ? originalSpeed
      : video.playbackRate + (document.documentElement.lang === 'en' ? '× playback' : '× 播放')
  })
  video.addEventListener('seeked', () => paint(video.currentTime))
  if (video.requestVideoFrameCallback) {
    const update = (_, frame) => {
      if (!video.isConnected) return
      paint(frame.mediaTime)
      video.requestVideoFrameCallback(update)
    }
    video.requestVideoFrameCallback(update)
  } else {
    video.addEventListener('timeupdate', () => paint(video.currentTime))
  }

  // Fullscreen video excludes the caption below the player.
  if (!window.VTTCue || !video.addTextTrack) return
  const track = video.addTextTrack('captions', 'RUA', document.documentElement.lang)
  track.mode = 'hidden'
  const note = content.querySelector('.replan').textContent
  video.addEventListener('loadedmetadata', () => {
    const times = [0, ...redIntervals.flat().map(frame => frame / 25), video.duration]
    for (let i = 0; i < times.length - 1; i++) {
      const action = i % 2 ? label.dataset.stop : label.dataset.go
      track.addCue(new VTTCue(times[i], times[i + 1], action + '\n' + note))
    }
  }, {once:true})
  const fullscreen = active => { track.mode = active ? 'showing' : 'hidden' }
  video.addEventListener('fullscreenchange', () => fullscreen(document.fullscreenElement === video))
  video.addEventListener('webkitbeginfullscreen', () => fullscreen(true))
  video.addEventListener('webkitendfullscreen', () => fullscreen(false))
}

function showDetections() {
  content.append(document.querySelector('#x3-view').content.cloneNode(true))
  const shots = content.querySelectorAll('.test-pic img')
  const choices = content.querySelectorAll('.x3-choice button')
  const select = index => {
    choices.forEach((choice, i) => {
      choice.setAttribute('aria-pressed', i === index)
      shots[i].setAttribute('aria-hidden', i !== index)
    })
  }
  choices.forEach((choice, i) => choice.addEventListener('click', () => select(i)))
  select(1)
}

function linkKeyframes(video, name) {
  content.append(document.getElementById(name).content.cloneNode(true))
  const frames = [...content.querySelectorAll('[data-jump]')]
  for (const frame of frames) {
    frame.addEventListener('click', () => {
      video.pause()
      video.currentTime = Number(frame.dataset.jump)
      mark()
    })
  }
  function mark() {
    const current = frames.filter(frame => Number(frame.dataset.jump) <= video.currentTime + 0.001).pop()
    for (const frame of frames) frame.setAttribute('aria-pressed', frame === current)
  }
  video.addEventListener('timeupdate', mark)
  mark()
}

function showSamples() {
  content.append(document.querySelector('#sprite-samples').content.cloneNode(true))
  const strip = content.querySelector('.sample-strip')
  const choices = [...strip.querySelectorAll('button')]
  const grid = content.querySelector('.predictions')
  for (const choice of choices) {
    choice.addEventListener('click', () => {
      for (const button of choices) button.setAttribute('aria-pressed', button === choice)
      grid.style.setProperty('--x', choice.dataset.index * 20 + '%')
    })
  }
  strip.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = choices[(choices.indexOf(event.target) + step + choices.length) % choices.length]
    next.focus()
    next.click()
  })
}

for (const link of document.querySelectorAll('[data-view]')) {
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const title = link.dataset.title || link.closest('article').querySelector('h3').textContent
    viewer.querySelector('h3').textContent = title
    if (link.dataset.view === 'wechat') {
      const card = document.querySelector('#wechat-contact').content.cloneNode(true)
      card.querySelector('img').src = link.href
      card.querySelector('[download]').href = link.href
      content.append(card)
    } else if (link.dataset.view === 'comparison') {
      content.append(document.querySelector('#frames').content.cloneNode(true))
    } else if (link.dataset.view === 'vision') {
      showDetections()
    } else if (link.dataset.view === 'samples') {
      showSamples()
    } else if (link.dataset.view === 'video') {
      const video = document.createElement('video')
      Object.assign(video, {src:link.href, controls:true, muted:true, playsInline:true, autoplay:true})
      video.setAttribute('aria-label', title)
      if (link.dataset.speed) {
        speed.hidden = false
        speed.value = link.dataset.speed
        video.defaultPlaybackRate = video.playbackRate = Number(speed.value)
        video.loop = true
        video.addEventListener('ratechange', () => {
          const rate = String(video.playbackRate)
          if (![...speed.options].some(o => o.value === rate)) speed.add(new Option(rate + '×', rate))
          speed.value = rate
        })
      }
      content.append(video)
      if (link.dataset.captions === 'rua') captionRUA(video)
      if (link.dataset.frames) linkKeyframes(video, link.dataset.frames)
    }
    viewer.showModal()
  })
}
viewer.addEventListener('close', () => {
  content.querySelector('video')?.pause()
  content.replaceChildren()
  speed.hidden = true
})
viewer.querySelector('button').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => {
  const box = viewer.getBoundingClientRect()
  if (event.target === viewer && (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom)) viewer.close()
})

const motion = document.querySelector('.motion')
const previews = document.querySelectorAll('.media source')
const sources = new Set()
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, observer) => {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio < 0.25) continue
      const source = target.querySelector('source')
      sources.add(source)
      source.media = motion.classList.contains('playing') ? 'all' : 'not all'
      observer.unobserve(target)
    }
  }, {threshold: 0.25})
  for (const source of previews) observer.observe(source.closest('.media'))
} else {
  for (const source of previews) sources.add(source)
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function setMotion(playing) {
  for (const source of sources) source.media = playing ? 'all' : 'not all'
  motion.classList.toggle('playing', playing)
  motion.title = playing ? motion.dataset.pause : motion.dataset.play
  motion.setAttribute('aria-label', motion.title)
}
motion.addEventListener('click', () => setMotion(!motion.classList.contains('playing')))
reduceMotion.addEventListener('change', () => setMotion(!reduceMotion.matches))
setMotion(!reduceMotion.matches)
motion.hidden = false
