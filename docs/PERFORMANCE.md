# Performance Guide

This guide covers performance considerations and optimization techniques for @oxog/tui applications.

## Table of Contents

- [Performance Goals](#performance-goals)
- [Rendering Performance](#rendering-performance)
- [Layout Performance](#layout-performance)
- [Memory Management](#memory-management)
- [Event Handling](#event-handling)
- [Widget Optimization](#widget-optimization)
- [Profiling](#profiling)
- [Best Practices](#best-practices)

## Performance Goals

| Metric | Target | Notes |
|--------|--------|-------|
| First render | < 16ms | Time to first frame |
| Subsequent renders | < 8ms | Time to update after state change |
| Layout pass | < 2ms | For 100 nodes |
| Memory per cell | ~16 bytes | Including overhead |
| Idle CPU | < 1% | When not rendering |
| Frame rate | 30-60 FPS | Configurable via `fps` option |

## Rendering Performance

### Differential Rendering

@oxog/tui uses differential rendering to minimize terminal output:

```typescript
// Only changed cells are written to stdout
┌─────────────────────────────────────────┐
│  Frame N:     Frame N+1:    Output:    │
│  ┌───┬───┐    ┌───┬───┐                │
│  │ A │ B │    │ A │ X │    cursor to (1,1)│
│  ├───┼───┤    ├───┼───┤    set style      │
│  │ C │ D │    │ C │ D │    write 'X'     │
│  └───┴───┘    └───┴───┘                │
│     Only cell (1,1) changed            │
└─────────────────────────────────────────┘
```

### Minimize Re-renders

Only mark nodes as dirty when necessary:

```typescript
// Bad: Always marks dirty
class BadWidget extends LeafNode {
  setValue(value: string) {
    this._value = value
    this.markDirty() // Always re-renders
  }
}

// Good: Only marks dirty when value changes
class GoodWidget extends LeafNode {
  setValue(value: string) {
    if (this._value !== value) {
      this._value = value
      this.markDirty()
    }
  }
}
```

### Batch Updates

Group multiple state changes into a single render:

```typescript
// Bad: Multiple renders
widget.setValue('a')   // Render 1
widget.setColor('red') // Render 2
widget.setVisible(true) // Render 3

// Good: Single render
widget
  .setValue('a')
  .setColor('red')
  .setVisible(true) // Single render
```

### Use `requestRender` Instead of Direct Updates

```typescript
// Let the framework schedule renders efficiently
app.on('data', (data) => {
  // Multiple updates happen here
  widget1.update(data.part1)
  widget2.update(data.part2)
  // Framework handles render scheduling
})
```

## Layout Performance

### Layout Caching

Layout results are cached until invalidated:

```typescript
class BaseNode {
  private _layoutCache: {
    bounds: Bounds
    availableWidth: number
    availableHeight: number
  } | null = null

  get bounds(): Bounds {
    // Return cached if available
    if (this._layoutCache) {
      return this._layoutCache.bounds
    }
    // Calculate layout
  }
}
```

### Optimize Deep Hierarchies

Deep node hierarchies can slow down layout:

```typescript
// Bad: Very deep hierarchy
box()
  .add(box()
    .add(box()
      .add(box()
        .add(text('Deep nesting')))))

// Good: Flatten where possible
box({ flexDirection: 'row' })
  .add(text('Item 1'))
  .add(text('Item 2'))
  .add(text('Item 3'))
```

### Use Fixed Dimensions Where Possible

```typescript
// Bad: All dimensions require calculation
const container = box() // Size determined by children

// Good: Fixed size skips calculation
const container = box({ width: 50, height: 20 })
```

### Minimize Layout Passes

Layout passes are expensive. Minimize them:

```typescript
// Bad: Triggers layout on every property change
widget.width(100)
widget.height(50)
widget.flex(1) // 3 layout passes

// Good: Configure once
widget.width(100).height(50).flex(1) // 1 layout pass
```

## Memory Management

### Object Pooling

Reuse objects to reduce GC pressure:

```typescript
// Cell object pool
const cellPool: Cell[] = []

function acquireCell(): Cell {
  return cellPool.pop() || { char: ' ', fg: 0, bg: 0, attrs: 0 }
}

function releaseCell(cell: Cell): void {
  cellPool.push(cell)
}
```

### Avoid Memory Leaks

Clean up event listeners and references:

```typescript
class MyWidget extends LeafNode {
  private _interval: NodeJS.Timeout | null = null

  startAnimation() {
    this._interval = setInterval(() => {
      this.update()
    }, 100)
  }

  dispose() {
    // Always clean up
    if (this._interval) {
      clearInterval(this._interval)
      this._interval = null
    }
  }
}
```

### Limit Buffer Size

Large buffers consume more memory:

```typescript
// Bad: Unbounded growth
const buffer = createBuffer(10000, 10000)

// Good: Use terminal dimensions
const { width, height } = getTerminalSize()
const buffer = createBuffer(width, height)
```

## Event Handling

### Event Throttling

Throttle high-frequency events:

```typescript
class ThrottledHandler {
  private _lastCall = 0
  private _threshold = 16 // ~60fps

  handle(event: Event) {
    const now = Date.now()
    if (now - this._lastCall >= this._threshold) {
      this._lastCall = now
      this._process(event)
    }
  }
}
```

### Event Delegation

Use event delegation for multiple similar widgets:

```typescript
// Bad: Individual handlers
items.forEach(item => {
  item.on('click', handleClick)
})

// Good: Single delegated handler
container.on('click', (e) => {
  if (e.target instanceof ListItem) {
    handleClick(e)
  }
})
```

### Cleanup Event Listeners

Always remove event listeners when disposing:

```typescript
class MyWidget extends LeafNode {
  private _unsubscribes: Array<() => void> = []

  install(app: TUIApp) {
    const unsub1 = app.on('key', this.handleKey)
    const unsub2 = app.on('mouse', this.handleMouse)

    this._unsubscribes.push(unsub1, unsub2)
  }

  dispose() {
    this._unsubscribes.forEach(unsub => unsub())
    this._unsubscribes = []
  }
}
```

## Widget Optimization

### Lazy Rendering

Only render visible content:

```typescript
class VirtualListWidget extends LeafNode {
  render(buffer: Buffer, bounds: Bounds) {
    const { scrollTop, viewportHeight } = this._state

    // Only render visible items
    const firstVisible = Math.floor(scrollTop / this._itemHeight)
    const lastVisible = firstVisible + Math.ceil(viewportHeight / this._itemHeight)

    for (let i = firstVisible; i <= lastVisible; i++) {
      this.renderItem(buffer, i)
    }
  }
}
```

### Content Caching

Cache expensive computations:

```typescript
class ExpensiveWidget extends LeafNode {
  private _cache: Map<string, string> = new Map()

  render(buffer: Buffer, bounds: Bounds) {
    const key = this._getCacheKey()

    if (!this._cache.has(key)) {
      this._cache.set(key, this._computeExpensive())
    }

    buffer.write(bounds.x, bounds.y, this._cache.get(key)!, {})
  }
}
```

### Avoid String Concatenation in Loops

```typescript
// Bad: Creates many intermediate strings
let result = ''
for (const item of items) {
  result += item.text // New string each iteration
}

// Good: Array join
const parts = []
for (const item of items) {
  parts.push(item.text)
}
const result = parts.join('')
```

## Profiling

### Built-in Profiling

Use the debug mode for profiling:

```typescript
const app = tui({
  debug: true, // Enable debug mode
  fps: 60
})
```

### Manual Timing

Time critical operations:

```typescript
function timeOperation<T>(name: string, fn: () => T): T {
  const start = performance.now()
  const result = fn()
  const elapsed = performance.now() - start
  console.log(`[perf] ${name}: ${elapsed.toFixed(2)}ms`)
  return result
}

// Usage
timeOperation('layout', () => {
  layoutEngine.compute(root, width, height)
})
```

### Memory Profiling

Monitor memory usage:

```typescript
function logMemoryUsage() {
  const usage = process.memoryUsage()
  console.log({
    heapUsed: `${(usage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
    heapTotal: `${(usage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
    external: `${(usage.external / 1024 / 1024).toFixed(2)} MB`
  })
}

setInterval(logMemoryUsage, 5000)
```

## Best Practices

### 1. Minimize DOM Operations

Batch terminal writes:

```typescript
// Bad: Multiple writes
process.stdout.write('\x1b[1;1H') // Move cursor
process.stdout.write('\x1b[31m')     // Set red
process.stdout.write('X')           // Write char

// Good: Single write
process.stdout.write('\x1b[1;1H\x1b[31mX')
```

### 2. Use Appropriate Data Structures

Choose efficient data structures:

```typescript
// Bad: Array for lookups
const items = ['a', 'b', 'c']
if (items.includes('x')) { /* O(n) */ }

// Good: Set for lookups
const items = new Set(['a', 'b', 'c'])
if (items.has('x')) { /* O(1) */ }
```

### 3. Avoid Premature Optimization

Profile first, optimize second:

```typescript
// 1. Write clear, correct code
function processData(data: string[]): string[] {
  return data.map(s => s.toUpperCase()).filter(s => s.length > 3)
}

// 2. Profile
// 3. If needed, optimize
function processData(data: string[]): string[] {
  const result: string[] = []
  for (const s of data) {
    if (s.length > 3) {
      result.push(s.toUpperCase())
    }
  }
  return result
}
```

### 4. Use Virtual Scrolling

For large datasets, use virtual scrolling:

```typescript
const list = list({
  items: hugeArray,           // 100,000+ items
  virtualScroll: true,        // Enable virtualization
  pageSize: 20,               // Only render 20 items
  buffer: 5                   // 5 item buffer
})
```

### 5. Optimize Hot Paths

Focus optimization on frequently executed code:

```typescript
// This is called 60 times per second
class RenderLoop {
  tick() {
    // Critical path - optimize this
    const dirtyNodes = this._getDirtyNodes()

    for (const node of dirtyNodes) {
      node.render(this._buffer, node.bounds)
    }

    this._writeToTerminal()
  }
}
```

## Performance Checklist

Before deploying, ensure:

- [ ] No memory leaks (check with `--inspect`)
- [ ] Event listeners cleaned up
- [ ] No unnecessary re-renders
- [ ] Layout is optimized (not too deep)
- [ ] Using appropriate data structures
- [ ] Hot paths are optimized
- [ ] Frame rate meets target (30-60 FPS)
- [ ] CPU usage is low when idle
- [ ] Memory usage is stable over time

## Tools

### Memory Profiling

```bash
# Run with Node.js inspector
node --inspect your-app.js

# Open Chrome DevTools
# Navigate to chrome://inspect
# Connect to Node process
# Take heap snapshot
```

### CPU Profiling

```bash
# Profile CPU usage
node --prof your-app.js

# Process profile
node --prof-process isolate-*.log > processed.txt
```

### Benchmarking

Use the built-in benchmark test suite:

```bash
npm run benchmark
```

## See Also

- [Architecture](./ARCHITECTURE.md)
- [Accessibility](./ACCESSIBILITY.md)
- [Plugin Development](./PLUGIN_DEVELOPMENT.md)
