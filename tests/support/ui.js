/**
 * Opens the Active tab of `/tasks` with the given URL filters (e.g. `{ priority: 'low' }`) and walks
 * the pages until a card with exactly this title is on the current page, at most 20 pages.
 * Returns the card locator; assertions on it stay in the test.
 */
export async function findTaskCard(page, title, filters = {}) {
  await page.goto(`/tasks?${new URLSearchParams(filters)}`);

  const card = page.getByRole('article').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
  const nextPage = page.getByRole('button', { name: 'Next page' });

  for (let pageNumber = 1; pageNumber <= 20; pageNumber++) {
    // The page indicator is rendered only after GET /api/tasks succeeded, so the page's cards are complete.
    await page.getByText(new RegExp(`^Page ${pageNumber} of \\d+ \\(\\d+ tasks\\)$`)).waitFor();
    if ((await card.count()) > 0 || !(await nextPage.isEnabled())) break;
    await nextPage.click();
  }
  return card;
}
