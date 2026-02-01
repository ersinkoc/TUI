/**
 * @oxog/tui - Widget Animation API
 * @packageDocumentation
 *
 * High-level animation utilities for widgets.
 * Provides convenient methods for animating widget properties.
 *
 * @example
 * ```typescript
 * import { animate, transition, stagger } from '@oxog/tui/animations'
 * import { box, text } from '@oxog/tui'
 *
 * // Animate a widget appearing
 * const widget = text('Hello!')
 * await animate(widget).fadeIn().duration(300).play()
 *
 * // Add hover transition
 * const boxWidget = box()
 * transition(boxWidget)
 *   .property('bg', 0x0000ff, 0xff0000)
 *   .duration(200)
 *   .easing('easeOutCubic')
 * ```
 */

// ============================================================
// Types
// ============================================================

/**
 * Animatable properties on widgets.
 */
export type AnimatableProperty =
  | 'opacity'
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'fg'
  | 'bg'
  | 'scale'

/**
 * Animation target type.
 */
export type AnimationTarget = {
  [K in AnimatableProperty]?: number
}

/**
 * Animation configuration.
 */
export interface AnimationConfig {
  /** Duration in milliseconds */
  duration?: number
  /** Delay in milliseconds */
  delay?: number
  /** Easing function name or custom function */
  easing?: string | ((t: number) => number)
  /** Callback on animation complete */
  onComplete?: () => void
  /** Callback on each update */
  onUpdate?: (progress: number) => void
}

/**
 * Stagger configuration for animating multiple items.
 */
export interface StaggerConfig {
  /** Delay between each item in milliseconds */
  delay?: number
  /** Animation duration for each item */
  duration?: number
  /** Stagger from start or end */
  from?: 'start' | 'end'
  /** Easing function */
  easing?: string | ((t: number) => number)
}

/**
 * Sequence animation configuration.
 */
export interface SequenceConfig {
  /** Duration for each step */
  duration?: number
  /** Easing function */
  easing?: string | ((t: number) => number)
  /** Callback when sequence completes */
  onComplete?: () => void
}

/**
 * Spring animation configuration.
 */
export interface SpringConfig {
  /** Stiffness of the spring (default: 100) */
  stiffness?: number
  /** Damping ratio (default: 10) */
  damping?: number
  /** Mass of the object (default: 1) */
  mass?: number
  /** Initial velocity */
  initialVelocity?: number
  /** Callback when spring settles */
  onSettle?: () => void
}

/**
 * Keyframe definition.
 */
export interface Keyframe {
  /** Properties at this keyframe */
  [key: string]: number
}

/**
 * Keyframes animation configuration.
 */
export interface KeyframesConfig {
  /** Array of keyframes */
  keyframes: Keyframe[]
  /** Total duration in milliseconds */
  duration?: number
  /** Easing between keyframes */
  easing?: string | ((t: number) => number)
  /** Callback on complete */
  onComplete?: () => void
}

// ============================================================
// Animation Builder
// ============================================================

/**
 * Animation builder for chaining animations.
 */
export class AnimationBuilder {
  private config: AnimationConfig = {}
  private properties: AnimationTarget = {}
  private target: unknown = null

  constructor(target: unknown) {
    this.target = target
  }

  /**
   * Set the target property to animate.
   */
  property(name: AnimatableProperty, _from: number, to: number): this {
    this.properties[name] = to
    return this
  }

  /**
   * Set multiple properties to animate.
   */
  to(target: AnimationTarget): this {
    this.properties = { ...this.properties, ...target }
    return this
  }

  /**
   * Set animation duration.
   */
  duration(ms: number): this {
    this.config.duration = ms
    return this
  }

  /**
   * Set animation delay.
   */
  delay(ms: number): this {
    this.config.delay = ms
    return this
  }

  /**
   * Set easing function.
   */
  easing(fn: string | ((t: number) => number)): this {
    this.config.easing = fn
    return this
  }

  /**
   * Set completion callback.
   */
  then(callback: () => void): this {
    this.config.onComplete = callback
    return this
  }

  /**
   * Fade in animation.
   */
  fadeIn(): this {
    this.properties.opacity = 1
    return this
  }

  /**
   * Fade out animation.
   */
  fadeOut(): this {
    this.properties.opacity = 0
    return this
  }

  /**
   * Slide animation.
   */
  slide(x: number, y: number): this {
    if (x !== 0) this.properties.x = x
    if (y !== 0) this.properties.y = y
    return this
  }

  /**
   * Scale animation.
   */
  scale(value: number): this {
    this.properties.scale = value
    return this
  }

