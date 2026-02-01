# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- CI/CD pipeline with GitHub Actions
- Automated test coverage reporting with Codecov
- Security audit automation
- Automated NPM publishing workflow

### Changed
- Improved test coverage thresholds

## [1.0.0] - 2026-01-19

### Added
- Initial release of @oxog/tui
- 50+ widgets including box, text, input, select, checkbox, progress, spinner, textarea, table, tree, tabs, modal, splitpane, contextmenu, commandpalette, toast, button, list, scrollbar, grid, slider, calendar, accordion, charts (barchart, sparkline, gauge), wizard, form, filebrowser, menubar, statusbar, breadcrumb, panel, badge, tooltip, drawer, datagrid, timeline, codeviewer, pagination, searchinput, diffviewer, logviewer, image, markdownviewer, jsonviewer, colorpicker, heatmap, kanban, terminal, stopwatch, and help widgets
- 13+ plugins: renderer, layout, style, input, mouse, focus, animation, scroll, clipboard, screen, state, shortcuts, responsive, and router
- 9 built-in themes: default, light, dracula, nord, monokai, gruvbox, solarized-dark, tokyo-night, and catppuccin-mocha
- Flexbox-like layout system
- Differential rendering for optimal performance
- Full TypeScript support with strict mode
- Zero external dependencies (only @oxog/* packages)
- Plugin system with dependency resolution
- Theme manager with runtime theme switching
- Comprehensive error handling with custom error types
- 80+ test files covering core functionality

[Unreleased]: https://github.com/ersinkoc/tui/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/ersinkoc/tui/releases/tag/v1.0.0
