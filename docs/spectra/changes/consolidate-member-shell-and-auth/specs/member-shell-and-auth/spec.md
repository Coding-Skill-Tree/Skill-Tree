## Purpose

Defines the shared shell (sidebar, page header, avatar menu) and the authentication pages (login, register, forgot password, reset password) for logged-in and logged-out members. It keeps route paths, shared auth components, and validation rules in one place so every page behaves consistently.

## ADDED Requirements

### Requirement: Single route table

The frontend SHALL define every member-facing route path in one module (`src/routes.js`) exporting a `ROUTES` object. Application routes, navigation links, redirects, and post-action navigation in the shell, the authentication pages, onboarding, and the profile page SHALL read paths from this object and SHALL NOT hand-write path strings.

#### Scenario: Navigation items use the route table

- **WHEN** the sidebar navigation items are built
- **THEN** the hrefs of the map, dashboard, and profile items equal `ROUTES.skillMap`, `ROUTES.dashboard`, and `ROUTES.profile`

#### Scenario: Path change is made in one place

- **WHEN** a value in `ROUTES` is changed
- **THEN** the sidebar brand link, the page header brand link, post-login redirect, logout redirect, and the `<Route path>` in `App.jsx` all follow the new value without further edits

#### Scenario: Only one route table exists for the covered pages

- **WHEN** the source under `src/page/member`, `src/page/shared-components`, and `src/page/auth` is searched for `export const ROUTES`
- **THEN** no match is found

### Requirement: Shared auth components and validators

Components and validators used by more than one authentication or profile page SHALL live under `src/page/auth/` and SHALL NOT live in the forgot-password or reset-password page folders. Email validation, password validation, and password confirmation validation SHALL be exported from a single validators module, with unchanged rules and messages.

#### Scenario: Register page uses the shared validators

- **WHEN** the register page validates a password
- **THEN** it imports `validatePassword` and `validateConfirm` from the shared auth validators module and not from a reset-password folder

##### Example: validation rules are unchanged

| Input | Function | Expected |
| ----- | -------- | -------- |
| `abc12345` | `validatePassword` | empty string (valid) |
| `abcdefgh` | `validatePassword` | `密碼需由 8 ~ 25 個英文字母與數字組成` |
| `abc12345` vs `abc12346` | `validateConfirm` | `兩次輸入的密碼不一致` |
| `  A@b.co ` | `normalizeEmail` | `a@b.co` |
| `not-an-email` | `validateEmail` | `請輸入有效的 Email` |

#### Scenario: Floating notice is shared

- **WHEN** the login, register, forgot-password, reset-password, or profile page shows a notice
- **THEN** each page renders the same `FloatingNotice` component, which disappears after 4 seconds

### Requirement: Uniform authentication page layout

The login, register, forgot-password, and reset-password pages SHALL render inside one shared layout component that renders the auth header and sets `document.title` for the current page. The title SHALL be restored to its previous value when the page unmounts.

#### Scenario: Forgot-password page sets its title

- **WHEN** a visitor opens the forgot-password page
- **THEN** `document.title` is `忘記密碼｜技能樹學習站`

#### Scenario: Reset-password page sets its title

- **WHEN** a visitor opens the reset-password page
- **THEN** `document.title` is `重設密碼｜技能樹學習站`

#### Scenario: Title is restored on leaving

- **WHEN** a visitor navigates from the login page to another page
- **THEN** `document.title` returns to the value it had before the login page mounted

#### Scenario: Auth header links use client-side navigation

- **WHEN** a visitor clicks the login or register button in the auth header on any of the four pages
- **THEN** navigation happens through the router without a full page reload

### Requirement: Single Google sign-in handling

Login and register pages SHALL share one Google credential handler. The handler SHALL send the credential to the Google auth API, navigate to onboarding when `onboardingCompleted` is false and to the skill map otherwise, and show the server message only for these error codes: `ACCOUNT_SUSPENDED`, `GOOGLE_ACCOUNT_MISMATCH`, `GOOGLE_EMAIL_UNVERIFIED`, `INVALID_GOOGLE_CREDENTIAL`, `RATE_LIMITED`. Any other failure SHALL show the generic message `系統錯誤，請稍後再試。`.

#### Scenario: Known error code shows the server message

- **WHEN** the Google auth API fails with code `ACCOUNT_SUSPENDED`
- **THEN** the page shows that error's server message in a floating notice

#### Scenario: Unknown failure shows the generic message

- **WHEN** the Google auth API fails with an unlisted code or a network error
- **THEN** the page shows `系統錯誤，請稍後再試。`

#### Scenario: Successful sign-in routes by onboarding state

- **WHEN** Google sign-in succeeds and the member has not completed onboarding
- **THEN** the browser navigates to `ROUTES.onboarding` with history replaced

### Requirement: Page header has no placeholder controls

The page header SHALL NOT render a notification button or an unread indicator while no notification feature is connected. The header avatar SHALL always open the avatar menu on wide screens and the mobile navigation drawer on narrow screens, and SHALL always use the avatar image passed by the page.

#### Scenario: No notification bell

- **WHEN** any page renders `PageHeader`
- **THEN** no element with the accessible name `通知` and no notification dot is present

#### Scenario: Avatar opens logout menu on wide screens

- **WHEN** a logged-in member clicks the header avatar at a viewport wider than 940px
- **THEN** a dropdown with the logout button is shown

#### Scenario: Avatar opens drawer on narrow screens

- **WHEN** a logged-in member clicks the header avatar at a viewport of 940px or narrower
- **THEN** the mobile navigation drawer opens

### Requirement: Sidebar is for logged-in members only

The sidebar SHALL always show the member nickname, avatar, level, and total XP supplied by the page, and SHALL always include the logout button inside the mobile drawer. It SHALL NOT keep guest-mode props or fallback display.

#### Scenario: Drawer shows logout

- **WHEN** the mobile drawer is open on any page that renders the sidebar
- **THEN** the logout button is present at the bottom of the drawer

#### Scenario: Profile page shares the member data hook

- **WHEN** the profile page renders its sidebar
- **THEN** nickname, avatar, and stats come from the same shared sidebar member hook used by the skill map and dashboard pages

### Requirement: Single profile update API function

The member service SHALL expose exactly one function for updating username and avatar through `PATCH /me/profile`. Onboarding and the profile editor SHALL both call it.

#### Scenario: Onboarding and profile editor use the same call

- **WHEN** a member submits the onboarding form or saves the profile editor
- **THEN** both send `PATCH /me/profile` with `{ username, avatarId }` through the same service function
