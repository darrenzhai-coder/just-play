import type { InjectionKey, Ref } from 'vue'

export interface ImmersiveContext {
  isImmersive: Ref<boolean>
  setImmersive: (value: boolean) => void
}

export const immersiveKey: InjectionKey<ImmersiveContext> = Symbol('immersive')