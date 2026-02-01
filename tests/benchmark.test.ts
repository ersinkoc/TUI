/**
 * @oxog/tui - Benchmark Tests
 * @packageDocumentation
 *
 * Performance benchmark tests for the TUI framework.
 * Run with: npm run test:bench
 */

import { describe, bench, beforeAll } from 'vitest'
import { createBuffer } from '@oxog/tui'
import { box, text } from '@oxog/tui/widgets'
import { box as createBox, text as createText } from '@oxog/tui'
import { stringWidth, truncateToWidth, wrapText, splitGraphemes } from '@oxog/tui'
import { parseColor, packColor, unpackColor, blendColors } from '@oxog/tui'
import { matchKey, isPrintable, parseKeyPattern } from '@oxog/tui'

// Type alias for Buffer
type Buffer = ReturnType<typeof createBuffer>

// ============================================================
// Benchmark Configuration
// ============================================================

const ITERATIONS = {
  small: 100,
  medium: 1000,
  large: 10000,
  xlarge: 100000
}

// ============================================================
// Buffer Benchmarks
// ============================================================

describe('Buffer: Creation', () => {
  bench('create 80x24 buffer', () => {
    createBuffer(80, 24)
  })

  bench('create 200x50 buffer', () => {
    createBuffer(200, 50)
  })

  bench('create and fill buffer', () => {
    const buf = createBuffer(80, 24)
    buf.fill({ char: ' ', fg: 0xffffff, bg: 0x000000 })
  })
})

describe('Buffer: Cell Operations', () => {
  let buffer: Buffer

  beforeAll(() => {
    buffer = createBuffer(80, 24)
  })

  bench('set single cell', () => {
    buffer.set(10, 10, { char: 'X', fg: 0xff0000 })
  })

  bench('set 100 cells', () => {
    for (let i = 0; i < 100; i++) {
      buffer.set(i % 80, Math.floor(i / 80), { char: 'X', fg: 0xff0000 })
    }
  })

  bench('get single cell', () => {
    buffer.get(10, 10)
  })

  bench('copy buffer region', () => {
    const src = new Buffer(40, 12)
    buffer.copy(0, 0, src, 0, 0, 40, 12)
  })
})

describe('Buffer: Text Operations', () => {
  let buffer: Buffer

  beforeAll(() => {
    buffer = createBuffer(80, 24)
  })

  bench('write short text (10 chars)', () => {
    buffer.write(0, 0, 'Hello World', 0xffffff)
  })

  bench('write long text (100 chars)', () => {
    buffer.write(0, 0, 'A'.repeat(100), 0xffffff)
  })

  bench('write text with wide characters', () => {
    buffer.write(0, 0, '你好世界Hello世界', 0xffffff)
  })

  bench('write text with emojis', () => {
    buffer.write(0, 0, 'Hello 😀 🎉 🚀 World', 0xffffff)
  })
})

// ============================================================
// Unicode/String Benchmarks
// ============================================================

describe('Unicode: String Width', () => {
  bench('ASCII string width', () => {
    stringWidth('Hello World! This is a test.')
  })

  bench('wide character string width', () => {
    stringWidth('你好世界Hello世界测试')
  })

  bench('emoji string width', () => {
    stringWidth('Hello 😀 🎉 🚀 👍 💻')
  })

  bench('mixed string width (long)', () => {
    stringWidth('Hello 你好 😀 World 🎉 Test 测试 🚀 End!')
  })
})

describe('Unicode: Text Operations', () => {
  const longText = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(10)

  bench('truncate short text', () => {
    truncateToWidth('Hello World', 10)
  })

  bench('truncate long text', () => {
    truncateToWidth(longText, 50)
  })

  bench('wrap text', () => {
    wrapText(longText, 40)
  })

  bench('split graphemes (ASCII)', () => {
    splitGraphemes('Hello World')
  })

  bench('split graphemes (emoji)', () => {
    splitGraphemes('Hello 👨‍👩‍👧‍👦 🚀 🎉')
  })
})

// ============================================================
// Color Benchmarks
// ============================================================

describe('Color: Parsing', () => {
  bench('parse hex color', () => {
    parseColor('#ff0000')
  })

  bench('parse hex color with alpha', () => {
    parseColor('#ff000080')
  })

  bench('parse rgb color', () => {
    parseColor('rgb(255, 0, 0)')
  })

  bench('parse rgba color', () => {
    parseColor('rgba(255, 0, 0, 0.5)')
  })

  bench('parse named color', () => {
    parseColor('red')
  })
})

describe('Color: Operations', () => {
  bench('pack color', () => {
    packColor(255, 0, 0)
  })

  bench('unpack color', () => {
    unpackColor(0xff0000ff)
  })

  bench('blend colors (overlay)', () => {
    blendColors(0xff000080, 0x00ff00ff, 'normal')
  })
})

// ============================================================
// Key Parsing Benchmarks
// ============================================================

