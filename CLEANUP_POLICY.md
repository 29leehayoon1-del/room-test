# Repository cleanup policy

- Do not add timestamped, numbered, or backup copies of files to the deployed root unless they are intentionally referenced by an active page or required as a separately addressable release.
- Keep generated local artifacts, dependency directories, caches, logs, temporary files, and editor files out of Git (see `.gitignore`).
- Keep current app entry points, current runtime modules, legacy modules still referenced by supported pages, assets, Firebase configuration/functions, tests, and the latest release notes.
- Before deleting a source file or asset, search all HTML, JavaScript, CSS, worker, Firebase function, and manifest references. Do not infer that a file is unused just because its name has an older version number.
- Remove superseded release-note text files after the current release notes capture the supported behavior. Keep `README.md`, `SETUP.txt`, and the latest version notes.
- Use Git history for recovery rather than retaining duplicate deployed backups.
