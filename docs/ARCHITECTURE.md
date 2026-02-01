# Architecture

This document describes the architecture of @oxog/tui.

## Table of Contents

- [Overview](#overview)
- [Design Principles](#design-principles)
- [System Architecture](#system-architecture)
- [Component Layers](#component-layers)
- [Data Flow](#data-flow)
- [Widget System](#widget-system)
- [Plugin System](#plugin-system)
- [Rendering Pipeline](#rendering-pipeline)
- [Layout Engine](#layout-engine)
- [Event System](#event-system)

## Overview

@oxog/tui follows a micro-kernel architecture with a plugin-based extension system.

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Application                          │
├─────────────────────────────────────────────────────────────────┤
│                         Widget Layer                             │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐ │
│  │  Box   │  │  Text  │  │ Input  │  │ Table  │  │ Modal  │ │
│  └────────┘  └────────┘  └────────┘  └────────┘  └────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                         Plugin Layer                             │
│  ┌─────────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │   Renderer  │  │  Layout  │  │   Style  │  │   Input  │  │
│  │   Plugin    │  │  Plugin  │  │  Plugin  │  │  Plugin  │  │
│  └─────────────┘  └──────────┘  └──────────┘  └──────────┘  │
├─────────────────────────────────────────────────────────────────┤
│                          Kernel                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Event Bus  │  Render Loop  │  Plugin Registry  │  State  │ │
│  └────────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────┤
│                      Terminal I/O                                │
│              stdin │ stdout │ ANSI sequences │ TTY control       │
└─────────────────────────────────────────────────────────────────┘
```

## Design Principles

### 1. Separation of Concerns

Each component has a single, well-defined responsibility:

- **Kernel**: Application lifecycle and plugin coordination
- **Widgets**: UI components and user interaction
- **Plugins**: Cross-cutting concerns (rendering, layout, input)
- **Utils**: Reusable helper functions

### 2. Dependency Inversion

High-level modules don't depend on low-level modules. Both depend on abstractions.

```typescript
// Good: Plugin depends on abstraction
interface Renderer {
  render(buffer: Buffer): void
}

// Bad: Direct dependency on concrete implementation
import { ConcreteRenderer } from './renderer'
```

### 3. Open/Closed Principle

- Open for extension via plugins
- Closed for modification of core code

### 4. Single Source of Truth

- Node tree is the source of truth for UI state
- Event bus is the source of truth for application events
- Theme manager is the source of truth for styling

## System Architecture

### Directory Structure

```
src/
├── core/           # Core systems (buffer, renderer, screen, style, layout)
├── kernel/         # Application factory and lifecycle
├── plugins/        # Built-in plugins
├── widgets/        # Widget implementations
├── theme/          # Theme system and built-in themes
├── utils/          # Utility functions
├── types.ts        # Type definitions
├── index.ts        # Main export
└── constants.ts    # Constants
```

### Core Modules

| Module | Responsibility |
|--------|---------------|
| `buffer.ts` | Render buffer management |
| `renderer.ts` | Differential rendering to terminal |
| `screen.ts` | Terminal I/O and raw mode |
| `style.ts` | Style resolution and caching |
| `layout.ts` | Flexbox-like layout algorithm |

## Component Layers

### 1. Widget Layer

Widgets are the building blocks of UI. Each widget:

1. Extends `BaseNode`, `ContainerNode`, or `LeafNode`
2. Implements `render()` method
3. Provides chainable setters
4. Emits events on user interaction

```typescript
abstract class BaseNode implements Node {
  readonly id: string
  readonly type: string
  protected _parent: Node | null = null
  protected _children: Node[] = []
  protected _visible: boolean = true
  protected _dirty: boolean = true

  abstract render(buffer: Buffer, bounds: Bounds): void

  visible(value: boolean): this {
    this._visible = value
    this.markDirty()
    return this
  }

  markDirty(): void {
    this._dirty = true
    if (this._parent instanceof BaseNode) {
      this._parent.markDirty()
    }
  }
}
```

### 2. Plugin Layer

Plugins extend framework functionality:

```typescript
interface Plugin {
  name: string
  version: string
  dependencies?: string[]
  install(app: TUIApp): void
  destroy?(): void
}
```

### 3. Kernel Layer

The kernel manages:

- **Application lifecycle**: `start()`, `quit()`, `mount()`, `unmount()`
- **Plugin registry**: Loading and resolving plugin dependencies
- **Event bus**: EventEmitter for application events
- **Render loop**: Scheduling and executing renders

## Data Flow

### Render Cycle

```
┌─────────────────────────────────────────────────────────────┐
│                     Render Cycle                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. User Action  ─────────────────────────────────────┐    │
│     (Key press, mouse click)                              │    │
│                                                            │    │
│  2. Event Bus  ──────────────────────────────────────┐  │    │
│     Emit event to handlers                              │  │    │
│                                                     │  │    │
│  3. State Update  ────────────────────────────────┐ │  │    │
│     Widget state changes                           │ │  │    │
│                                                  │ │  │    │
│  4. Mark Dirty  ───────────────────────────────┐ │ │  │    │
│     Nodes marked for re-render                  │ │ │  │    │
│                                             │ │ │  │    │
│  5. Layout Pass  ─────────────────────────┐ │ │ │  │    │
│     Calculate bounds                         │ │ │  │    │
│                                           │ │ │ │  │    │
│  6. Style Pass  ──────────────────────┐ │ │ │ │  │    │
│     Resolve colors, attributes        │ │ │ │  │    │
│                                       │ │ │ │  │    │
│  7. Render Pass  ─────────────────┐ │ │ │ │  │    │
│     Draw to buffer                 │ │ │ │  │    │
│                                    │ │ │ │  │    │
│  8. Diff & Output  ─────────────┐ │ │ │ │  │    │
│     Compare with previous      │ │ │ │ │  │    │
│     Write changes to stdout    │ │ │ │ │  │    │
│                                  │ │ │ │  │    │
│                                  └─┴─┴─┴─┴────┘    │    │
│                                                      │    │
└──────────────────────────────────────────────────────┴────┘
```

### Input Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  stdin       │────▶│  InputParser  │────▶│  Event Bus   │
│  (raw bytes) │     │  (decode)     │     │  (emit)      │
└──────────────┘     └──────────────┘     └──────────────┘
                                                   │
                                                   ▼
                                          ┌──────────────┐
                                          │  Handlers    │
                                          │  (widgets,   │
                                          │   plugins)   │
                                          └──────────────┘
```

## Widget System

### Node Hierarchy

```
         Node (interface)
              │
              ├──▶ BaseNode (abstract class)
              │         │
              │         ├──▶ ContainerNode (abstract class)
              │         │         │
              │         │         ├──▶ BoxNode
              │         │         ├──▶ TabsNode
              │         │         └──▶ ... (containers)
              │         │
              │         └──▶ LeafNode (abstract class)
              │                   │
              │                   ├──▶ TextNode
              │                   ├──▶ InputNode
              │                   └──▶ ... (leaf widgets)
              │
              └──▶ ... (other node types)
```

### Widget Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    Widget Lifecycle                           │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. Factory Function                                         │
│     const box = box({ width: 10 })                          │
│     └──▶ Creates BoxNodeImpl instance                        │
│                                                               │
│  2. Configuration                                             │
│     box.padding(1).border('single')                          │
│     └──▶ Chainable setters update state                       │
│                                                               │
│  3. Mounting                                                  │
│     app.mount(box)                                           │
│     └──▶ Box added to node tree, parent reference set       │
│                                                               │
│  4. Layout                                                    │
│     Layout engine calculates bounds                          │
│     └──▶ Bounds stored in _bounds property                   │
│                                                               │
│  5. Rendering                                                 │
│     box.render(buffer, bounds)                              │
│     └──▶ Widget draws to buffer                               │
│                                                               │
│  6. Disposal                                                 │
│     box.dispose()                                            │
│     └──▶ Event listeners removed, references cleared         │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Plugin System

### Plugin Types

```
┌─────────────────────────────────────────────────────────────┐
│                      Plugin Categories                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Core Plugins (always loaded)                                │
│  ├── rendererPlugin  - Differential rendering                 │
│  ├── layoutPlugin    - Flexbox layout engine                 │
│  └── stylePlugin     - Theme and style resolution            │
│                                                               │
│  Input Plugins (optional)                                    │
│  ├── inputPlugin     - Keyboard input handling               │
│  ├── mousePlugin     - Mouse event handling                  │
│  └── focusPlugin     - Focus management                      │
│                                                               │
│  Enhancement Plugins (optional)                              │
│  ├── animationPlugin - Animation and tweening               │
│  ├── scrollPlugin    - Scrollable content                    │
│  ├── clipboardPlugin - Copy/paste support                    │
│  └── ...                                                  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Plugin Resolution

```
┌─────────────────────────────────────────────────────────────┐
│                 Plugin Dependency Resolution                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. Build Dependency Graph                                   │
│     ┌──────────────┐                                          │
│     │ inputPlugin  │                                          │
│     └──────┬───────┘                                          │
│            │                                                 │
│            │ depends on                                      │
│            ▼                                                 │
│     ┌──────────────┐                                          │
│     │ focusPlugin  │ ◀──┐                                    │
│     └──────────────┘    │ after                               │
│                         │                                     │
│     ┌──────────────┐    │                                     │
│     │routerPlugin  │────┘                                     │
│     └──────────────┘                                          │
│                                                               │
│  2. Topological Sort                                          │
│     ┌─ inputPlugin                                            │
│     ├─ focusPlugin                                            │
│     └─ routerPlugin                                           │
│                                                               │
│  3. Cycle Detection                                          │
│     If A depends on B and B depends on A:                   │
│     → Throw PluginError                                      │
│                                                               │
│  4. Load Order Validation                                     │
│     Validate "before" and "after" constraints                │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Rendering Pipeline

### Buffer Structure

```
┌─────────────────────────────────────────────────────────────┐
│                      Render Buffer                             │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Buffer: Cell[width × height]                                │
│                                                               │
│  Cell {                                                       │
│    char: string      // Single character                      │
│    fg: number        // Foreground color (packed RGBA)       │
│    bg: number        // Background color (packed RGBA)       │
│    attrs: number     // Style attributes (flags)            │
│  }                                                            │
│                                                               │
│  Example (10×5 buffer):                                      │
│  ┌───────────────────┐                                        │
│  │Hello World!      │ Row 0                                  │
│  │                   │ Row 1                                  │
│  │┌───────────────┐ │ Row 2                                  │
│  ││ Box content   │ │ Row 3                                  │
│  │└───────────────┘ │ Row 4                                  │
│  └───────────────────┘                                        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Differential Rendering

```
┌─────────────────────────────────────────────────────────────┐
│              Differential Rendering Process                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Frame N:                                                     │
│  ┌───┬───┬───┬───┐                                          │
│  │ A │ B │ C │ D │  Current buffer                           │
│  ├───┼───┼───┼───┤                                          │
│  │ E │ F │ G │ H │                                          │
│  └───┴───┴───┴───┘                                          │
│                                                               │
│  Frame N+1:                                                   │
│  ┌───┬───┬───┬───┐                                          │
│  │ A │ X │ C │ D │  Only cell (1,1) changed (B→X)       │
│  ├───┼───┼───┼───┤                                          │
│  │ E │ F │ Y │ H │  Only cell (2,2) changed (G→Y)       │
│  └───┴───┴───┴───┘                                          │
│                                                               │
│  Output:                                                      │
│  1. Move cursor to (1,1)                                     │
│  2. Set style for X                                          │
│  3. Write X                                                  │
│  4. Move cursor to (2,2)                                     │
│  5. Set style for Y                                          │
│  6. Write Y                                                  │
│                                                               │
│  Only changed cells are written to stdout!                   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Layout Engine

### Flexbox Algorithm

```
┌─────────────────────────────────────────────────────────────┐
│                  Flexbox Layout Algorithm                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. Measure Pass (bottom-up)                                 │
│     Calculate intrinsic sizes for all nodes                   │
│                                                               │
│  2. Constraint Pass                                          │
│     Apply min/max width/height constraints                   │
│                                                               │
│  3. Flex Pass                                                 │
│     Distribute available space based on flex values         │
│                                                               │
│  4. Position Pass                                            │
│     Calculate absolute positions for all nodes               │
│                                                               │
│  Example (row container):                                    │
│  ┌────────────────────────────────────┐                      │
│  │ Child1 (flex: 1) │ Child2 (flex: 2) │                      │
│  │     33%          │      66%        │                      │
│  └────────────────────────────────────┘                      │
│                                                               │
│  Example (column container):                                  │
│  ┌───────────────────┐                                        │
│  │ Child1 (flex: 1)  │                                        │
│  ├───────────────────┤                                        │
│  │ Child2 (flex: 2)  │                                        │
│  └───────────────────┘                                        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Layout Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `flexDirection` | `'row' \| 'column'` | `'column'` | Main axis direction |
| `justifyContent` | `'start' \| 'center' \| 'end' \| 'between' \| 'around'` | `'start'` | Main axis alignment |
| `alignItems` | `'start' \| 'center' \| 'end' \| 'stretch'` | `'stretch'` | Cross axis alignment |
| `flex` | `number` | `0` | Flex grow factor |
| `gap` | `number` | `0` | Spacing between children |
| `padding` | `Spacing` | `0` | Internal spacing |
| `margin` | `Spacing` | `0` | External spacing |

## Event System

### Event Bus

The event bus is implemented using `@oxog/emitter`:

```typescript
interface EventEmitter {
  on(event: string, handler: Function): () => void
  off(event: string, handler: Function): void
  emit(event: string, ...args: unknown[]): void
}
```

### Event Flow

```
┌─────────────────────────────────────────────────────────────┐
│                       Event Flow                              │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  1. Input Source                                             │
│     │                                                        │
│     ├──▶ stdin (keyboard)                                   │
│     └──▶ stdin (mouse)                                      │
│                                                               │
│  2. Input Plugin                                             │
│     │                                                        │
│     ├──▶ inputPlugin.parse()                                │
│     └──▶ mousePlugin.parse()                                │
│                                                               │
│  3. Event Bus                                                │
│     emit('key', KeyEvent)                                    │
│     emit('mouse', MouseEvent)                                │
│                                                               │
│  4. Handlers                                                 │
│     ├──▶ Widget handlers (focused widget)                   │
│     ├──▶ Plugin handlers (any subscribed plugin)            │
│     └──▶ User handlers (app.on('key', ...))                  │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Event Bubbling

Widgets can propagate events to parent widgets:

```typescript
class MyWidget extends LeafNode {
  handleKey(event: KeyEvent) {
    // Handle locally
    if (event.name === 'enter') {
      this.emit('submit', this.value)
      return true // Stop propagation
    }

    // Bubble to parent
    return false
  }
}
```

## Performance Considerations

### Dirty Tracking

Only dirty nodes are re-rendered:

```typescript
class BaseNode {
  protected _dirty: boolean = true

  markDirty(): void {
    this._dirty = true
    // Propagate to parent
    if (this._parent instanceof BaseNode) {
      this._parent.markDirty()
    }
  }
}
```

### Layout Caching

Layout results are cached until invalidated:

```typescript
interface LayoutCache {
  bounds: Bounds
  valid: boolean
}

class BaseNode {
  private _layoutCache: LayoutCache | null = null

  get bounds(): Bounds {
    if (this._layoutCache?.valid) {
      return this._layoutCache.bounds
    }
    // Recalculate
  }
}
```

### Style Caching

Computed styles are cached to avoid repeated calculations:

```typescript
interface StyleCache {
  fg: number
  bg: number
  attrs: number
  valid: boolean
}
```

## Extension Points

### Custom Widgets

Create new widgets by extending base classes:

```typescript
class MyCustomWidget extends LeafNode {
  readonly type = 'mycustom'

  render(buffer: Buffer, bounds: Bounds): void {
    // Custom rendering logic
  }
}

export function mycustom(props?: Props): MyCustomWidgetNode {
  return new MyCustomWidget(props) as unknown as MyCustomWidgetNode
}
```

### Custom Plugins

Create new plugins to add functionality:

```typescript
export function myPlugin(): Plugin {
  return {
    name: 'myPlugin',
    version: '1.0.0',
    install(app) {
      // Extend app functionality
    }
  }
}
```

### Custom Themes

Create custom themes by extending existing ones:

```typescript
import { createTheme, defaultTheme } from '@oxog/tui'

export const myTheme = createTheme('my', defaultTheme, {
  colors: {
    primary: '#ff00ff',
    background: '#000000'
  }
})
```

## See Also

- [Plugin Development Guide](./PLUGIN_DEVELOPMENT.md)
- [Performance Guide](./PERFORMANCE.md)
- [API Reference](./API.md)
- [Examples](../examples/)
