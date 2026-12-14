# Contributing

Thank you for your help. Bug reports, fixes, and new tools are welcome.

## Report a bug

Open a [GitHub issue](https://github.com/matteoantoci/google-slides-mcp/issues). Include:

- The MCP host and its version.
- The tool name and the arguments.
- The error text from stderr.

Remove client secrets, refresh tokens, and presentation ids before you post.

## Set up

1. Install Node.js 22.18 or later. The server itself runs on Node.js 20.
2. Run `npm install`. The install adds a pre-commit hook.
3. Run `npm run build`.
4. Follow the README to create a Desktop OAuth client for your own tests.

## Before you open a pull request

1. Run `npm run check`. It runs the formatter check, the linter, the type check, and the tests.
2. Run `npm run fmt` if the formatter check fails.
3. Keep one change per pull request.
4. Update `README.md` when a tool name, an input, or an output changes.
5. Add tests next to the tool module as `<module>.test.ts`. `npm test` compiles them and runs them with `node --test`.

CI runs the same check on Node.js 24, and a build on Node.js 20, 22, and 24. The check tools need Node.js 22.18 or later.

## Add a tool

Each tool is one module in `src/tools/`. The module exports a tool descriptor and a tool handler. Read `CONTEXT.md` for the terms and `docs/adr/` for the decisions.

## License

You agree that your contribution uses the GPL-3.0-or-later license of this project.
