# Contributing

Follow the [checkout instructions](README.md#install-from-this-checkout) first. Edit component source in `src/lib`. Run the build after changing props or package metadata. It generates the Python, R and Julia bindings and browser assets. Keep generated files out of commits.

```sh
npm audit
npm run build
npm test
python -m playwright install chromium
python -m pytest --cov --cov-report=term --cov-report=json
python tests/coverage_badge.py
python -m build
python tests/check_dist.py
```

Run the distribution check with only the current wheel and source archive in dist. It installs each artifact into a separate environment. The browser tests require local loopback access. Linux machines may need `python -m playwright install --with-deps chromium`.

Add a regression test for every fix. CI requires at least 90% line and 85% branch coverage for handwritten component and Python runtime code. Commit the generated coverage badge when its values change. Keep versions aligned in package.json, package-lock.json and pyproject.toml.

[Report a bug](https://github.com/lewkoo/dashvis/issues/new?template=bug-report.md) or [request a feature](https://github.com/lewkoo/dashvis/issues/new?template=feature-request.md). Follow the [private security reporting process](SECURITY.md) for sensitive issues. Merging changes does not publish packages.
