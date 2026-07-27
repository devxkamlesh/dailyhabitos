import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'git',
  title: 'Git and GitHub',
  summary: 'Almost guaranteed to be asked. Merge vs rebase and "how do you undo a bad commit" are the two that matter.',
  track: 'platform',
  badge: 'GT',
  sections: [
    section('Everyday commands', [
      t('git-init', 'git init', 'Creates the .git directory that turns a folder into a repository. Nothing is tracked until you add it.'),
      t('clone', 'clone', 'Copies a remote repository including full history and sets it as `origin`. `--depth 1` makes a shallow clone for CI.'),
      t('add', 'add', 'Stages changes into the index. `-p` stages selected hunks, which is how you keep a commit focused.'),
      t('commit', 'commit', 'Records the staged snapshot with a message. Write imperative subjects under 72 characters and explain why in the body.'),
      t('push', 'push', 'Uploads local commits to a remote branch. `-u` sets upstream tracking on the first push.'),
      t('pull', 'pull', 'fetch plus merge (or rebase with `--rebase`). It changes your working tree, which is why fetch first is the safer habit.'),
      t('fetch', 'fetch', 'Downloads remote refs and objects without touching your working tree. Always safe to run.'),
      t('branch', 'branch', 'A movable pointer to a commit. `git switch -c name` creates and checks out; branches are cheap, so make one per unit of work.'),
    ]),
    section('History surgery', [
      t(
        'merge',
        'merge',
        'Joins two histories, creating a merge commit unless it can fast-forward. Non-destructive and honest about what happened, at the cost of a busier graph.',
      ),
      t(
        'rebase',
        'rebase',
        'Replays your commits onto a new base for a linear history. It rewrites hashes, so never rebase a branch other people have pulled.',
        { difficulty: 'intermediate' },
      ),
      t('stash', 'stash', 'Shelves uncommitted work so you can switch context. `stash -u` includes untracked files; `stash pop` restores and drops the entry.'),
      t(
        'cherry-pick',
        'cherry-pick',
        'Applies a single commit from another branch as a new commit. Handy for hotfixes, and a duplicate-commit smell if you lean on it.',
      ),
      t(
        'reset-revert',
        'reset vs revert',
        'reset moves the branch pointer (soft keeps changes staged, mixed unstages, hard discards) and rewrites history. revert creates a new commit that undoes an old one, which is the only safe option on a shared branch.',
        { difficulty: 'intermediate' },
      ),
      t(
        'conflict-resolution',
        'Resolving conflicts',
        'Git marks the competing regions; you decide the result, remove the markers, stage the file, and continue the merge or rebase. `git log --merge` and `git diff` show what each side intended.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Collaboration', [
      t('pull-request', 'PR', 'A request to merge a branch, with review, CI, and discussion attached. Keep it small, describe what changed and how you tested, and let the checks gate the merge.'),
      t(
        'branching-strategy',
        'Branching strategy',
        'Trunk-based with short-lived feature branches suits most teams: main is always deployable, work merges within days. GitFlow adds release and hotfix branches and mainly pays off with versioned releases.',
        { difficulty: 'intermediate' },
      ),
      t(
        'ci-cd',
        'CI/CD with Actions',
        'A workflow on push runs install, lint, typecheck, test, and build; on main it builds an image and deploys. Cache dependencies, pin action versions, and keep secrets in the repository secret store.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
