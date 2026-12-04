'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { MessageCircle, RotateCcw, X } from 'lucide-react'

/* n8n Chat Widget — disesuaikan dengan implementasi di project compro.
   Set NEXT_PUBLIC_N8N_WEBHOOK_URL / NEXT_PUBLIC_N8N_HEALTH_URL bila endpoint berubah. */
const WEBHOOK_URL = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL
  || 'https://5678-agq7iqsxt5h5vdkbhfdeyaoxau.instabox.tech/webhook/chatbot-landingpage/chat'
const HEALTH_URL = process.env.NEXT_PUBLIC_N8N_HEALTH_URL
  || 'https://5678-agq7iqsxt5h5vdkbhfdeyaoxau.instabox.tech/healthz'
const CHAT_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js'
const WA_LINK = 'https://wa.me/6285216758721?text=Halo%20RoboKomputer,%20chatbot-nya%20lagi%20gangguan'

const RECHECK_MS = 60_000
const HINT_TIMEOUT_MS = 6_000

const QUICK_REPLIES = [
  "Assalamu'alaikum",
  'Halo',
  'Selamat Pagi',
  'Bisa tolong bantu Bikinkan Website Landing Page?',
  'Bisa Bikin aplikasi web / desktop?',
  'Service laptop',
  'Saya Mau Konsultasi gratis',
  'Info harga & paket',
]

const ERROR_TEXT = 'Error in workflow'
const FRIENDLY_ERROR = `Yah, asistennya lagi gangguan 😅 Coba beberapa saat lagi, atau langsung <a href="${WA_LINK}" target="_blank" rel="noopener"><strong>chat via WhatsApp</strong></a> ya!`

type HintKind = 'online' | 'offline'

function sendQuickReply(text: string) {
  const textarea = document.querySelector<HTMLTextAreaElement>('.chat-input textarea')
  const sendButton = document.querySelector<HTMLButtonElement>('.chat-input-send-button')
  if (!textarea || !sendButton) return
  textarea.value = text
  textarea.dispatchEvent(new Event('input', { bubbles: true }))
  window.setTimeout(() => {
    if (!sendButton.disabled) sendButton.click()
  }, 30)
}

