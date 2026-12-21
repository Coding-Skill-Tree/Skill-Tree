## Purpose

Sidebar navigation is the shared member-facing navigation used by the skill map, the learning dashboard, the profile page, and the read-only demo. It exists so members can move between these pages and see the same identity summary everywhere.

## ADDED Requirements

### Requirement: Sidebar offers three destinations

The sidebar SHALL list exactly these items in this order: 學習地圖 linking to `/skillmap`, 學習儀錶板 linking to `/dashboard`, and 個人檔案 linking to `/profile`. The brand link SHALL lead to `/skillmap`. Following any of these links SHALL change the page without a full document reload.

#### Scenario: Member moves from the profile page to the dashboard

- **WHEN** a member on `/profile` activates 學習儀錶板
- **THEN** `/dashboard` is shown without a full document reload

### Requirement: Current page is marked

The sidebar SHALL mark exactly one item with `aria-current="page"`.

#### Scenario: Each page marks its item

- **WHEN** a page that uses the sidebar is shown
- **THEN** the item matching that page is marked

##### Example: page to marked item

| Page | Marked item |
| ---- | ----------- |
| `/skillmap` | 學習地圖 |
| `/demo` | 學習地圖 |
| `/dashboard` | 學習儀錶板 |
| `/profile` | 個人檔案 |

### Requirement: Narrow screens use a drawer

At viewport widths of 940px and below, the sidebar SHALL be hidden until the page header menu button opens it as a drawer with full item labels. The drawer SHALL close on its close button, on the backdrop, on the Escape key, and on choosing an item. Opening SHALL move focus to the close button, and dismissing without navigating SHALL return focus to the menu button.

#### Scenario: Dismiss with Escape

- **WHEN** a member at 375px width opens the drawer on `/profile` and presses Escape
- **THEN** the drawer closes and focus returns to the menu button

### Requirement: Member pages show the same identity summary

On `/skillmap`, `/dashboard`, and `/profile`, the sidebar SHALL show the signed-in member nickname and character avatar, and the level and experience points computed from the progress stored on the device. When member data cannot be loaded on `/skillmap` or `/dashboard`, the sidebar SHALL show the nickname 前端學習者 and the ST placeholder without an error message or redirect.

#### Scenario: Signed-in member switches pages

- **WHEN** a signed-in member visits `/skillmap`, `/dashboard`, and `/profile`
- **THEN** all three sidebars show the same nickname, avatar, level, and experience points

#### Scenario: Visitor is not signed in

- **WHEN** the member data request fails on `/dashboard`
- **THEN** the sidebar shows 前端學習者 and ST and the page stays on `/dashboard`

### Requirement: Demo does not read member data

On `/demo`, the sidebar SHALL show visitor identity with demo progress and MUST NOT request member account data.

#### Scenario: Teacher opens the demo

- **WHEN** a visitor opens `/demo`
- **THEN** the sidebar shows 前端學習者 and no member data request is sent
