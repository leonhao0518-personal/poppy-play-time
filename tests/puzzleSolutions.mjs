// Pass directly to page.evaluate. These are ordinary player presses.
// Clicks are independent of the production solution checks.
export function solveTerminal(id) {
  const paths = [
    [0, 2, 2, 3, 3, 3, 4, 5, 6, 6, 7],
    [0, 1, 1, 4, 2, 4],
    [4, 2, 2, 1, 1, 6, 6, 8, 1, 1],
    [0, 1, 4, 7, 8],
    [0, 1, 1, 2, 2, 0, 1, 2, 0, 1, 1, 2, 2, 0],
    [0, 1, 1, 1, 2, 2],
    [0, 3, 5, 11, 12, 14, 15],
    [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 8, 9, 9, 9, 10, 11, 11, 12, 12, 12, 13, 15],
    [1, 2, 5, 10, 10, 14, 12, 14, 12, 16, 5, 5, 16, 7, 7, 1, 1],
    [0, 3, 1, 5, 2, 5, 3, 4],
    [1, 1, 2, 2, 2, 2, 2, 3],
    [0, 2, 2, 1, 0, 2, 1, 3, 2, 1, 3, 0, 0, 2, 1, 3, 2, 1, 3, 0],
  ];
  const host = document.getElementById('consoleHost');
  host.querySelector('[data-op=reset]').click();
  for (const part of paths[id]) {
    const button = host.querySelector('[data-part="' + part + '"]');
    if (!button || button.disabled) throw new Error('Blocked press ' + part + ' on terminal ' + id);
    button.click();
  }
}
