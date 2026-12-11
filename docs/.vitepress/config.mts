// The docs site is Vue (VitePress) and the app and simulator are React, on purpose:
// the site is where we learn Vue, so write its interactive pieces as Vue components in
// .vitepress/theme (see adr/005-vue-for-docs.md). Code shared with the app, like the 3D scene, stays plain TypeScript.
import { loadEnv } from 'vite'
import { withMermaid } from 'vitepress-plugin-mermaid'

const repository = 'https://github.com/JoaquinCicetti/lotech'
const base = loadEnv('production', '.', 'DOCS_').DOCS_BASE ?? '/lotech/'

type Item = { text: string; link: string }
type Section = { text: string; items: Item[] }

/** One sidebar for both languages: the same pages, at the same paths under /en/ */
const pages: { es: string; en: string; items: [string, string, string][] }[] = [
  {
    es: 'Operar la máquina',
    en: 'Operating the machine',
    items: [
      ['/guide/getting-started', 'Primeros pasos', 'Getting started'],
      ['/guide/app-tour', 'Recorrido por la app', 'App tour'],
      ['/guide/daily-operation', 'Uso diario', 'Daily operation'],
      ['/guide/simulator', 'El simulador', 'Using the simulator'],
      ['/guide/safety', 'Seguridad', 'Safety'],
      ['/guide/troubleshooting', 'Problemas frecuentes', 'Troubleshooting'],
      ['/guide/faq', 'Preguntas frecuentes', 'FAQ']
    ]
  },
  {
    es: 'Cómo funciona',
    en: 'How it works',
    items: [
      ['/guide/how-it-works', 'Las etapas de un lote', 'The stages of a batch'],
      ['/guide/cycle-explorer', 'Explorador del ciclo', 'Cycle explorer']
    ]
  },
  {
    es: 'Mantenimiento',
    en: 'Maintenance',
    items: [
      ['/maintenance/calibration', 'Calibración', 'Calibration'],
      ['/maintenance/cleaning', 'Limpieza y cuidado', 'Cleaning and care'],
      ['/maintenance/assembly', 'Armado y piezas', 'Assembly and parts']
    ]
  },
  {
    es: 'Referencia',
    en: 'Reference',
    items: [
      ['/reference/settings', 'Ajustes', 'Settings'],
      ['/reference/csv-format', 'Formato del CSV', 'CSV format'],
      ['/reference/wiring', 'Placas y cableado', 'Boards and wiring'],
      ['/reference/hardware', 'Hardware', 'Hardware'],
      ['/reference/serial-protocol', 'Protocolo serie', 'Serial protocol'],
      ['/reference/firmware', 'Firmware', 'Firmware'],
      ['/reference/architecture', 'Arquitectura', 'Architecture'],
      ['/reference/glossary', 'Glosario', 'Glossary'],
      ['/reference/changelog', 'Cambios', 'Changelog']
    ]
  },
  {
    es: 'Decisiones',
    en: 'Decisions',
    items: [
      ['/adr/001-system-architecture', '001: Arquitectura del sistema', '001: System architecture'],
      ['/adr/002-desktop-technology', '002: Tecnología de escritorio', '002: Desktop technology'],
      ['/adr/003-controller-logic', '003: Lógica del controlador', '003: Controller logic'],
      ['/adr/004-app-state', '004: Estado de la app', '004: App state'],
      ['/adr/005-vue-for-docs', '005: Vue en la documentación', '005: Vue for the docs']
    ]
  }
]

const sidebar = (lang: 'es' | 'en'): Section[] =>
  pages.map((section) => ({
    text: section[lang],
    items: section.items.map(([link, es, en]) => ({
      text: lang === 'es' ? es : en,
      link: lang === 'es' ? link : `/en${link}`
    }))
  }))

const shared = {
  logo: '/mark.svg',
  socialLinks: [{ icon: 'github' as const, link: repository }],
  editLink: { pattern: `${repository}/edit/main/docs/:path` },
  search: { provider: 'local' as const }
}

export default withMermaid({
  title: 'Lotech',
  base,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }]],
  // Spanish first: the operators and the app speak Spanish
  locales: {
    root: {
      label: 'Español',
      lang: 'es',
      description: 'Una máquina abierta que dosifica, pesa y muele pastillas, con un simulador en línea.',
      themeConfig: {
        ...shared,
        nav: [
          { text: 'Guía', link: '/guide/getting-started' },
          { text: 'Referencia', link: '/reference/wiring' },
          // Built separately and copied next to the docs, so it needs a full page load.
          { text: 'Simulador', link: '/simulator/', target: '_self' }
        ],
        sidebar: sidebar('es'),
        editLink: { ...shared.editLink, text: 'Editar esta página en GitHub' },
        outline: { label: 'En esta página' },
        docFooter: { prev: 'Anterior', next: 'Siguiente' },
        lastUpdated: { text: 'Actualizado' },
        darkModeSwitchLabel: 'Tema',
        sidebarMenuLabel: 'Menú',
        returnToTopLabel: 'Volver arriba',
        langMenuLabel: 'Idioma',
        footer: {
          message:
            'Diseño de la máquina y logo de <a href="https://www.instagram.com/lotec.t4/">Lotec</a>. Software publicado bajo la licencia MIT.'
        }
      }
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      description: 'An open pill dosing, weighing and grinding machine, with an online simulator.',
      themeConfig: {
        ...shared,
        nav: [
          { text: 'Guide', link: '/en/guide/getting-started' },
          { text: 'Reference', link: '/en/reference/wiring' },
          { text: 'Simulator', link: '/simulator/', target: '_self' }
        ],
        sidebar: sidebar('en'),
        footer: {
          message:
            'Machine design and logo by <a href="https://www.instagram.com/lotec.t4/">Lotec</a>. Software released under the MIT License.'
        }
      }
    }
  },
  mermaid: { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
  // The landing page shares the machine's model and its cover with the app
  vite: {
    server: { fs: { allow: ['../..', '..'] } },
    resolve: { dedupe: ['three'] }
  },
  // The simulator is not part of this build, so VitePress cannot see it.
  ignoreDeadLinks: [/^\/simulator\//]
})
