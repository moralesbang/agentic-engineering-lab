# Account interactions for review

**T004 approved on 2026-12-16.** The user approved this proposal and glyph for both pages and widths in the implementation conversation. This is the accepted design for the Astra 6.3 requirement. No separate visual reference was supplied.

| Page | Desktop at 1280 px | Mobile at 390 px |
| --- | --- | --- |
| Projects | Keep the brand on the left. Group database status and account at the right. Keep the project form and list below. | Keep the brand and account action on row one. Place database status below. |
| Project issues | Keep All projects next to the account action. Preserve the issue heading and cards. | Place All projects above the heading. Keep account in the same position as Projects. |

On either page use a named button with a decorative [Lucide CircleUserRound](https://lucide.dev/icons/circle-user-round) from lucide-react 1.91.0, ISC, copyright 2026 Lucide Icons and Contributors. Retain the package license. Hide the SVG from assistive technology. Use a 44 px minimum target and visible indigo focus outline. Open a labelled dialog up to 420 px wide on desktop and inset 16 px on mobile. Allow vertical scrolling. Move focus to the heading, contain Tab, close on Escape where safe and restore focus to the opener or the next valid heading.

| State | Visible content and actions on both pages |
| --- | --- |
| Checking | Show busy skeletons matching the page. Hide private data and block editing until verified. Leave health available. |
| Anonymous | Show **Link account** and offer **Sign in**. Keep an inline warning by the link action. “Clearing browser data or leaving this workspace unused for 365 days can permanently end access. Link an account to return by signing in.” |
| Link | Label Email and Password. Explain the 15–128 character limit and lack of password reset before submit. Allow paste and new-password autofill. On duplicate offer sign-in. On competing registration refresh the winner and preserve same-owner drafts for review. |
| Sign in | Allow current-password autofill. Keep unknown and incorrect credentials indistinguishable. Associate each field error and focus the first error. Disable duplicate submission. |
| Switch with saved anonymous work | Explain permanent loss and that work stays separate. Default focus to **Cancel**. Offer **Link account** and **Switch and lose access**. Skip this step for drafts alone. |
| Registered | Show **Account**, the current email inside the dialog and **Log out**. Mask immediately during switch or logout. Clear old owner data and return to an empty anonymous workspace after successful logout and bootstrap. |
| Expired or uncertain | Offer **Sign in** and **Start empty workspace** for recognized registered expiry or invalid credentials. For a lost link reply with no replacement, explain registration may have completed and offer sign-in without automatic creation. Restart anonymously on anonymous expiry. |
| Limited or unavailable | Show the affected action’s wait in seconds and allow deliberate retry when ready. Keep independent actions available. On persistence or coordination failure keep editing blocked, explain the problem and offer retry. Announce errors without announcing every tick. |

Verify both widths with keyboard and screen reader during T126. Record implementation results separately.
