import { h, render } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconClose } from '@/director3d/host/icons'
import '@/director3d/styles/host.css'

interface Ask { title: string; message: string; confirm?: string; cancel?: string; danger?: boolean }

const focus = (on: boolean) => (on ? { onVnodeMounted: (v: { el: unknown }) => (v.el as HTMLElement).focus() } : {})

export function ask({ title, message, confirm, cancel, danger }: Ask): Promise<boolean> {
  const host = document.body.appendChild(document.createElement('div'))
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      render(null, host)
      host.remove()
      resolve(ok)
    }
    render(h('div', {
      class: 'cr-ask-mask d3-scope',
      onPointerdown: (e: PointerEvent) => { if (e.target === e.currentTarget) done(false) },
      onKeydown: (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Escape') done(false) },
    }, [
      h('div', { class: 'cr-ask-dialog', role: 'alertdialog' }, [
        h('header', [h('b', title), h('button', { title: t('ask.cancel'), onClick: () => done(false) }, [h(IconClose, { size: 16 })])]),
        h('p', message),
        h('footer', [
          h('button', { onClick: () => done(false), ...focus(!!danger) }, cancel ?? t('ask.cancel')),
          h('button', { class: danger ? 'is-danger' : 'is-primary', onClick: () => done(true), ...focus(!danger) }, confirm ?? t('ask.ok')),
        ]),
      ]),
    ]), host)
  })
}
