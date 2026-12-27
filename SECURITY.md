# Security

## Reporting a problem

Please use **Report a vulnerability** on this repository's Security tab, not a
public issue. Include the steps, and use made-up CV data.

Only the latest version on `main` is supported. It is what the live site runs.

## Where a CV goes

There is no server and no account. A CV exists in three places, all under the
control of the person who wrote it:

- **In their browser**, in `localStorage`. Anyone using the same browser profile
  can read it.
- **In links they create.** The CV itself is inside the link, after the `#`,
  which browsers do not send to the server. Anyone who has the link can read the
  CV, and a link cannot be revoked.
- **In files they export.**

## What is enforced

- Everything from outside (links, imported files, stored drafts, messages from
  other windows) is validated against a schema before use.
- Links in a CV are only clickable when they are `http` or `https`.
- Messages between a host page and the embed are checked for window, origin,
  embed id, protocol version and shape, on both sides. See
  [What the bridge actually checks](docs/SDK_PROTOCOL.md#what-the-bridge-actually-checks),
  including the limits.
- The builder cannot be framed by other sites. Only `/embed/` pages can.
- A content security policy allows scripts, styles and fonts from this site only,
  with nothing inline. The browser tests run under it.
- The site loads nothing from other companies. Its fonts are its own files.

A page that embeds a CV can read that CV. That is by design: the host supplied
it, or was given the link.
