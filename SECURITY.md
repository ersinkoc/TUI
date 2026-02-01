# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability in @oxog/tui, please report it responsibly.

### How to Report

1. **Do NOT** create a public issue on GitHub
2. Send an email to: [security@oxog.dev](mailto:security@oxog.dev)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if known)

### What to Expect

- You will receive an acknowledgement within 48 hours
- We will provide a timeline for the fix
- You will be notified when the fix is released
- Your name will be credited in the security advisory (unless you prefer anonymity)

### Supported Environments

This project is designed for use in trusted terminal environments. Security considerations:

- **Input Validation**: All user input should be validated before rendering
- **ANSI Injection**: The framework includes ANSI sanitization utilities
- **Command Injection**: Use provided escape functions for terminal output
- **Memory Safety**: Buffer limits are enforced to prevent overflow

### Security Best Practices

1. **Always validate and sanitize user input** before rendering
2. **Use the provided color parsing functions** rather than direct ANSI codes
3. **Never pass untrusted data** to terminal control sequences
4. **Keep dependencies updated** - we monitor security alerts via Dependabot
5. **Run `npm audit`** regularly in your projects

### Dependency Security

We use:
- `npm audit` for automated vulnerability scanning
- Dependabot for automated dependency updates
- GitHub Actions security scanning on all PRs

### Security Audits

This project has not yet undergone a formal security audit. We welcome security researchers to review the code and report any issues found.

### Security Features

- ANSI escape sequence sanitization
- Input value sanitization for form widgets
- Buffer size limits to prevent memory exhaustion
- Plugin dependency validation
- Error handling to prevent information leakage

### Disclosure Policy

We follow coordinated vulnerability disclosure:

1. Receive and acknowledge the report
2. Investigate and confirm the vulnerability
3. Develop a fix
4. Release a security update
5. Publish a security advisory
6. Credit the reporter (with permission)

### Security Contact

- **Email**: [security@oxog.dev](mailto:security@oxog.dev)
- **PGP Key**: Available on request
- **GitHub Security Advisories**: https://github.com/ersinkoc/tui/security/advisories

### Related Documentation

- [Error Handling](./docs/errors.md)
- [Input Validation](./docs/validation.md)
- [Best Practices](./docs/best-practices.md)
