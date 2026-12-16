// Parsing shared by openspec-guard and openspec-spec-first: the OpenSpec task pattern, the group headings of
// tasks.md and the Jira key of a feat pull request title.

// Task lines as OpenSpec 2.0.0 counts them (task-progress.js): a -, * or + bullet or a numbered item (1. or 1)),
// then [ ], [x] or [], not followed by ( or [ (a link), except that [ ] followed by ( or [ still counts.
const BULLET = String.raw`^\s*(?:[-*+]|\d+[.)])\s*`;
const TASK_RE = new RegExp(
  String.raw`${BULLET}(?:\[\s*(?:[^\]\s]\s*)?\](?:[^(\[]|$)|\[\s+\])`,
);
const UNTICKED_RE = new RegExp(
  String.raw`${BULLET}(?:\[\s*\](?:[^(\[]|$)|\[\s+\])`,
);
// A ticked task: [x] or [X], whatever else the box holds is not done (OpenSpec counts only x/X as done).
const DONE_RE = new RegExp(String.raw`${BULLET}\[\s*[xX]\s*\]`);
// `## <n>. <repo>: <title> (<KEY>)`; <repo> is a bare GitHub repo name, only its shape is checked.
const GROUP_HEADING_RE = /^## \d+\. \w[\w.-]*: .+ \([A-Za-z0-9-]+\)\s*$/;

const isGroupHeading = (line) => GROUP_HEADING_RE.test(line);
const isTask = (line) => TASK_RE.test(line);
const isUnticked = (line) => UNTICKED_RE.test(line);

// The lines of a text the way awk reads them: a final newline does not start another line.
const linesOf = (text) => {
  const lines = text.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
};

const hasUnticked = (text) => linesOf(text).some(isUnticked);

// True when a task has any box but [x] or [X], e.g. [ ], [~] or [-].
const hasUndone = (text) =>
  linesOf(text).some((line) => isTask(line) && !DONE_RE.test(line));

// The text of the last parentheses of a group heading, e.g. `HICC-123` or `TBD`.
// Plain string steps only: this parses text from pull requests, so no regex that can backtrack.
const headingKey = (heading) => {
  const text = heading.trimEnd();
  const rest = text.slice(text.lastIndexOf('(') + 1);
  return rest.endsWith(')') ? rest.slice(0, -1) : rest;
};

// The repo a group heading names: `## 1. my-repo: Title (HICC-1)` is `my-repo`.
const headingRepo = (heading) => heading.replace(/^## \S+ /, '').split(':')[0];

/**
 * The Jira key of a pull request title. Only a feat title needs a key, as its conventional commit scope:
 * `feat(HICC-123): ...` (case-insensitive, <project>-<number>).
 * @returns {{status: 'skip'} | {status: 'missing'} | {status: 'key', key: string}}
 */
const keyFromTitle = (title) => {
  const match = /^feat(\(([^)]*)\))?!?:/.exec(
    String(title ?? '').toLowerCase(),
  );
  if (!match) {
    return { status: 'skip' };
  }
  const scope = match[2] ?? '';
  if (!/^[a-z][a-z0-9]*-\d+$/.test(scope)) {
    return { status: 'missing' };
  }
  return { status: 'key', key: scope.toUpperCase() };
};

export {
  hasUndone,
  hasUnticked,
  headingKey,
  headingRepo,
  isGroupHeading,
  isTask,
  isUnticked,
  keyFromTitle,
};
