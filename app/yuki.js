// Yuki's portable player. Two video slots keep the old frame visible until
// the replacement is decoded. All clip names come from this finite graph.
function mountYuki(container, folder = './media/') {
  const directional = ['twitch', 'double', 'listen']
  const reactions = [...directional, 'alert', 'happy', 'embarrassed', 'sad', 'headpat', 'jump']
  // Bit 0 = fan, bit 1 = orb. Changing hands goes through empty hands.
  const poses = ['idle', 'fan', 'orb', 'pair']
  const edges = [
    ['', 'fan-in', 'orb-in', 'pair-in'],
    ['fan-out', '', '', 'add-orb'],
    ['orb-out', '', '', 'add-fan'],
    ['pair-out', 'drop-orb', 'drop-fan', '']
  ]
  const emit = (name, detail) => container.dispatchEvent(new CustomEvent(name, { detail }))
  const slots = Array.from({length: 2}, () => {
    const video = document.createElement('video')
    video.muted = video.playsInline = video.hidden = true
    video.disablePictureInPicture = true
    container.append(video)
    return video
  })
  let current, active, pending, pose = 0, wanted = 0, serial = 0
  let speaking = false, busy = false, disposed = false, scene = null

  function show(id, once = false, target = pose, onVisible) {
    if (disposed) return
    const token = ++serial
    const video = current === slots[0] ? slots[1] : slots[0]
    active = id
    busy = once
    video.pause()
    video.loop = !once
    video.src = folder + id + '.webm'
    let narration
    video.onended = async () => {
      // Some local voices take longer than the mouth animation. Hold the
      // final frame until the reading ends, unless a new command took over.
      if (narration) await narration
      if (token !== serial || video.loop) return
      // Commit the completed move even if a different one was requested.
      pose = target
      busy = false
      advance()
    }
    const fail = () => {
      if (token !== serial) return
      ++serial
      slots.forEach(v => { v.pause(); v.hidden = true })
      active = pending = ''
      pose = wanted = 0
      scene = null
      busy = speaking = false
      container.dataset.state = 'still'
      emit('yukiprops', props())
      emit('yukierror', id)
    }
    video.onerror = fail
    video.play().then(() => {
      if (token !== serial) return
      if (current) {
        current.hidden = true
        current.pause()
      }
      current = video
      video.hidden = false
      container.dataset.state = id
      narration = onVisible?.()
      emit('yukichange', id)
    }).catch(fail)
  }
  // Each line has a gesture followed by one complete speaking take.
  // No idle/hold loops are spliced between them. The final take stows both
  // props. Only the current video's ended event can advance this sequence.
  const takes = [
    ['listen-left', 0], ['speak', 0],
    ['fan-in', 1], ['fan-speak', 1],
    ['add-orb', 3], ['pair-speak', 3],
    ['pair-jump', 3], ['pair-speak', 3],
    ['pair-out', 0]
  ]
  function playScene(onLine, onFinish) {
    if (disposed) return
    pending = ''
    busy = speaking = false
    pose = wanted = 0
    scene = { index: 0, onLine, onFinish }
    advance()
  }
  function advance() {
    if (busy || disposed) return
    if (scene) {
      const step = scene.index++
      if (step < takes.length) {
        const [id, target] = takes[step]
        return show(id, true, target, () => {
          wanted = target
          speaking = id.endsWith('speak')
          emit('yukiprops', props())
          if (id !== 'pair-out') return scene.onLine?.(Math.floor(step / 2), speaking)
        })
      }
      const finish = scene.onFinish
      scene = null
      finish?.()
    }
    // Ear takes start at rest. Temporarily stow props, then restore the
    // latest selection. A jump has a dedicated take for each hand pose.
    const target = pending && pending !== 'jump' ? 0 : wanted
    if (target !== pose) {
      const next = edges[pose][target] ? target : 0
      return show(edges[pose][next], true, next)
    }
    if (pending) {
      const id = pending
      pending = ''
      return show(id === 'jump' && pose ? poses[pose] + '-jump' : id, true)
    }
    const loop = speaking ? (pose ? poses[pose] + '-speak' : 'speak') : poses[pose]
    if (active !== loop) show(loop)
  }
  const props = () => ({fan: Boolean(wanted & 1), orb: Boolean(wanted & 2)})
  function setProps({fan = props().fan, orb = props().orb}) {
    if (disposed) return false
    wanted = (fan ? 1 : 0) | (orb ? 2 : 0)
    emit('yukiprops', props())
    advance()
    return true
  }
  function trigger(name, side = 'left') {
    if (disposed) return false
    if (['fan', 'orb'].includes(name)) return setProps({[name]: !props()[name]})
    if (!reactions.includes(name)) return false
    pending = directional.includes(name) ? name + (side === 'right' ? '-right' : '-left') : name
    advance()
    return true
  }
  function stop() {
    if (disposed) return
    scene = null
    pending = ''
    busy = speaking = false
    pose = wanted = 0
    emit('yukiprops', props())
    show('idle')
  }
  show('idle')
  return {
    get state() { return container.dataset.state },
    get speaking() { return speaking },
    get props() { return props() },
    get queued() { return pending || null },
    get inScene() { return Boolean(scene) },
    trigger, setProps, stop, playScene,
    setSpeaking(on) {
      if (disposed) return
      speaking = Boolean(on)
      advance()
    },
    destroy() {
      if (disposed) return
      ++serial
      disposed = true
      scene = null
      pending = ''
      pose = wanted = 0
      busy = speaking = false
      slots.forEach(v => {
        v.onended = v.onerror = null
        v.pause()
        v.removeAttribute('src')
        v.load()
        v.remove()
      })
      container.dataset.state = 'still'
    }
  }
}
