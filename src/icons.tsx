/** Inline icons. One stroke weight, sized to the text they sit in. */

export function ThumbUp() {
  return (
    <svg
      class="icon-inline"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M7 10v11" />
      <path d="M7 21H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3" />
      <path d="M7 10 11.2 2.8A2 2 0 0 1 15 4v5h4.4a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 18 21H7" />
    </svg>
  );
}

export function ThumbDown() {
  return (
    <svg
      class="icon-inline"
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      style={{ transform: 'rotate(180deg)' }}
    >
      <path d="M7 10v11" />
      <path d="M7 21H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3" />
      <path d="M7 10 11.2 2.8A2 2 0 0 1 15 4v5h4.4a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 18 21H7" />
    </svg>
  );
}
