import { defineConfig } from 'vitepress'

const repository = 'https://github.com/JoaquinCicetti/lotech'
const base = process.env.DOCS_BASE ?? '/lotech/'

export default defineConfig({
  title: 'Lotech',
  description: 'An open pill dosing, weighing and grinding machine, with an online simulator.',
  base,
  lang: 'en',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}mark.svg` }]],
  themeConfig: {
    logo: '/mark.svg',
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Reference', link: '/reference/serial-protocol' },
      // Built separately and copied next to the docs, so it needs a full page load.
      { text: 'Simulator', link: '/simulator/', target: '_self' }
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Using the simulator', link: '/guide/simulator' },
          { text: 'How the machine works', link: '/guide/how-it-works' },
          { text: 'Troubleshooting', link: '/guide/troubleshooting' }
        ]
      },
      {
        text: 'Reference',
        items: [
          { text: 'Architecture', link: '/reference/architecture' },
          { text: 'Serial protocol', link: '/reference/serial-protocol' },
          { text: 'Hardware and wiring', link: '/reference/hardware' },
          { text: 'Firmware', link: '/reference/firmware' }
        ]
      },
      {
        text: 'Decisions',
        items: [
          { text: '001: System architecture', link: '/adr/001-system-architecture' },
          { text: '002: Desktop technology', link: '/adr/002-desktop-technology' },
          { text: '003: Controller logic', link: '/adr/003-controller-logic' }
        ]
      }
    ],
    socialLinks: [{ icon: 'github', link: repository }],
    editLink: { pattern: `${repository}/edit/main/docs/:path` },
    search: { provider: 'local' },
    footer: {
      message:
        'Machine design and logo by <a href="https://www.instagram.com/lotec.t4/">Lotec</a>. Software released under the MIT License.'
    }
  },
  // The landing page shares the machine's model and its cover with the app
  vite: {
    server: { fs: { allow: ['../..', '..'] } },
    resolve: { dedupe: ['three'] }
  },
  // The simulator is not part of this build, so VitePress cannot see it.
  ignoreDeadLinks: [/^\/simulator\//]
})
