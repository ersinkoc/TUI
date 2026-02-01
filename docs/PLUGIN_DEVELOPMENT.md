# Plugin Development Guide

This guide explains how to create plugins for @oxog/tui.

## Table of Contents

- [What is a Plugin?](#what-is-a-plugin)
- [Plugin Structure](#plugin-structure)
- [Core Concepts](#core-concepts)
- [Creating a Plugin](#creating-a-plugin)
- [Plugin Lifecycle](#plugin-lifecycle)
- [Best Practices](#best-practices)
- [Examples](#examples)

## What is a Plugin?

A plugin is a modular extension that adds functionality to the TUI framework. Plugins can:

- Handle input events (keyboard, mouse)
- Extend rendering capabilities
- Add new layout algorithms
- Provide utility functions
- Integrate external services

## Plugin Structure

### Basic Plugin

```typescript
import type { Plugin, TUIApp } from '@oxog/tui'

interface MyPluginOptions {
  // Plugin configuration options
  enabled?: boolean
  config?: Record<string, unknown>
}

function myPlugin(options: MyPluginOptions = {}): Plugin {
  return {
    name: 'my-plugin',
    version: '1.0.0',

    install(app: TUIApp) {
      // Plugin initialization
      console.log('My plugin installed!')

      // Register event handlers
      app.on('key', (event) => {
        // Handle key events
      })
    },

    destroy() {
      // Cleanup
      console.log('My plugin destroyed!')
    }
  }
}
```

### Plugin with Dependencies

```typescript
function myAdvancedPlugin(options: MyPluginOptions = {}): Plugin {
  return {
    name: 'my-advanced-plugin',
    version: '1.0.0',

    // Required plugins - must be loaded before this plugin
    dependencies: ['inputPlugin', 'focusPlugin'],

    // Optional plugins - loaded before if available
    optionalDependencies: ['mousePlugin'],

    // Load order constraints
    after: ['rendererPlugin'],
    before: ['animationPlugin'],

    install(app: TUIApp) {
      // Safe to use dependencies
      const input = app.getPlugin('inputPlugin')
      const focus = app.getPlugin('focusPlugin')

      if (!input) {
        throw new Error('inputPlugin is required')
      }
    }
  }
}
```

## Core Concepts

### TUIApp Interface

The `TUIApp` object passed to `install()` provides:

```typescript
interface TUIApp {
  // Event system
  on<K extends keyof TUIEvents>(event: K, handler: TUIEvents[K]): () => void
  off<K extends keyof TUIEvents>(event: K, handler: TUIEvents[K]): void
  emit<K extends keyof TUIEvents>(event: K, ...args: Parameters<TUIEvents[K]>): void

  // Plugin management
  use(plugin: Plugin): this
  getPlugin<T extends Plugin>(name: string): T | undefined

  // Node management
  mount(node: Node): this
  unmount(): this

  // Lifecycle
  start(): this
  quit(): Promise<void>
  refresh(): this

  // State
  readonly width: number
  readonly height: number
  readonly root: Node | null
  readonly focused: Node | null
  readonly theme: Theme
  readonly isRunning: boolean
}
```

### Available Events

| Event | Handler Signature | Description |
|-------|-------------------|-------------|
| `key` | `(event: KeyEvent) => void` | Keyboard input |
| `mouse` | `(event: MouseEvent) => void` | Mouse input |
| `resize` | `(width: number, height: number) => void` | Terminal resize |
| `focus` | `(node: Node) => void` | Focus changed |
| `blur` | `(node: Node) => void` | Focus lost |
| `render` | `() => void` | After render |
| `error` | `(error: Error) => void` | Error occurred |

### Event Types

```typescript
interface KeyEvent {
  name: string        // 'a', 'enter', 'up', 'f1'
  sequence: string    // Raw escape sequence
  ctrl: boolean       // Control key
  alt: boolean        // Alt key
  shift: boolean      // Shift key
  meta: boolean       // Meta key
}

interface MouseEvent {
  x: number           // Column
  y: number           // Row
  button: 'left' | 'right' | 'middle' | 'none'
  action: 'press' | 'release' | 'move' | 'scroll'
  scroll?: 'up' | 'down'
  ctrl: boolean
  alt: boolean
  shift: boolean
}
```

## Creating a Plugin

### Example: Key Binding Plugin

```typescript
// src/plugins/keybindings.ts
import type { Plugin, TUIApp, KeyEvent } from '@oxog/tui'

interface KeyBinding {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  handler: () => void
}

interface KeyBindingsPluginOptions {
  bindings?: KeyBinding[]
}

interface KeyBindingsPluginAPI {
  bind(binding: KeyBinding): void
  unbind(key: string): void
}

export function keyBindingsPlugin(
  options: KeyBindingsPluginOptions = {}
): Plugin {
  const bindings = new Map<string, KeyBinding>()

  // Initialize with provided bindings
  options.bindings?.forEach(binding => {
    bindings.set(binding.key, binding)
  })

  return {
    name: 'keyBindingsPlugin',
    version: '1.0.0',
    dependencies: ['inputPlugin'],

    install(app: TUIApp) {
      const handler = (event: KeyEvent) => {
        const binding = bindings.get(event.name)
        if (binding) {
          binding.handler()
        }
      }

      app.on('key', handler)

      // Store handler for cleanup
      ;(app as any)._keyBindingsHandler = handler

      // Expose API
      ;(app as any).keyBindings = {
        bind(binding: KeyBinding) {
          bindings.set(binding.key, binding)
        },
        unbind(key: string) {
          bindings.delete(key)
        }
      }
    },

    destroy() {
      // Cleanup
    }
  }
}
```

### Example: Logging Plugin

```typescript
// src/plugins/logger.ts
import type { Plugin, TUIApp } from '@oxog/tui'

interface LoggerPluginOptions {
  level?: 'debug' | 'info' | 'warn' | 'error'
  prefix?: string
}

export function loggerPlugin(
  options: LoggerPluginOptions = {}
): Plugin {
  const { level = 'info', prefix = '[TUI]' } = options

  const levels = { debug: 0, info: 1, warn: 2, error: 3 }
  const currentLevel = levels[level]

  function log(level: string, ...args: unknown[]) {
    if (levels[level] >= currentLevel) {
      console.log(prefix, level.toUpperCase(), ...args)
    }
  }

  return {
    name: 'loggerPlugin',
    version: '1.0.0',

    install(app: TUIApp) {
      // Log all events
      app.on('key', (event) => log('debug', 'Key:', event.name))
      app.on('mouse', (event) => log('debug', 'Mouse:', event.action, event.x, event.y))
      app.on('resize', (w, h) => log('info', 'Resize:', w, 'x', h))
      app.on('focus', (node) => log('debug', 'Focus:', node.type))
      app.on('blur', (node) => log('debug', 'Blur:', node.type))
      app.on('render', () => log('debug', 'Render'))
      app.on('error', (error) => log('error', 'Error:', error.message))

      // Expose logger API
      ;(app as any).logger = {
        debug: (...args: unknown[]) => log('debug', ...args),
        info: (...args: unknown[]) => log('info', ...args),
        warn: (...args: unknown[]) => log('warn', ...args),
        error: (...args: unknown[]) => log('error', ...args)
      }
    }
  }
}
```

### Example: Widget Extension Plugin

```typescript
// src/plugins/widget-extensions.ts
import type { Plugin, TUIApp, BoxNode } from '@oxog/tui'

declare module '@oxog/tui' {
  interface BoxNode {
    // Extend BoxNode with new methods
    gradient(colors: string[]): this
    glow(enabled: boolean): this
  }
}

export function widgetExtensionsPlugin(): Plugin {
  return {
    name: 'widgetExtensionsPlugin',
    version: '1.0.0',

    install(app: TUIApp) {
      // Extend box widget
      const originalBox = app.getPlugin<any>('box')

      if (originalBox) {
        // Add new methods via prototype or wrapper
        console.log('Widget extensions loaded')
      }
    }
  }
}
```

## Plugin Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    Plugin Lifecycle                          │
├─────────────────────────────────────────────────────────────┤
│  1. Construction                                             │
│     └─ Plugin factory function called with options          │
│                                                              │
│  2. Registration                                             │
│     ├─ Dependency validation                                 │
│     ├─ Load order resolution                                 │
│     └─ install() called                                     │
│                                                              │
│  3. Active                                                  │
│     ├─ Event handlers active                                │
│     ├─ Middleware processing                                │
│     └─ API methods available                                │
│                                                              │
│  4. Destruction                                             │
│     ├─ destroy() called                                     │
│     ├─ Event listeners removed                              │
│     └─ Resources freed                                     │
└─────────────────────────────────────────────────────────────┘
```

### Lifecycle Hooks

```typescript
interface Plugin {
  name: string
  version: string

  // Required: Called when plugin is installed
  install(app: TUIApp): void

  // Optional: Called before each render
  beforeRender?(): void

  // Optional: Called to render content
  render?(root: Node): void

  // Optional: Called after each render
  afterRender?(): void

  // Optional: Called on terminal resize
  onResize?(width: number, height: number): void

  // Optional: Called during app destruction
  destroy?(): void
}
```

## Best Practices

### 1. Naming Conventions

```typescript
// Good
export function myFeaturePlugin(options?: MyFeatureOptions): Plugin {
  return {
    name: 'myFeaturePlugin',  // camelCase, descriptive
    version: '1.0.0',
    install(app) { /* ... */ }
  }
}

// Bad
export function plugin(opts: any): Plugin {
  return {
    name: 'plugin',  // Too generic
    version: '1.0.0',
    install(app) { /* ... */ }
  }
}
```

### 2. Error Handling

```typescript
export function myPlugin(options: MyPluginOptions = {}): Plugin {
  return {
    name: 'myPlugin',
    version: '1.0.0',

    install(app: TUIApp) {
      try {
        // Plugin initialization
      } catch (error) {
        console.error(`[myPlugin] Installation failed:`, error)
        throw error
      }
    },

    render(root) {
      try {
        // Render logic
      } catch (error) {
        // Log but don't crash
        console.error(`[myPlugin] Render error:`, error)
      }
    }
  }
}
```

### 3. Dependency Management

```typescript
export function myPlugin(options: MyPluginOptions = {}): Plugin {
  return {
    name: 'myPlugin',
    version: '1.0.0',

    // Always declare dependencies
    dependencies: ['requiredPlugin'],

    // Use optionalDependencies for nice-to-haves
    optionalDependencies: ['optionalPlugin'],

    install(app: TUIApp) {
      // Check for required dependencies
      const required = app.getPlugin('requiredPlugin')
      if (!required) {
        throw new Error('requiredPlugin is required by myPlugin')
      }

      // Check for optional dependencies
      const optional = app.getPlugin('optionalPlugin')
      if (optional) {
        // Use optional plugin
      } else {
        // Fallback behavior
      }
    }
  }
}
```

### 4. Event Cleanup

```typescript
export function myPlugin(options: MyPluginOptions = {}): Plugin {
  let unsubscribe: (() => void) | null = null

  return {
    name: 'myPlugin',
    version: '1.0.0',

    install(app: TUIApp) {
      // Store unsubscribe function
      unsubscribe = app.on('key', (event) => {
        // Handle event
      })
    },

    destroy() {
      // Clean up event listener
      unsubscribe?.()
      unsubscribe = null
    }
  }
}
```

### 5. State Management

```typescript
export function statefulPlugin(options: StatefulOptions = {}): Plugin {
  const state = {
    count: 0,
    data: new Map<string, unknown>()
  }

  return {
    name: 'statefulPlugin',
    version: '1.0.0',

    install(app: TUIApp) {
      // Expose state API
      ;(app as any).stateful = {
        get(key: string) {
          return state.data.get(key)
        },
        set(key: string, value: unknown) {
          state.data.set(key, value)
        },
        increment() {
          state.count++
        },
        getCount() {
          return state.count
        }
      }
    },

    destroy() {
      // Clear state
      state.data.clear()
    }
  }
}
```

## Examples

### Complete Example: Toast Notification Plugin

```typescript
// src/plugins/toast.ts
import type { Plugin, TUIApp, BoxNode, TextNode } from '@oxog/tui'

interface ToastOptions {
  message: string
  duration?: number
  type?: 'info' | 'success' | 'warning' | 'error'
}

interface ToastPluginAPI {
  show(options: ToastOptions): void
  info(message: string): void
  success(message: string): void
  warning(message: string): void
  error(message: string): void
}

export function toastPlugin(): Plugin {
  const toasts: Array<{ message: string; timeout: NodeJS.Timeout }> = []

  return {
    name: 'toastPlugin',
    version: '1.0.0',
    dependencies: ['rendererPlugin'],

    install(app: TUIApp) {
      const api: ToastPluginAPI = {
        show({ message, duration = 3000, type = 'info' }) {
          // Create toast notification
          console.log(`[${type.toUpperCase()}] ${message}`)

          // Auto-dismiss after duration
          const timeout = setTimeout(() => {
            // Remove toast
          }, duration)

          toasts.push({ message, timeout })
        },

        info(message: string) {
          this.show({ message, type: 'info' })
        },

        success(message: string) {
          this.show({ message, type: 'success' })
        },

        warning(message: string) {
          this.show({ message, type: 'warning' })
        },

        error(message: string) {
          this.show({ message, type: 'error' })
        }
      }

      // Expose API
      ;(app as any).toast = api
    },

    destroy() {
      // Clear all toasts
      toasts.forEach(({ timeout }) => clearTimeout(timeout))
      toasts.length = 0
    }
  }
}
```

### Using Custom Plugins

```typescript
import { tui, box, text } from '@oxog/tui'
import { standardPlugins } from '@oxog/tui/plugins'
import { toastPlugin } from './plugins/toast'
import { keyBindingsPlugin } from './plugins/keybindings'

// Create app with custom plugins
const app = tui({
  plugins: [
    ...standardPlugins(),
    toastPlugin(),
    keyBindingsPlugin({
      bindings: [
        { key: 'q', handler: () => app.quit() },
        { key: 'r', ctrl: true, handler: () => app.refresh() }
      ]
    })
  ]
})

// Use custom plugin API
app.toast.info('Application started')
app.toast.success('Ready!')

// Start
app.mount(box().add(text('Hello!')))
app.start()
```

## Testing Plugins

```typescript
// tests/plugins/myplugin.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { tui } from '@oxog/tui'
import { standardPlugins } from '@oxog/tui/plugins'
import { myPlugin } from '@oxog/tui/plugins/myplugin'

describe('MyPlugin', () => {
  let app: ReturnType<typeof tui>

  beforeEach(() => {
    app = tui({
      plugins: [...standardPlugins(), myPlugin()]
    })
  })

  afterEach(async () => {
    if (app.isRunning) {
      await app.quit()
    }
  })

  it('should install successfully', () => {
    expect(app.getPlugin('myPlugin')).toBeDefined()
  })

  it('should expose API', () => {
    expect((app as any).myApi).toBeDefined()
  })

  it('should handle events', () => {
    let eventFired = false
    app.on('customEvent', () => {
      eventFired = true
    })

    app.emit('customEvent')
    expect(eventFired).toBe(true)
  })
})
```

## Advanced Topics

### Plugin Communication

Plugins can communicate with each other through the app instance:

```typescript
export function pluginA(): Plugin {
  return {
    name: 'pluginA',
    version: '1.0.0',

    install(app) {
      // Store data for other plugins
      ;(app as any).sharedData = { value: 42 }
    }
  }
}

export function pluginB(): Plugin {
  return {
    name: 'pluginB',
    version: '1.0.0',

    install(app) {
      // Access data from pluginA
      const data = (app as any).sharedData
      console.log('Shared value:', data?.value)
    }
  }
}
```

### Middleware Pattern

```typescript
export function middlewarePlugin(): Plugin {
  const middleware: Array<(ctx: any, next: () => void) => void> = []

  return {
    name: 'middlewarePlugin',
    version: '1.0.0',

    install(app) {
      ;(app as any).use = (fn: (ctx: any, next: () => void) => void) => {
        middleware.push(fn)
      }

      app.on('render', () => {
        const ctx = { app }
        let index = 0

        function next() {
          if (index < middleware.length) {
            middleware[index++](ctx, next)
          }
        }

        next()
      })
    }
  }
}
```

## Resources

- [API Reference](./API.md)
- [Examples](../examples/)
- [Contributing Guide](../CONTRIBUTING.md)
- [Issue Tracker](https://github.com/ersinkoc/tui/issues)
