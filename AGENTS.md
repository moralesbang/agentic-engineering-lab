# Repository permissions

Work within the user's requested scope. Routine edits, local tests, dependency
changes, non-destructive migrations, commits and ordinary Git pushes need no
additional project approval.

Ask for explicit approval before destructive actions unless the user has
already approved that specific action and target. Explain what could be lost.
Examples include discarding uncommitted work, force-pushing, deleting remote
branches, resetting databases and running migrations that drop data.

Respect the sandbox. Request approval when a command needs network access or
writes outside permitted paths, including when pushing to a remote.
