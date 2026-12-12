import { createResource, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { loadChangelog } from './changelog-data';

/** The latest commit subject, with a link to the generated changelog. */
function LatestUpdate() {
  const [commits] = createResource(loadChangelog);

  return (
    <Show when={commits()?.length}>
      <span class="latest-subject">Latest: {commits()![0].subject}</span>{' '}
      <a href="/changelog">Changelog</a>
    </Show>
  );
}

export function mountLatestUpdate(root: HTMLElement): void {
  render(() => <LatestUpdate />, root);
  root.hidden = false;
}
