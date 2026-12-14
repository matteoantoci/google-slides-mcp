# Security policy

## Supported versions

Only the latest release gets security fixes.

## Report a vulnerability

Do not open a public issue. Use [GitHub private vulnerability reporting](https://github.com/matteoantoci/google-slides-mcp/security/advisories/new).

Include the affected version, the steps to reproduce, and the impact. You get a first answer within 7 days.

## Scope

These areas are in scope:

- The token store: the OS keychain entry and `~/.config/google-slides-mcp/credential.json`.
- The loopback consent page and the OAuth flow.
- Tool handlers that send data to the Google Slides API or the Google Drive API.

A Google API vulnerability is out of scope. Report it to [Google](https://bughunters.google.com/).