  /**
   * Play the animation.
   * @returns Promise that resolves when animation completes
   */
  async play(): Promise<void> {
    if (!this.target) {
      throw new Error('No target widget set for animation')
    }

    const duration = this.config.duration ?? 300
    const delay = this.config.delay ?? 0

    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }

    return new Promise((resolve) => {
      // Get current values for properties
      const fromValues: Record<string, number> = {}
      for (const prop of Object.keys(this.properties)) {
        const current = (this.target as Record<string, unknown>)[prop]
        fromValues[prop] = typeof current === 'number' ? current : 0
      }

      // Apply animation using the app's animation plugin
      const app = (this.target as Record<string, unknown>)._app as {
        animation?: {
          tween: (options: {
            from: number
            to: number
            duration: number
            easing: (t: number) => number
            onUpdate: (value: number) => void
            onComplete?: () => void
          }) => { cancel: () => void }
        }
      }

      if (app?.animation) {
        app.animation.tween({
          from: 0,
          to: 1,
          duration,
          easing: this.getEasingFunction(),
          onUpdate: (progress: number) => {
            for (const [prop, to] of Object.entries(this.properties)) {
              if (to === undefined) continue
              const from = fromValues[prop] ?? 0
              const current = from + (to - from) * progress
              ;(this.target as Record<string, unknown>)[prop] = current
            }
            const markDirty = (this.target as Record<string, unknown>)._markDirty as (() => void) | undefined
            if (markDirty) {
              markDirty()
            }
            this.config.onUpdate?.(progress)
          },
          onComplete: () => {
            this.config.onComplete?.()
            resolve()
          }
        })
      } else {
        // No animation plugin, just apply values
        for (const [prop, value] of Object.entries(this.properties)) {
          if (value !== undefined) {
            ;(this.target as Record<string, unknown>)[prop] = value
          }
        }
        const markDirty = (this.target as Record<string, unknown>)._markDirty as (() => void) | undefined
        if (markDirty) {
          markDirty()
        }
        this.config.onComplete?.()
        resolve()
      }
    })
  }

  private getEasingFunction(): (t: number) => number {
    const easing = this.config.easing
    if (typeof easing === 'function') {
      return easing
    }
    // Default easing (easeOutQuad)
    return (t: number) => t * (2 - t)
  }
}

// ============================================================
// Preset Animations
// ============================================================

/**
 * Fade in animation.
 */
export async function fadeIn(
  widget: unknown,
  config: AnimationConfig = {}
): Promise<void> {
  return animate(widget)
    .to({ opacity: 1 })
    .duration(config.duration ?? 300)
    .delay(config.delay ?? 0)
    .then(config.onComplete ?? (() => {}))
    .play()
}

/**
 * Fade out animation.
 */
export async function fadeOut(
  widget: unknown,
  config: AnimationConfig = {}
): Promise<void> {
  return animate(widget)
    .to({ opacity: 0 })
    .duration(config.duration ?? 300)
    .delay(config.delay ?? 0)
    .then(config.onComplete ?? (() => {}))
    .play()
}

/**
 * Slide in from direction.
 */
export async function slideIn(
  widget: unknown,
  direction: 'left' | 'right' | 'up' | 'down',
  distance = 100,
  config: AnimationConfig = {}
): Promise<void> {
  const props: AnimationTarget = {}
  if (direction === 'left') props.x = -distance
  if (direction === 'right') props.x = distance
  if (direction === 'up') props.y = -distance
  if (direction === 'down') props.y = distance

  return animate(widget)
    .to(props)
    .duration(config.duration ?? 400)
    .delay(config.delay ?? 0)
    .then(config.onComplete ?? (() => {}))
    .play()
}

/**
 * Scale animation.
 */
export async function scale(
  widget: unknown,
  from: number,
  to: number,
  config: AnimationConfig = {}
): Promise<void> {
  ;(widget as Record<string, unknown>).scale = from
  return animate(widget)
    .to({ scale: to })
    .duration(config.duration ?? 300)
    .delay(config.delay ?? 0)
    .then(config.onComplete ?? (() => {}))
    .play()
}

/**
 * Pulse animation (scale up and down).
 */
export async function pulse(
  widget: unknown,
  config: AnimationConfig = {}
): Promise<void> {
  const duration = config.duration ?? 300
  await scale(widget, 1, 1.1, { ...config, duration: duration / 2 })
  await scale(widget, 1.1, 1, { ...config, duration: duration / 2 })
  config.onComplete?.()
}

/**
 * Shake animation.
 */
