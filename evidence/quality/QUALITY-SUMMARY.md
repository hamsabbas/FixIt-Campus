# Quality summary

## Automated tests (`npm test`)
- Original code: 8/8 pass (`npm-test-original.txt`).
- Final code: 9/9 pass (`npm-test-final.txt`); test 9 is the regression test for diagnosis case 1.

## Live-server evidence (`npm run evidence:http`)
38/38 checks pass, see `../http/SUMMARY.txt`. Each check compares the stored database rows, not only the status code.

## axe scan (WCAG 2.1 A and AA), 7 page states
| Page state | Before the fixes | After |
|---|---|---|
| login | color-contrast (4 elements) | 0 violations |
| requests list (student) | color-contrast, label-content-name-mismatch (22 elements) | 0 violations |
| new request form | color-contrast (14 elements) | 0 violations |
| request details (student) | color-contrast (24 elements) | 0 violations |
| requests list (staff) | color-contrast, label-content-name-mismatch (30 elements) | 0 violations |
| request details (staff) | color-contrast (24 elements) | 0 violations |
| requests list (mobile) | color-contrast, label-content-name-mismatch (27 elements) | 0 violations |

Fixes: text colours darkened to at least 4.5:1 contrast (end of `public/css/styles.css`); removed the `aria-label` on request cards so their accessible name is their visible text.

## Lighthouse (before → after the skip-link and robots.txt fixes)
| Page | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| login-mobile | 99 | 98 → 100 | 100 | 91 → 100 |
| login-desktop | 100 | 98 → 100 | 100 | 91 → 100 |
| list-mobile | 99 | 100 | 100 | 91 → 100 |
| list-desktop | 100 | 100 | 100 | 91 → 100 |

"list" pages were run signed in (session cookie passed to Lighthouse). Google Fonts could not be downloaded in the test environment, so those two font requests were blocked during the Lighthouse runs.
Fixes: `id="main-content"` added to the sign-in page so the skip link has a target; `public/robots.txt` added (before, /robots.txt returned the HTML page).

## Keyboard-only test (`keyboard-log.json`)
First Tab reaches "Skip to main content"; then email, password, Sign in. Sign-in was completed with typing, Tab and Enter only. Every focused control showed a 3 px outline.

## Responsive
Screens checked at 1280 px and 390 px (`../ui/12-mobile-list.png`); no horizontal scrolling at 390 px.

## Browsers
J1-J3 completed in Google Chrome and in Microsoft Edge on Windows (`edge-sign-in.png`, `edge-test.png`: request #4 created by a student and moved to Assigned by staff). Firefox and Safari not yet tested (D-6).
