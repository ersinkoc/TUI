# Accessibility Guide

This guide covers accessibility considerations for @oxog/tui applications.

## Table of Contents

- [Overview](#overview)
- [Visual Accessibility](#visual-accessibility)
- [Keyboard Accessibility](#keyboard-accessibility)
- [Screen Reader Support](#screen-reader-support)
- [Color Accessibility](#color-accessibility)
- [Text Accessibility](#text-accessibility)
- [Focus Management](#focus-management)
- [High Contrast Mode](#high-contrast-mode)

## Overview

Terminal UI applications have unique accessibility challenges. This guide helps you build more accessible TUI applications.

### Why Accessibility Matters

- **Inclusivity**: Users with visual impairments should be able to use your app
- **Flexibility**: Users may have different preferences and needs
- **Legal**: Some regions require accessibility support
- **Quality**: Accessible apps are generally better designed

## Visual Accessibility

### High Contrast Themes

@oxog/tui includes built-in high contrast theme:

```typescript
import { tui } from '@oxog/tui'
import { highContrastTheme } from '@oxog/tui/theme'

const app = tui({
  theme: highContrastTheme
})
```

### Custom High Contrast Theme

Create your own high contrast theme:

```typescript
import { createTheme, defaultTheme } from '@oxog/tui'

export const customHighContrastTheme = createTheme(
  'custom-high-contrast',
  defaultTheme,
  {
    colors: {
      primary: '#FFFF00',      // Yellow
      secondary: '#00FFFF',    // Cyan
      background: '#000000',   // Black
      surface: '#000000',
      text: '#FFFFFF',          // White
      textMuted: '#C0C0C0',
      border: '#FFFFFF',
      error: '#FF0000',         // Red
      warning: '#FFFF00',       // Yellow
      success: '#00FF00',       // Green
      info: '#00FFFF'           // Cyan
    }
  }
)
```

### Font Scaling

Support larger font sizes:

```typescript
const app = tui({
  fontSize: 'large', // 'small' | 'medium' | 'large' | 'xlarge'
  // Or custom size
  customFontSize: 18
})
```

## Keyboard Accessibility

### Keyboard Navigation

Ensure all features are accessible via keyboard:

```typescript
app.on('key', (event) => {
  switch (event.name) {
    case 'tab':
      // Move to next widget
      focusManager.next()
      break
    case 'shift+tab':
      // Move to previous widget
      focusManager.previous()
      break
    case 'enter':
    case ' ':
      // Activate focused widget
      focusManager.activate()
      break
    case 'escape':
      // Cancel/Close
      focusManager.cancel()
      break
  }
})
```

### Keyboard Shortcuts

Provide documented keyboard shortcuts:

```typescript
// Display help
const helpWidget = help({
  items: [
    { key: 'Tab', description: 'Next widget' },
    { key: 'Shift+Tab', description: 'Previous widget' },
    { key: 'Enter', description: 'Activate' },
    { key: 'Esc', description: 'Cancel' },
    { key: '?', description: 'Show help' },
    { key: 'q', description: 'Quit' }
  ]
})
```

### Mnemonic Keys

Use mnemonic keys for common actions:

```typescript
// Good: Mnemonic keys
const shortcuts = {
  's': 'Save',
  'o': 'Open',
  'n': 'New',
  'q': 'Quit'
}

// Avoid: Random keys
const shortcuts = {
  'x': 'Save',  // No mnemonic relationship
  'p': 'Open'
}
```

## Screen Reader Support

### Terminal Accessibility

Screen readers work with terminals by reading output. Ensure:

1. **Clear output**: Write complete messages, not partial updates
2. **Status announcements**: Announce important state changes
3. **Error messages**: Provide descriptive error messages

```typescript
// Good: Clear, complete message
statusBar.text('File saved successfully')

// Bad: Ambiguous or incomplete
statusBar.text('OK') // What's OK?
```

### Accessible Status Messages

Use descriptive status messages:

```typescript
function announceStatus(message: string) {
  // For screen readers
  console.error(`[STATUS] ${message}`)

  // For visual display
  statusWidget.text(message)
}

// Usage
announceStatus('5 files copied, 2 skipped')
```

## Color Accessibility

### Color Contrast

Ensure sufficient color contrast:

- **Normal text**: At least 4.5:1 contrast ratio
- **Large text**: At least 3:1 contrast ratio
- **UI components**: At least 3:1 contrast ratio

### Don't Rely on Color Alone

Use multiple indicators:

```typescript
// Bad: Only color indicates status
const status = text('Error').fg('red')

// Good: Text + color + icon
const status = text('⚠ Error').fg('red').bold(true)

// Or use explicit status text
const status = text('[ERROR] Operation failed')
```

### Color Blind Friendly Palettes

Use color-blind friendly palettes:

```typescript
const accessiblePalette = {
  error: '#E69F00',    // Yellow-orange (visible to most)
  warning: '#FFA500',  // Orange
  success: '#0072B2',  // Blue
  info: '#009E73'      // Green
}
```

## Text Accessibility

### Text Clarity

Ensure text is clear and readable:

```typescript
// Bad: Abbreviations without context
const status = text('ERR: 404 NF')

// Good: Clear, full text
const status = text('Error: File not found (404)')
```

### Consistent Terminology

Use consistent terminology:

```typescript
// Good: Consistent
const actions = {
  save: 'Save file',
  open: 'Open file',
  delete: 'Delete file'
}

// Bad: Inconsistent
const actions = {
  save: 'Save file',
  load: 'Open file',     // "load" vs "open"
  remove: 'Delete file'  // "remove" vs "delete"
}
```

### Text Localization Support

Prepare for localization:

```typescript
// Use strings that can be translated
const messages = {
  saveFile: 'Save file',
  fileSaved: 'File saved'
}

// Future: i18n
// const messages = {
//   saveFile: t('saveFile'),
//   fileSaved: t('fileSaved')
// }
```

## Focus Management

### Visible Focus Indicator

Ensure focused widget is clearly visible:

```typescript
// Focus indicator styles
const focusStyle = {
  bg: theme.colors.focus,
  fg: theme.colors.background,
  bold: true,
  underline: true
}
```

### Logical Focus Order

Implement logical tab order:

```typescript
// Top-to-bottom, left-to-right
const focusOrder = [
  headerWidget,
  mainContentWidget,
  sidebarWidget,
  footerWidget
]
```

### Focus Wrapping

Wrap focus for better navigation:

```typescript
let focusIndex = 0

function nextWidget() {
  focusIndex = (focusIndex + 1) % widgets.length
  widgets[focusIndex].focus()
}

function previousWidget() {
  focusIndex = (focusIndex - 1 + widgets.length) % widgets.length
  widgets[focusIndex].focus()
}
```

### Skip Links

Provide skip links for keyboard users:

```typescript
// Press 'S' to skip to main content
app.on('key', (event) => {
  if (event.name === 's' && !event.shift && !event.ctrl) {
    mainContent.focus()
  }
})
```

## High Contrast Mode

### Detect High Contrast Preference

```typescript
function detectHighContrast(): boolean {
  // Check environment variable
  if (process.env.HIGH_CONTRAST === '1') {
    return true
  }

  // Check terminal capability
  const term = process.env.TERM || ''
  return term.includes('highcontrast')
}
```

### Auto-Switch Theme

```typescript
const app = tui({
  theme: detectHighContrast() ? highContrastTheme : defaultTheme
})
```

### Runtime Theme Switching

Allow users to switch themes at runtime:

```typescript
// Add keyboard shortcut
app.on('key', (event) => {
  if (event.ctrl && event.name === 'h') {
    // Toggle high contrast
    const currentTheme = app.theme
    const newTheme = currentTheme.name.includes('high-contrast')
      ? defaultTheme
      : highContrastTheme

    app.theme = newTheme
    app.refresh()
  }
})
```

## Additional Features

### ARIA-like Labels

Provide descriptive labels for widgets:

```typescript
const button = button({
  label: 'Save changes', // Clear label
  description: 'Save all unsaved changes to disk', // Extended description
  ariaLabel: 'Save' // Short label for screen readers
})
```

### Error Messages

Provide descriptive error messages:

```typescript
try {
  await saveFile(data)
} catch (error) {
  // Bad: Generic error
  console.error('Error occurred')

  // Good: Descriptive error
  console.error(`Failed to save file: ${error.message}`)
  console.error('Check file permissions and disk space')
}
```

### Progress Indicators

Provide progress feedback for long operations:

```typescript
const progress = progress()
  .value(0)
  .showPercent(true)

async function longOperation() {
  for (let i = 0; i <= 100; i += 10) {
    await doWork()
    progress.value(i) // Updates display
  }
}
```

### Confirmation Dialogs

Use confirmation dialogs for destructive actions:

```typescript
async function deleteFile(filename: string) {
  const confirmed = await confirmDialog({
    title: 'Delete File',
    message: `Are you sure you want to delete ${filename}?`,
    buttons: [
      { label: 'Cancel', value: false },
      { label: 'Delete', value: true }
    ]
  })

  if (confirmed) {
    await performDelete(filename)
  }
}
```

## Accessibility Checklist

Before deploying, ensure:

- [ ] All features accessible via keyboard
- [ ] Clear focus indicators
- [ ] High contrast theme available
- [ ] Sufficient color contrast
- [ ] Clear error messages
- [ ] Consistent terminology
- [ ] Logical tab order
- [ ] Progress indicators for long operations
- [ ] Confirmation for destructive actions
- [ ] Help/documentation available

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Accessible Rich Internet Applications (ARIA)](https://www.w3.org/TR/wai-aria/)
- [Terminal Accessibility](https://www.freedomscientific.com/Content/JAWS/HighestPriority.htm)

## See Also

- [Performance Guide](./PERFORMANCE.md)
- [Architecture](./ARCHITECTURE.md)
- [Theme System](../README.md#theming)