export async function shake(
  widget: unknown,
  intensity = 10,
  config: AnimationConfig = {}
): Promise<void> {
  const duration = config.duration ?? 400
  const steps = 5
  const stepDuration = duration / steps

  const widgetRec = widget as Record<string, unknown>
  const originalX = typeof widgetRec.x === 'number' ? widgetRec.x : 0
  const directions = [1, -1, 1, -1, 0]

  for (let i = 0; i < steps; i++) {
    const dir = directions[i]
    if (dir === undefined) continue
    await animate(widget)
      .to({ x: originalX + dir * intensity })
      .duration(stepDuration)
      .play()
  }

  config.onComplete?.()
}

/**
 * Bounce animation.
 */
export async function bounce(
  widget: unknown,
  config: AnimationConfig = {}
): Promise<void> {
  const duration = config.duration ?? 600
  const bounces = 3
  const bounceDuration = duration / bounces

  const widgetRec = widget as Record<string, unknown>
  const originalY = typeof widgetRec.y === 'number' ? widgetRec.y : 0

  for (let i = 0; i < bounces; i++) {
    const height = (bounces - i) * 20
    await animate(widget)
      .to({ y: originalY - height })
      .duration(bounceDuration / 2)
      .play()
    await animate(widget)
      .to({ y: originalY })
      .duration(bounceDuration / 2)
      .play()
  }

  config.onComplete?.()
}

// ============================================================
// Stagger Animation
// ============================================================

/**
 * Animate multiple widgets with staggered timing.
 */
export async function stagger(
  widgets: unknown[],
  animation: (widget: unknown, index: number) => Promise<void>,
  config: StaggerConfig = {}
): Promise<void> {
  const { delay = 50, from = 'start' } = config
  const indices = from === 'end' ? widgets.map((_, i) => i).reverse() : widgets.map((_, i) => i)

  await Promise.all(
    indices.map((i) =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          void animation(widgets[i], i).then(resolve)
        }, i * delay)
      )
    )
  )
}

// ============================================================
// Sequence Animation
// ============================================================

/**
 * Animate widgets in sequence (one after another).
 */
export async function sequence(
  animations: Array<() => Promise<void>>,
  config: SequenceConfig = {}
): Promise<void> {
  for (const anim of animations) {
    await anim()
  }
  config.onComplete?.()
}

// ============================================================
// Parallel Animation
// ============================================================

/**
 * Animate widgets in parallel (all at the same time).
 */
export async function parallel(
  animations: Array<() => Promise<void>>,
  config?: { onComplete?: () => void }
): Promise<void> {
  await Promise.all(animations.map((anim) => anim()))
  config?.onComplete?.()
}

// ============================================================
// Keyframes Animation
// ============================================================

/**
 * Animate through keyframes.
 */
export async function keyframes(
  widget: unknown,
  config: KeyframesConfig
): Promise<void> {
  const { keyframes, duration = 1000 } = config
  const stepDuration = duration / Math.max(1, keyframes.length - 1)

  for (let i = 0; i < keyframes.length - 1; i++) {
    const from = keyframes[i]
    const to = keyframes[i + 1]
    if (!from || !to) continue

    await new Promise<void>((resolve) => {
      const props: string[] = []
      for (const key in from) {
        if (Object.prototype.hasOwnProperty.call(from, key)) {
          props.push(key)
        }
      }

      // Animate each property
      const promises = props.map((prop): Promise<void> => {
        const key = prop as keyof Keyframe
        const fromVal = from[key]
        const toVal = to[key]
        if (typeof fromVal === 'number' && typeof toVal === 'number') {
          return animate(widget as Record<string, unknown>)
            .property(prop as AnimatableProperty, fromVal, toVal)
            .duration(stepDuration)
            .play()
        }
        return Promise.resolve()
      })
      void Promise.all(promises).then(() => resolve())
    })
  }

  config.onComplete?.()
}

// ============================================================
// Spring Animation
// ============================================================

/**
 * Spring-based animation using physics.
 */
