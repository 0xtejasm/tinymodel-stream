export interface ChangelogCommit {
  hash: string;
  date: string;
  subject: string;
}

let changelogPromise: Promise<ChangelogCommit[]> | null = null;

/** The build-time changelog, fetched once per page. */
export function loadChangelog(): Promise<ChangelogCommit[]> {
  changelogPromise ??= fetch('/changelog.json')
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<ChangelogCommit[]>;
    })
    .catch(() => []);
  return changelogPromise;
}