describe('Keys: Matching', () => {
  bench('match simple key', () => {
    matchKey({ name: 'a', ctrl: false, alt: false, shift: false }, 'a')
  })

  bench('match ctrl key', () => {
    matchKey({ name: 'c', ctrl: true, alt: false, shift: false }, 'ctrl+c')
  })

  bench('match complex key', () => {
    matchKey({ name: 's', ctrl: true, alt: true, shift: false }, 'ctrl+alt+s')
  })

  bench('isPrintable check', () => {
    isPrintable('a')
  })

  bench('parse key pattern', () => {
    parseKeyPattern('ctrl+shift+s')
  })
})

// ============================================================
// Widget Creation Benchmarks
// ============================================================

describe('Widgets: Creation', () => {
  bench('create empty box', () => {
    box()
  })

  bench('create text widget', () => {
    text('Hello World')
  })

  bench('create box with children', () => {
    box().add(text('Child 1')).add(text('Child 2')).add(text('Child 3'))
  })

  bench('create nested boxes', () => {
    box().add(
      box().add(
        box().add(text('Deep'))
      )
    )
  })
})

describe('Widgets: Style Operations', () => {
  let widget: ReturnType<typeof createBox>

  beforeAll(() => {
    widget = createBox()
  })

  bench('apply single style', () => {
    widget.fg('#ff0000')
  })

  bench('apply multiple styles', () => {
    widget.fg('#ff0000').bg('#0000ff').bold(true).underline(true)
  })

  bench('apply layout styles', () => {
    widget.width(100).height(50).padding(5).margin(2)
  })
})

// ============================================================
// Complex Scenario Benchmarks
// ============================================================

describe('Scenarios: Dashboard Layout', () => {
  bench('create simple dashboard structure', () => {
    const root = createBox()
      .width(80)
      .height(24)
      .flexDirection('column')

    const header = createBox().height(3).add(createText('Header'))
    const main = createBox().flex(1)
    const footer = createBox().height(2).add(createText('Footer'))

    root.add(header).add(main).add(footer)
  })

  bench('create complex nested layout', () => {
    const root = createBox()
      .width(120)
      .height(40)
      .flexDirection('row')

    const sidebar = createBox()
      .width(20)
      .flexDirection('column')
      .add(createText('Sidebar'))

    const content = createBox()
      .flex(1)
      .flexDirection('column')

    const header = createBox().height(3)
    const body = createBox().flex(1)
    const footer = createBox().height(2)

    content.add(header).add(body).add(footer)
    root.add(sidebar).add(content)
  })
})

describe('Scenarios: Table Widget', () => {
  bench('create table with 10 columns, 100 rows', () => {
    // Simulate table creation
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: i,
      name: `Item ${i}`,
      value: Math.random() * 1000,
      active: i % 2 === 0
    }))
  })
})

// ============================================================
// Performance Regression Tests
// ============================================================

describe('Performance: Regression Tests', () => {
  // These tests establish baseline performance
  // If they significantly degrade, it indicates a regression

  bench('baseline: buffer fill 80x24 (should be < 1ms)', () => {
    const buf = createBuffer(80, 24)
    buf.fill({ char: ' ', fg: 0xffffff, bg: 0x000000 })
  }, { iterations: ITERATIONS.medium, time: 100 })

  bench('baseline: string width calculation (should be < 0.1ms)', () => {
    stringWidth('Hello World 你好 😀')
  }, { iterations: ITERATIONS.large, time: 100 })

  bench('baseline: color parsing (should be < 0.1ms)', () => {
    parseColor('#ff0000')
  }, { iterations: ITERATIONS.large, time: 100 })
})

// ============================================================
// Memory Stress Tests
// ============================================================

describe('Memory: Stress Tests', () => {
  bench('create 1000 small buffers', () => {
    const buffers = []
    for (let i = 0; i < 1000; i++) {
      buffers.push(createBuffer(20, 10))
    }
  })

  bench('create large buffer 500x200', () => {
    createBuffer(500, 200)
  })

  bench('fill large buffer 500x200', () => {
    const buf = createBuffer(500, 200)
    buf.fill({ char: 'X', fg: 0xffffff, bg: 0x000000 })
  })
})

// ============================================================
// Throughput Tests
// ============================================================

describe('Throughput: Text Rendering', () => {
  const paragraphs = Array.from({ length: 50 }, () =>
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' +
    'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
  ).join('\n')

  bench('process and wrap long text', () => {
    wrapText(paragraphs, 80)
  })

  bench('truncate long text repeatedly', () => {
    for (let i = 0; i < 100; i++) {
      truncateToWidth(paragraphs, 40 + i)
    }
  })
})

describe('Throughput: Color Blending', () => {
  const colors = Array.from({ length: 1000 }, () =>
    Math.floor(Math.random() * 0xffffff)
  )

  bench('blend 1000 random colors', () => {
    for (let i = 0; i < colors.length; i++) {
      blendColors(colors[i], 0xffffff, 'normal')
    }
  })
})
