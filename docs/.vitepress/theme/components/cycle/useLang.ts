import { useData } from 'vitepress'
import { computed, type ComputedRef } from 'vue'
import type { Lang } from './cycle'

/** Spanish at the root, English under /en/ */
export function useLang(): ComputedRef<Lang> {
  const { lang } = useData()
  return computed(() => (lang.value.startsWith('es') ? 'es' : 'en'))
}
