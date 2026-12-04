import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import './brand.css'
import MachineStory from './MachineStory.vue'
import MadeByLotec from './MadeByLotec.vue'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'home-hero-before': () => h(MachineStory),
      'home-features-before': () => h(MadeByLotec)
    })
}
