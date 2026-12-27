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

## Manual releases

1. Update the version in package.json, package-lock.json and pyproject.toml together. Update the changelog and versioned README links. Merge to main and wait for CI to pass.
2. Open [Actions → Release](https://github.com/lewkoo/dashvis/actions/workflows/release.yml) and select **Run workflow** on **main**. Leave the version blank for a build and live OIDC verification without publication.
3. To publish, enter the exact new version, such as `0.2.1`, without a leading v. The workflow verifies both publishers before uploading the tested npm tarball, then the wheel and source distribution to PyPI.
4. Confirm both registries show the version. Create the matching GitHub tag and release separately. If npm succeeded and PyPI failed, rerun only the failed jobs for that run to reuse the same artifacts within three days.

The trusted publisher settings for both registries use owner `lewkoo`, repository `dashvis` and workflow `release.yml`. The environment is `npm` on npm and `pypi` on PyPI. No registry secrets are required. TestPyPI is outside this workflow.
