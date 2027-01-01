# Source Archives and Releases

The distributable source ZIP is a clean export of a committed Git tree. Do not create the official source
archive by compressing the working directory: a manual ZIP can accidentally include `.git`, Netlify site
metadata, local environment files, dependency folders, generated builds, coverage, browser-test output, and
developer caches.

## Generate the source archive

Use the repository's pinned Node.js/npm toolchain and start from the commit that is intended for release. The
working tree must be clean, including the absence of non-ignored untracked files.

```bash
npm run verify:toolchain
npm run verify:source-archive
npm run archive:source
```

Run the command from the actual Git checkout, not from an extracted source ZIP without `.git`. It packages
`HEAD` with `git archive --worktree-attributes`. By default, it writes the ZIP one directory above the repository
and creates a sibling `<archive>.sha256` file. Both outputs remain outside the repository so they cannot be
added to the release commit accidentally.

Choose another destination with:

```bash
npm run archive:source -- --output ../release/portfolio-source.zip
```

Use `--force` only when intentionally replacing both an existing ZIP and its checksum:

```bash
npm run archive:source -- --output ../release/portfolio-source.zip --force
```

The command refuses to run when the working tree is dirty, the archive destination is inside the repository, the
source-archive policy fails, or an output already exists without `--force`. It packages the commit, not unstaged
or uncommitted changes. Commit the intended files first.

## Verify the checksum

Run checksum verification from the directory that contains both files. On Linux:

```bash
sha256sum -c portfolio-source.zip.sha256
```

On macOS:

```bash
shasum -a 256 -c portfolio-source.zip.sha256
```

On Windows PowerShell:

```powershell
$expected = (Get-Content .\portfolio-source.zip.sha256).Split()[0]
$actual = (Get-FileHash .\portfolio-source.zip -Algorithm SHA256).Hash.ToLowerInvariant()
if ($expected -ne $actual) { throw "Source archive checksum mismatch." }
```

A matching checksum establishes that the ZIP matches the supplied checksum file. It does not establish that the
commit was reviewed, that the release was deployed, or that the source is free of vulnerabilities.

## Inclusion and exclusion policy

The archive includes committed application source, content, tests, documentation, project configuration, CI
workflows, repository scripts, and non-secret configuration examples. Git's `export-ignore` attributes omit:

- `.git` metadata, `.netlify` state, and dependency directories such as `node_modules`;
- `build`, `dist`, `app/generated`, `.react-router`, Vite caches, and other generated build/cache directories
  at any directory depth;
- `coverage`, `playwright-report`, `test-results`, `blob-report`, and related test artifacts at any depth;
- `.env` and local `.env.*` files, except `.env.example` and `.env.sample`;
- logs, TypeScript build metadata, browser trace ZIPs, coverage files, and diagnostic caches.

`.gitignore` prevents these local artifacts from becoming tracked in normal use. `.gitattributes` provides a
second boundary: if one of the excluded paths is accidentally committed, `git archive` still omits it. The
`npm run verify:source-archive` command checks tracked paths and representative policy paths. It also runs as
part of `npm run check`.

Do not add generated build output, test reports, local environment files, or `.netlify` state to a source commit
to make a release archive appear more complete. Retain CI coverage and browser reports as CI artifacts instead.
A deployable production build is generated from the source archive during the normal Netlify build, not copied
into the source ZIP.

## Release handling

Generate the archive after the release commit is finalized and before distributing source to another party.
Retain the exact commit hash printed by the command alongside release notes. For production deployment
verification, follow [Deployment](./deployment.md); source archive creation is not a deployment check.
