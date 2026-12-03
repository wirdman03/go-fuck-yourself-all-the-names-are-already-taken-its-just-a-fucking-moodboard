# Security

Do not publish passwords, invitation links, session tokens, project archives or server backups in issues. For a security report, use the repository's private vulnerability-reporting feature once enabled by its administrator. Do not open a public issue with an exploitable secret.

Use an updated browser or desktop build. For sharing, use HTTPS and keep Node, the container runtime and proxy current. The sharing server's administrator can read hosted files; it is not end-to-end encrypted. Preserve separate backups. The current release is a beta. Authorized collaborative changes use Yjs; structural validation and recovery copies still apply.

The local editor does not require a network connection. Connecting a sharing server is explicit. Desktop windows have Node integration disabled, context isolation and sandboxing enabled, and block navigation away from the bundled application.

Desktop remembered sessions are encrypted through the OS secret store. The renderer receives only narrowly scoped load/save/clear operations, with main-frame sender validation and fixed private storage paths. No password is stored and no plaintext persistence fallback is used. A remembered bearer session remains bounded by its server expiration and explicit logout clears it.

Direct project links are single-use, expire after seven days and are role-scoped. Acceptance is an explicit authenticated or account-creation POST. They grant friendship with the owner and access to one project; revoked links and stopped projects refuse acceptance. Authorized project participants may see one another's names and roles; this metadata is not public presence telemetry.

SMTP credentials, if configured by the server administrator, are stored in DATA_DIR/smtp.json (0600), never returned through the API or logged, and are included in private backups. Direct TLS or mandatory STARTTLS with certificate verification is required. Email invitations are owner-only, rate-limited, one-use and scoped to one project and recipient address; failed deliveries revoke the invitation. Email addresses are self-declared, not verified by this release. Only the logged-in account can retrieve its own email; project participants receive public name, username and avatar.

Collaborative changes require an active project and an owner/edit role on each request and again at commit. The server validates the resulting project schema, referenced files, SHA-256 values, update size and quota before committing. Failed structural changes preserve the client's recovery copy. Guest project creation is opt-in by the server administrator. Suspending a project revokes guest memberships and invitations; resuming never revives them. Public deployment is not automatic, and HTTPS alone is not a network-isolation boundary.
