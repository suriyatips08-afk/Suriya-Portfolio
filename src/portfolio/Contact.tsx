import { effect } from '../app/audio'
import { confirmDelivery } from './delivery'
import './launch.css'
import { type FormEvent, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { Copy, Check } from 'lucide-react'

const endpoint = 'https://formsubmit.co/'
export function Contact() {
  const [state, change] = useState<'idle' | 'pending' | 'error' | 'sent'>('idle')
  const [copy, feedback] = useState<'copy' | 'copied' | 'select'>('copy')
  const email = useRef<HTMLAnchorElement>(null)
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      feedback('copied')
    } catch {
      const r = document.createRange()
      r.selectNodeContents(email.current!)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(r)
      feedback('select')
    }
    setTimeout(() => feedback('copy'), 3000)
  }
  const send = async (e: FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget
    const message = form.elements.namedItem('message') as HTMLTextAreaElement
    if (!message.value.trim()) {
      e.preventDefault()
      message.setCustomValidity('Please enter your message.')
      message.reportValidity()
      return
    }
    if (!window.fetch) return // Native FormSubmit POST remains available.
    e.preventDefault()
    if (state === 'pending') return
    const data = new FormData(form)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    change('pending')
    try {
      const response = await fetch(endpoint + 'ajax/' + profile.email, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
      await confirmDelivery(response)
      effect('launch', 0.25)
      form.reset()
      change('sent')
    } catch {
      change('error')
    } finally {
      clearTimeout(timer)
    }
  }
  return (
    <section className="contact" id="contact">
      <div className="wrap">
        <h2>
          Get in touch<span>.</span>
        </h2>
        <div className="contact-body">
          <div>
            <div className="email">
              <a ref={email} href={'mailto:' + profile.email}>
                {profile.email}
              </a>
              <button aria-label="Copy email address" className="icon" onClick={copyAddress}>
                {copy === 'copied' ? <Check /> : <Copy size={18} />}
              </button>
            </div>
            <span className="mono" role="status">
              {copy === 'copied'
                ? 'Email copied'
                : copy === 'select'
                  ? 'Email selected for copying'
                  : ''}
            </span>
            <div className="social">
              <a href={profile.behance} target="_blank" rel="noopener">
                Behance
              </a>
              <a href={profile.linkedin} target="_blank" rel="noopener">
                LinkedIn
              </a>
              <a href="#poster">Your poster</a>
            </div>
          </div>
          <form
            className={state === 'sent' ? 'accepted' : ''}
            method="POST"
            action={endpoint + profile.email}
            onSubmit={send}
            aria-busy={state === 'pending'}
            onInput={() => {
              if (state === 'sent') change('idle')
            }}
          >
            <input
              type="hidden"
              name="_subject"
              value="New portfolio enquiry — Suriya Nateshkhanna"
            />
            <input type="hidden" name="_template" value="table" />
            <input type="hidden" name="_captcha" value="false" />
            <fieldset
              disabled={state === 'pending' || state === 'sent'}
              aria-hidden={state === 'sent'}
            >
              <label>
                Your name
                <input autoComplete="name" name="name" required pattern={'.*\\S.*'} />
              </label>
              <label>
                Email address
                <input autoComplete="email" type="email" name="email" required />
              </label>
              <label>
                Message
                <textarea
                  name="message"
                  rows={4}
                  required
                  onInput={(e) => e.currentTarget.setCustomValidity('')}
                />
              </label>
              <button type="submit" className="pill accent">
                {state === 'pending'
                  ? 'Sending…'
                  : state === 'error'
                    ? 'Try again'
                    : 'Send message'}
              </button>
            </fieldset>
            {state === 'sent' && (
              <>
                <div className="launch" aria-hidden="true">
                  <svg viewBox="0 0 240 320" className="mail-ship">
                    <path fill="#ff4d1f" d="M93 227q-9 34 27 83q36-49 27-83Z" />
                    <path fill="#ffce55" d="M108 226q-4 28 12 50q16-22 12-50Z" />
                    <path fill="#ff4d1f" d="M78 122l-40 72v52l53-35h58l53 35v-52l-40-72Z" />
                    <path fill="#f7f7f4" d="M120 12Q46 80 84 223h72Q194 80 120 12Z" />
                    <path fill="#ff4d1f" d="M120 12Q98 33 88 65h64q-10-32-32-53Z" />
                    <circle cx="120" cy="125" r="36" fill="#0e0e10" />
                    <rect x="98" y="109" width="44" height="32" rx="3" fill="white" />
                    <path fill="none" stroke="#0e0e10" strokeWidth="4" d="M97 109l23 18 23-18" />
                    <path stroke="#0e0e10" strokeWidth="6" d="M81 210h78" />
                  </svg>
                </div>
                <button
                  className="pill new-message"
                  type="button"
                  onClick={(e) => {
                    change('idle')
                    const form = e.currentTarget.form
                    requestAnimationFrame(() =>
                      form?.querySelector<HTMLInputElement>('input[name=name]')?.focus(),
                    )
                  }}
                >
                  Write another message
                </button>
              </>
            )}
            <p role="status">
              {state === 'error'
                ? 'I couldn’t confirm delivery. Your message is still here. Retry or use the email link.'
                : state === 'sent'
                  ? 'Message accepted. Thanks for getting in touch.'
                  : ''}
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}