export function Chatbot() {
  const [online, setOnline] = useState<boolean | null>(null)
  const [hint, setHint] = useState<HintKind | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)

  const onlineRef = useRef<boolean | null>(null)
  const panelOpenRef = useRef(false)
  const checkingRef = useRef(false)
  const hintTimerRef = useRef<number | null>(null)
  const panelTimerRef = useRef<number | null>(null)
  const dismissedRef = useRef<Record<HintKind, boolean>>({ online: false, offline: false })
  const widgetLoadRef = useRef<Promise<boolean> | null>(null)

  /* Widget n8n di-load dari CDN. `new Function` dipakai supaya bundler tidak
     mencoba me-resolve URL eksternal saat build. */
  const loadWidget = useCallback(() => {
    if (widgetLoadRef.current) return widgetLoadRef.current
    widgetLoadRef.current = (async () => {
      try {
        const dynamicImport = new Function('url', 'return import(url)') as (url: string) => Promise<any>
        const mod = await dynamicImport(CHAT_BUNDLE_URL)
        mod.createChat({
          webhookUrl: WEBHOOK_URL,
          mode: 'window',
          showWelcomeScreen: false,
          showWindowCloseButton: true,
          initialMessages: [
            'Halo! 👋 Selamat datang di RoboKomputer.',
            'Ada yang bisa kami bantu?',
          ],
          i18n: {
            en: {
              title: 'Chat RoboKomputer',
              subtitle: 'Tanya seputar layanan kami.',
              footer: '',
              getStarted: 'Mulai Chat',
              inputPlaceholder: 'Ketik pertanyaan Anda...',
              closeButtonTooltip: 'Tutup',
            },
          },
        })
        return true
      } catch (error) {
        console.warn('[chat] gagal memuat widget n8n:', error)
        widgetLoadRef.current = null
        return false
      }
    })()
    return widgetLoadRef.current
  }, [])

  const showHint = useCallback((kind: HintKind) => {
    if (dismissedRef.current[kind]) return
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current)
    setHint(kind)
    hintTimerRef.current = window.setTimeout(() => setHint(null), HINT_TIMEOUT_MS)
  }, [])

  const hideHint = useCallback(() => {
    if (hintTimerRef.current) {
      window.clearTimeout(hintTimerRef.current)
      hintTimerRef.current = null
    }
    setHint(null)
  }, [])

  /* /healthz diprobe dengan no-cors (opaque response = host bisa dihubungi),
     workflow diprobe dengan request loadPreviousSession seperti widget saat load. */
  const checkHealth = useCallback(async () => {
    const pingSystem = fetch(HEALTH_URL, { method: 'GET', mode: 'no-cors', cache: 'no-store' })
      .then(() => true)
      .catch(() => false)
    const pingWorkflow = fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: `health-check-${Date.now()}`, action: 'loadPreviousSession' }),
      cache: 'no-store',
    })
      .then((response) => response.ok)
      .catch(() => false)
    const [system, workflow] = await Promise.all([pingSystem, pingWorkflow])
    return system && workflow
  }, [])

  const refreshState = useCallback(async (openChat = false) => {
    if (checkingRef.current) return onlineRef.current === true
    checkingRef.current = true
    try {
      const healthy = await checkHealth()
      const changed = onlineRef.current !== healthy
      onlineRef.current = healthy
      setOnline(healthy)
      dismissedRef.current = healthy
        ? { ...dismissedRef.current, online: false }
        : { ...dismissedRef.current, offline: false }

      if (healthy) {
        setPanelOpen(false)
        panelOpenRef.current = false
        showHint('online')
        const ready = await loadWidget()
        if (!ready && onlineRef.current === true) {
          onlineRef.current = false
          setOnline(false)
          showHint('offline')
          return false
        }
        if (openChat && ready) {
          window.setTimeout(() => document.querySelector<HTMLElement>('.chat-window-toggle')?.click(), 350)
        }
      } else {
        setPanelOpen(false)
        panelOpenRef.current = false
        showHint('offline')
      }
      void changed
      return healthy
    } finally {
      checkingRef.current = false
    }
  }, [checkHealth, loadWidget, showHint])

  /* Widget menyuntik DOM-nya sendiri ke body, jadi beberapa penyesuaian
     (prompt cepat, teks error, ikon toggle) dilakukan lewat MutationObserver. */
  const enhanceWidget = useCallback(() => {
    const footer = document.querySelector('.chat-footer')
    if (footer && !footer.querySelector('.chat-quick-replies')) {
      const box = document.createElement('div')
      box.className = 'chat-quick-replies'
      const label = document.createElement('span')
      label.className = 'qr-label'
      label.textContent = 'Coba tanya:'
      box.appendChild(label)
      QUICK_REPLIES.forEach((text) => {
        const chip = document.createElement('button')
        chip.type = 'button'
        chip.className = 'qr-chip'
        chip.textContent = text
        chip.title = text
        chip.addEventListener('click', () => sendQuickReply(text))
        box.appendChild(chip)
      })
      footer.insertBefore(box, footer.firstChild)
    }

    document.querySelectorAll<HTMLElement>('.chat-message').forEach((element) => {
      if (element.dataset.rkErrorFixed) return
      if (element.textContent?.trim() === ERROR_TEXT) {
        element.dataset.rkErrorFixed = '1'
        element.innerHTML = FRIENDLY_ERROR
        element.classList.add('chat-error-friendly')
      }
    })

    const toggle = document.querySelector<HTMLElement>('.chat-window-toggle')
    if (toggle && !toggle.querySelector('.rk-headset-img')) {
      const image = document.createElement('img')
      image.src = '/cs-headset-real.jpg'
      image.alt = 'Customer Service RoboKomputer'
      image.className = 'rk-headset-img'
      image.setAttribute('aria-hidden', 'true')
      toggle.appendChild(image)
    }
  }, [])

  useEffect(() => {
    const observer = new MutationObserver(enhanceWidget)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    enhanceWidget()

    // Tombol close bawaan widget hanya emit event "close" tanpa listener.
    const handleCloseClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      const closeButton = target?.closest?.('.chat-close-button')
      if (!closeButton) return
      event.preventDefault()
      event.stopPropagation()
      document.querySelector<HTMLElement>('.chat-window-toggle')?.click()
    }
    const handleVisibility = () => {
      if (!document.hidden) void refreshState()
    }

    document.addEventListener('click', handleCloseClick, true)
    document.addEventListener('visibilitychange', handleVisibility)
    void refreshState()
    const interval = window.setInterval(() => { void refreshState() }, RECHECK_MS)

    return () => {
      observer.disconnect()
      document.removeEventListener('click', handleCloseClick, true)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.clearInterval(interval)
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current)
      if (panelTimerRef.current) window.clearTimeout(panelTimerRef.current)
    }
  }, [enhanceWidget, refreshState])

  useEffect(() => {
    document.body.classList.toggle('chat-force-offline', online === false)
    return () => document.body.classList.remove('chat-force-offline')
  }, [online])

  const handleToggle = useCallback(async () => {
    const healthy = await refreshState(true)
    if (healthy) return
    if (panelTimerRef.current) {
      window.clearTimeout(panelTimerRef.current)
      panelTimerRef.current = null
    }
    const next = !panelOpenRef.current
    panelOpenRef.current = next
    setPanelOpen(next)
    hideHint()
    if (next) {
      panelTimerRef.current = window.setTimeout(() => {
        panelOpenRef.current = false
        setPanelOpen(false)
      }, 6_000)
    }
  }, [hideHint, refreshState])

  return (
    <>
      {hint === 'offline' && (
        <div
          className="rk-chat-hint"
          role="status"
          aria-live="polite"
          onClick={handleToggle}
        >
          <span className="rk-chat-status-dot" aria-hidden="true" />
          <span>Chatbot saat ini <strong>tidak terkoneksi</strong> — sementara chat via WA ya!</span>
          <button
            type="button"
            aria-label="Tutup pemberitahuan"
            onClick={(event) => {
              event.stopPropagation()
              dismissedRef.current.offline = true
              hideHint()
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {hint === 'online' && (
        <div
          className="rk-chat-hint rk-chat-hint-online"
          role="status"
          aria-live="polite"
          onClick={() => {
            hideHint()
            document.querySelector<HTMLElement>('.chat-window-toggle')?.click()
          }}
        >
          <span className="rk-chat-status-dot rk-chat-status-dot-online" aria-hidden="true" />
          <span>Asisten <strong>online</strong> — chat kamu langsung dijawab 🤖</span>
          <button
            type="button"
            aria-label="Tutup pemberitahuan"
            onClick={(event) => {
              event.stopPropagation()
              dismissedRef.current.online = true
              hideHint()
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {online === false && (
        <button
          type="button"
          className="rk-chat-offline-toggle"
          onClick={handleToggle}
          aria-label="Chatbot sedang tidak terkoneksi"
          title="Chatbot sedang tidak terkoneksi"
        >
          <img src="/cs-headset-real.jpg" alt="Customer Service RoboKomputer" className="rk-headset-img" />
        </button>
      )}

      {panelOpen && (
        <div className="rk-chat-offline-panel" role="dialog" aria-label="Chatbot sedang tidak terkoneksi">
          <div className="cop-header">Halo! 👋</div>
          <div className="cop-body">
            <p>Chatbot kami <strong>saat ini tidak terkoneksi</strong> ke server. Coba beberapa saat lagi, atau langsung:</p>
            <a href={WA_LINK} target="_blank" rel="noopener" className="cop-wa">
              <MessageCircle size={16} /> Chat via WhatsApp
            </a>
            <button type="button" className="cop-retry" onClick={() => { void refreshState(true) }}>
              <RotateCcw size={14} /> Coba lagi
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default Chatbot
