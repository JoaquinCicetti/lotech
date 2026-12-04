import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import './brand.css'
import MadeByLotec from './MadeByLotec.vue'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'home-features-before': () => h(MadeByLotec) })
}
