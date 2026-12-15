import { createSignal, For, onMount } from 'solid-js';
import { render } from 'solid-js/web';
import { loadChangelog, type ChangelogCommit } from './changelog-data';

function groupByDate(commits: ChangelogCommit[]): { date: string; commits: ChangelogCommit[] }[] {
  const groups: { date: string; commits: ChangelogCommit[] }[] = [];
  for (const commit of commits) {
    const last = groups[groups.length - 1];
    if (last && last.date === commit.date) last.commits.push(commit);
    else groups.push({ date: commit.date, commits: [commit] });
  }
  return groups;
}

function Changelog() {
  const [commits, setCommits] = createSignal<ChangelogCommit[]>([]);

  onMount(() => {
    void loadChangelog().then(setCommits);
  });

  return (
    <>
      <a class="back-link" href="/">← tinymodel.stream</a>
      <h1 class="detail-name">Changelog</h1>
      <p class="detail-note">What shipped, straight from the repository history.</p>
      <ol class="changelog-list" id="changelog-list">
        <For each={groupByDate(commits())}>
          {(group) => (
            <>
              <li class="changelog-day">{group.date}</li>
              <For each={group.commits}>
                {(commit) => (
                  <li>
                    <span class="changelog-hash">{commit.hash}</span>
                    <span class="changelog-date">{commit.date}</span>
                    <span>{commit.subject}</span>
                  </li>
                )}
              </For>
            </>
          )}
        </For>
      </ol>
      <p class="muted small" id="changelog-empty" hidden={commits().length > 0}>
        The changelog is generated at build time and is not available here.
      </p>
    </>
  );
}

export function renderChangelogPage(root: HTMLElement): void {
  // A prerendered response may already occupy the root.
  root.replaceChildren();
  render(() => <Changelog />, root);
}
