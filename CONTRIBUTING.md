# Contributing to @oxog/tui

Thank you for your interest in contributing to @oxog/tui! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)

## Code of Conduct

This project adheres to a code of conduct. By participating, you are expected to uphold this code. Please report unacceptable behavior to [conduct@oxog.dev](mailto:conduct@oxog.dev).

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- Git

### Setup

```bash
# Clone the repository
git clone https://github.com/ersinkoc/tui.git
cd tui

# Install dependencies
npm install

# Run tests
npm test

# Run in watch mode
npm run dev

# Build
npm run build
```

## Development Workflow

1. **Fork** the repository on GitHub
2. **Clone** your fork locally
3. **Create a branch** for your changes
4. **Make** your changes
5. **Test** thoroughly
6. **Commit** your changes
7. **Push** to your fork
8. **Create a Pull Request**

### Branch Naming

Use descriptive branch names:

- `feat/feature-name` - New features
- `fix/bug-name` - Bug fixes
- `docs/update-name` - Documentation updates
- `refactor/component-name` - Refactoring
- `test/test-name` - Test additions/changes
- `chore/task-name` - Maintenance tasks

## Coding Standards

### TypeScript

- Use **strict mode** (enforced in `tsconfig.json`)
- Follow the existing code style
- Use **type assertions** sparingly
- Prefer **const** over **let**
- Use **arrow functions** for callbacks
- Add **JSDoc comments** for public APIs

```typescript
// Good
export function createWidget(props: WidgetProps): WidgetNode {
  const node = new WidgetNodeImpl(props)
  return node
}

// Bad
export function createWidget(props: any): any {
  const node: any = new WidgetNodeImpl(props)
  return node
}
```

### Naming Conventions

- **Files**: kebab-case (`my-widget.ts`)
- **Classes**: PascalCase (`MyWidgetClass`)
- **Functions/Variables**: camelCase (`myFunction`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_WIDTH`)
- **Private properties**: prefix with underscore (`_state`)

### Widget Creation

When creating new widgets:

1. **Extend** the appropriate base class (`ContainerNode`, `LeafNode`)
2. **Implement** required methods (`render`, `createInitialState`)
3. **Add** chainable setters
4. **Create** factory function
5. **Export** types

```typescript
// src/widgets/mywidget.ts
import { LeafNode } from './node'

export interface MyWidgetProps {
  value?: string
}

export interface MyWidgetNode extends Node {
  value(value: string): this
}

class MyWidgetNodeImpl extends LeafNode {
  readonly type = 'mywidget'

  private _value: string = ''

  constructor(props?: MyWidgetProps) {
    super()
    if (props?.value) this._value = props.value
  }

  value(value: string): this {
    this._value = value
    this.markDirty()
    return this
  }

  protected createInitialState() {
    return { dirty: true }
  }

  render(buffer: Buffer, bounds: Bounds): void {
    // Implementation
  }
}

export function mywidget(props?: MyWidgetProps): MyWidgetNode {
  return new MyWidgetNodeImpl(props) as unknown as MyWidgetNode
}
```

### Plugin Creation

See [docs/PLUGIN_DEVELOPMENT.md](./docs/PLUGIN_DEVELOPMENT.md) for detailed plugin development guidelines.

## Testing Guidelines

### Test Structure

```typescript
// tests/widgets/mywidget.test.ts
import { describe, it, expect } from 'vitest'
import { mywidget } from '@oxog/tui'

describe('MyWidget', () => {
  describe('factory function', () => {
    it('should create a widget with default props', () => {
      const widget = mywidget()
      expect(widget).toBeDefined()
    })

    it('should create a widget with custom props', () => {
      const widget = mywidget({ value: 'test' })
      expect(widget).toBeDefined()
    })
  })

  describe('value()', () => {
    it('should set value and return self', () => {
      const widget = mywidget()
      const result = widget.value('test')
      expect(result).toBe(widget)
    })
  })

  describe('render()', () => {
    it('should render correctly', () => {
      const widget = mywidget({ value: 'test' })
      // Add render test
    })
  })
})
```

### Test Coverage

We aim for:
- **Line coverage**: ≥ 80%
- **Branch coverage**: ≥ 85%
- **Function coverage**: ≥ 90%

Run coverage: `npm run test:coverage`

### Unit vs Integration Tests

- **Unit tests**: Test individual functions/classes in isolation
- **Integration tests**: Test component interactions
- Keep tests **fast** and **focused**

## Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Test additions/changes
- `chore`: Maintenance tasks
- `perf`: Performance improvements
- `ci`: CI/CD changes

### Examples

```
feat(widget): add loading spinner widget

Implements a new spinner widget with customizable frames and animation speed.

Closes #123
```

```
fix(input): handle unicode characters correctly

Previously, multi-byte characters would cause incorrect cursor positioning.
Now uses stringWidth utility for proper character width calculation.

Fixes #456
```

## Pull Request Process

### Before Submitting

1. **Run tests**: `npm test`
2. **Run lint**: `npm run lint`
3. **Run typecheck**: `npm run typecheck`
4. **Format code**: `npm run format`
5. **Update docs** if needed

### PR Description

Include:

- **Summary**: Brief description of changes
- **Motivation**: Why this change is needed
- **Changes**: List of files changed
- **Testing**: How you tested
- **Screenshots**: For UI changes (if applicable)

### PR Title

Use the same format as commit messages:

```
feat(widget): add new loading spinner component
fix(input): correct cursor position with unicode
docs(api): update widget creation examples
```

### Review Process

1. **Automated checks** must pass
2. **At least one maintainer** approval required
3. **All discussions** resolved before merging

### What We Look For

- ✅ Code follows project conventions
- ✅ Tests cover new functionality
- ✅ Documentation is updated
- ✅ Commit messages are clear
- ✅ No breaking changes without discussion

## Getting Help

- **GitHub Issues**: https://github.com/ersinkoc/tui/issues
- **Discussions**: https://github.com/ersinkoc/tui/discussions
- **Email**: [support@oxog.dev](mailto:support@oxog.dev)

## Recognition

Contributors will be credited in the project README.

Thank you for contributing to @oxog/tui! 🎉
