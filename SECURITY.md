# Security

Report security concerns privately through [GitHub security advisories](https://github.com/lewkoo/dashvis/security/advisories/new). Include the affected version, impact and a minimal reproduction without secrets or personal data.

## 0.2.0 assessment

The 0.1.14 source accepted JavaScript code in component properties. An application that built those values from untrusted data could run that code in the viewer's browser. Version 0.2.0 removes compilation of property values and resolves registered functions only. See the [migration guide](MIGRATION.md). Published 0.1.x packages retain their original behavior.

Treat the registry as trusted application code. Validate graph data, URLs, tooltips, options and permitted operations at the server boundary. A callback name alone provides no authorization. Prefer local assets and avoid accepting arbitrary configuration from users. The examples are development demos.

The initial GitHub audit identified 33 dependency alerts, including 32 development alerts and one runtime uuid alert. GitHub subsequently reported three additional build dependency alerts on the old lockfile. The build requires setuptools 84.2.1 or later to exclude vulnerable older releases. The refreshed tree uses uuid 14, removes serialize-javascript and updates cross-spawn and source-map-js. CI checks the complete npm tree and reviews dependency changes. Check [Dependabot](https://github.com/lewkoo/dashvis/security/dependabot) for current status.

Pushes previously triggered publication using registry credentials. The replacement workflow is disabled and has no publishing steps. CI runs with read-only permissions and pinned actions. CodeQL, secret scanning and push protection are enabled. Any future publishing change requires a separate review of registry credentials, permissions and artifact contents.

This review covers source, dependency alerts, build configuration and automated regression tests. It does not establish the security of downstream apps or third-party assets.