export async function springAnim(
  widget: unknown,
  target: AnimationTarget,
  config: SpringConfig = {}
): Promise<void> {
  const {
    stiffness = 100,
    damping = 10,
    mass = 1,
    initialVelocity = 0,
    onSettle
  } = config

  return new Promise<void>((resolve) => {
    const widgetRec = widget as Record<string, unknown>
    const app = widgetRec._app as {
      animation?: {
        requestFrame: (callback: () => void) => void
      }
    } | undefined

    if (!app?.animation) {
      // No animation plugin, just apply values
      for (const [prop, value] of Object.entries(target)) {
        if (value !== undefined) {
          widgetRec[prop] = value
        }
      }
      const markDirty = widgetRec._markDirty as (() => void) | undefined
      if (markDirty) {
        markDirty()
      }
      onSettle?.()
      resolve()
      return
    }

    const initialValues: Record<string, number> = {}
    for (const prop of Object.keys(target)) {
      const current = widgetRec[prop]
      initialValues[prop] = typeof current === 'number' ? current : 0
    }

    let velocity = initialVelocity
    let position = 0
    const startTime = performance.now()
    let lastTime = startTime
    let settled = false

    const animateSpring = () => {
      if (settled) return

      const now = performance.now()
      const deltaTime = Math.min((now - lastTime) / 1000, 0.1) // Cap at 100ms
      lastTime = now

      // Spring physics
      const force = -stiffness * position - damping * velocity
      const acceleration = force / mass
      velocity += acceleration * deltaTime
      position += velocity * deltaTime

      // Check if settled
      if (
        Math.abs(position) < 0.01 &&
        Math.abs(velocity) < 0.01
      ) {
        settled = true
        for (const [prop, value] of Object.entries(target)) {
          if (value !== undefined) {
            widgetRec[prop] = value
          }
        }
        const markDirty = widgetRec._markDirty as (() => void) | undefined
        if (markDirty) {
          markDirty()
        }
        onSettle?.()
        resolve()
        return
      }

      // Apply position offset
      for (const [prop, to] of Object.entries(target)) {
        if (to === undefined) continue
        const from = initialValues[prop] ?? 0
        const current = from + (to - from) * position
        widgetRec[prop] = current
      }

      const markDirty = widgetRec._markDirty as (() => void) | undefined
      if (markDirty) {
        markDirty()
      }

      app.animation!.requestFrame(animateSpring)
    }

    app.animation.requestFrame(animateSpring)
  })
}

// ============================================================
// Transition API
// ============================================================

/**
 * Transition state manager for widgets.
 */
export class TransitionManager {
  private transitions: Map<string, AnimationConfig> = new Map()

  /**
   * Add a transition for a property.
   */
  add(property: AnimatableProperty, config: AnimationConfig): this {
    this.transitions.set(property, config)
    return this
  }

  /**
   * Apply a transition when a property changes.
   */
  async apply(widget: unknown, property: AnimatableProperty, toValue: number): Promise<void> {
    const config = this.transitions.get(property)
    if (!config) {
      // No transition, just set the value
      ;(widget as Record<string, unknown>)[property] = toValue
      const markDirty = (widget as Record<string, unknown>)._markDirty as (() => void) | undefined
      if (markDirty) {
        markDirty()
      }
      return Promise.resolve()
    }

    const widgetRec = widget as Record<string, unknown>
    const current = widgetRec[property]
    const from = typeof current === 'number' ? current : 0

    return animate(widget)
      .property(property, from, toValue)
      .duration(config.duration ?? 300)
      .delay(config.delay ?? 0)
      .easing(config.easing ?? 'easeOutQuad')
      .then(config.onComplete ?? (() => {}))
      .play()
  }

  /**
   * Remove a transition.
   */
  remove(property: AnimatableProperty): this {
    this.transitions.delete(property)
    return this
  }

  /**
   * Clear all transitions.
   */
  clear(): this {
    this.transitions.clear()
    return this
  }
}

/**
 * Create a transition manager for a widget.
 */
export function transition(_widget: unknown): TransitionManager {
  return new TransitionManager()
}

// ============================================================
// Main Animation Function
// ============================================================

/**
 * Create an animation builder for a widget.
 *
 * @param widget - The widget to animate
 * @returns Animation builder
 *
 * @example
 * ```typescript
 * const widget = text('Hello')
 * await animate(widget)
 *   .to({ opacity: 1, x: 10 })
 *   .duration(500)
 *   .easing('easeOutCubic')
 *   .play()
 * ```
 */
export function animate(widget: unknown): AnimationBuilder {
  return new AnimationBuilder(widget)
}

// ============================================================
// Utility Functions
// ============================================================

/**
 * Wait for a specified duration.
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Create a delayed animation.
 */
export function delayAnim(
  animation: () => Promise<void>,
  ms: number
): () => Promise<void> {
  return () => wait(ms).then(animation)
}

/**
 * Repeat an animation multiple times.
 */
export async function repeat(
  animation: () => Promise<void>,
  times: number
): Promise<void> {
  for (let i = 0; i < times; i++) {
    await animation()
  }
}

/**
 * Loop an animation forever (returns a cancel function).
 */
export function loop(
  animation: () => Promise<void>
): () => void {
  let running = true
  const run = async () => {
    while (running) {
      await animation()
    }
  }
  void run()

  return () => {
    running = false
  }
}
