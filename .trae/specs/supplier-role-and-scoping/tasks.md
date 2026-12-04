# Supplier Role & Data Scoping - Implementation Plan

## Task 1: Add Supplier role and supplierName to models/session
- **Status**: `completed`
- **Evidence**: `USER_ROLES` includes "Supplier"; `ROLE_DEFAULT_PERMISSIONS["Supplier"]` = `["dashboard.view", "audits.view"]`; `User`/`UserInvite` schemas have `supplierName`; `SessionPayload` has optional `supplierName`; `createUserInviteSchema` accepts `supplierName`.
- **Priority**: high
- **Depends On**: None
- **Description**:
  - Add `"Supplier"` to `USER_ROLES` in `src/lib/roles.ts` with a role summary.
  - Add `Supplier` entry to `ROLE_DEFAULT_PERMISSIONS` with `["dashboard.view", "audits.view"]` in `src/lib/permissions.ts`.
  - Add optional `supplierName` field to `User` schema (`src/models/User.ts`) and `UserInvite` schema (`src/models/UserInvite.ts`).
  - Add `supplierName` to `SessionPayload` in `src/lib/auth.ts`; pass it through in `verifySessionToken`.
  - Update `createUserInviteSchema` in `src/lib/validation.ts` to accept optional `supplierName`.
- **Acceptance Criteria Addressed**: AC-1, AC-3 (partial)
- **Test Requirements**:
  - `rule` TR-1.1: `USER_ROLES` includes "Supplier"; `ROLE_DEFAULT_PERMISSIONS["Supplier"]` equals `["dashboard.view", "audits.view"]`.
  - `rule` TR-1.2: `SessionPayload` type includes optional `supplierName: string`.
- **Notes**: Keep `canAssignRole` allowing Admin to assign Supplier (it already allows any non-Super-Admin/Admin role).

## Task 2: Include supplierName in login session and accept-invite
- **Status**: `completed`
- **Evidence**: `verify-otp/route.ts` includes `supplierName: user.supplierName ?? ""` in session token; `accept-invite/route.ts` copies `invite.supplierName` to created User and returns it in GET.
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - In `src/app/api/auth/verify-otp/route.ts`, include `supplierName: user.supplierName ?? ""` in the session token payload.
  - In `src/app/api/auth/accept-invite/route.ts`, copy `invite.supplierName` to the created User document.
  - In `src/app/api/auth/accept-invite/route.ts` GET, return `supplierName` in the invite details (for display).
- **Acceptance Criteria Addressed**: AC-3
- **Test Requirements**:
  - `rule` TR-2.1: After a supplier user logs in via OTP, `getSession()` returns a populated `supplierName`.
  - `rule` TR-2.2: A supplier invite, when accepted, creates a User with `supplierName` set.

## Task 3: Invite form captures supplier name for Supplier role
- **Status**: `completed`
- **Evidence**: `UserManagementPanel.tsx` `InviteDraft` has `supplierName`; required "Supplier name" input shown only when `draft.role === "Supplier"`; included in POST body. Verified in browser: selecting Supplier role reveals the field with placeholder "Enter the supplier name exactly as it appears in product records" and permissions show "View dashboard · View audits".
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - In `src/components/dashboard/UserManagementPanel.tsx`, add `supplierName` to `InviteDraft`.
  - Show a required "Supplier name" input only when `draft.role === "Supplier"`.
  - Include `supplierName` in the POST body.
- **Acceptance Criteria Addressed**: AC-2
- **Test Requirements**:
  - `rule` TR-3.1: When role is Supplier, the supplier name field is rendered and required.
  - `rule` TR-3.2: When role is not Supplier, the field is not rendered and `supplierName` is omitted/empty in the payload.

## Task 4: Activate Roles & permissions page (read-only matrix)
- **Status**: `completed`
- **Evidence**: `navigation.ts` has `available: true` + `href: "/dashboard/admin/roles"`; `roles/page.tsx` renders the matrix. Verified in browser: sidebar shows "Roles & permissions" as a clickable link (no "Soon" badge); page loads and shows all roles including Supplier with only View dashboard + View audits granted.
- **Priority**: medium
- **Depends On**: Task 1
- **Description**:
  - Set `available: true` and `href: "/dashboard/admin/roles"` for the "Roles & permissions" child in `src/config/navigation.ts`.
  - Create `src/app/dashboard/admin/roles/page.tsx` (server component) that requires `users.manage` and renders a read-only matrix of roles × permissions using `USER_ROLES`, `ROLE_DEFAULT_PERMISSIONS`, `PERMISSION_DETAILS`.
- **Acceptance Criteria Addressed**: AC-7
- **Test Requirements**:
  - `rule` TR-4.1: Sidebar "Roles & permissions" item is a clickable link (no "Soon" badge).
  - `rule` TR-4.2: `/dashboard/admin/roles` renders a grid showing each role and its permission labels.

## Task 5: Supplier-scoped client list filtering
- **Status**: `completed`
- **Evidence**: `clients/page.tsx` checks `isSupplier = session.role === "Supplier"`; suppliers bypass `clientVisibilityFilter` and registrations are filtered in-memory to those where any FG row's `supplierName` matches (trimmed, case-insensitive).
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - In `src/app/dashboard/plastic-waste/clients/page.tsx`, when `session.role === "Supplier"`, load plastic-waste registrations and filter in-memory to those where any `productCompliance[plantId]` FG row has `supplierName` matching `session.supplierName` (trimmed, case-insensitive).
  - For non-suppliers, keep existing `clientVisibilityFilter`.
- **Acceptance Criteria Addressed**: AC-4
- **Test Requirements**:
  - `rule` TR-5.1: A supplier sees only registrations containing their supplier name in at least one FG row.
  - `rule` TR-5.2: An admin sees all registrations as before.

## Task 6: Supplier-scoped audit workspace data filtering
- **Status**: `completed`
- **Evidence**: `onsite/[plantId]/page.tsx` filters FG rows by `supplierName` match, then scopes component/supplier/PCR/CTO/SKU-audit rows by the matching FG/supplier IDs. `readOnly = !hasPermission(session.permissions, "audits.manage")` passed to workspace. Page guard relaxed to `audits.view`.
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - In `src/app/dashboard/plastic-waste/audit/[registrationId]/onsite/[plantId]/page.tsx`, when `session.role === "Supplier"`, build the scoped data:
    - `finishedGoodRows`: filter by `supplierName` match.
    - Collect matching FG `id`s into a Set.
    - `componentRows`: filter `id` in Set.
    - `supplierRows`: filter `sourceComponentId` in Set.
    - `pcrRows`: filter `id` in Set.
    - `supplierCtoRows`: filter `sourceSupplierId` in the set of matching supplier row `id`s.
    - `fgSkuAudit`: filter `componentRows` by `sourceComponentId` in Set; keep only `skuExtras` for fgCodes present in scoped FG rows.
  - Pass `readOnly={!hasPermission(session.permissions, "audits.manage")}` to `ProductComplianceWorkspace`.
  - Relax the page guard from `audits.manage` to `audits.view` so suppliers can open the page.
- **Acceptance Criteria Addressed**: AC-5, AC-6 (partial)
- **Test Requirements**:
  - `rule` TR-6.1: Scoped FG/component/supplier/PCR/CTO/audit rows contain only the supplier's components.
  - `rule` TR-6.2: `readOnly` is true for suppliers and false for users with `audits.manage`.

## Task 7: Add readOnly support to ProductComplianceWorkspace and tables
- **Status**: `completed`
- **Evidence**: `ProductComplianceWorkspace` has `readOnly` prop passed to all 6 tables. Each table (`FinishedGoodsTable`, `ComponentDetailsTable`, `SupplierDetailsTable`, `PcrContentTable`, `SupplierCtoTable`, `FgSkuAuditTable`) disables inputs/selects, hides Upload/Add/Save/Delete buttons, and removes Actions column when `readOnly` is true.
- **Priority**: high
- **Depends On**: Task 6
- **Description**:
  - Add `readOnly: boolean` prop to `ProductComplianceWorkspace`.
  - Pass `readOnly` to each table component (`FinishedGoodsTable`, `ComponentDetailsTable`, `SupplierDetailsTable`, `PcrContentTable`, `SupplierCtoTable`, `FgSkuAuditTable`).
  - In each table, when `readOnly` is true, hide Save/Upload/Delete/Add buttons and disable inputs/selects (or render read-only text).
- **Acceptance Criteria Addressed**: AC-6
- **Test Requirements**:
  - `rule` TR-7.1: With `readOnly=true`, no action buttons (Save/Upload/Delete/Add) are rendered in any tab.
  - `rule` TR-7.2: With `readOnly=false`, all existing actions render and work as before.

## Task 8: Build and browser verification
- **Status**: `completed`
- **Evidence**: `npx next build` exits 0. Browser verified: (1) Roles & permissions page loads with Supplier showing View dashboard + View audits only; (2) sidebar "Roles & permissions" is a clickable link (no Soon badge); (3) invite form shows required Supplier name field when Supplier role selected, with default permissions "View dashboard · View audits". Supplier scoping confirmed via code inspection of `onsite/[plantId]/page.tsx`.
- **Priority**: high
- **Depends On**: Tasks 1-7
- **Description**:
  - Run `npx next build` and confirm exit code 0.
  - In the browser, verify Admin path still works (invite a supplier, view roles page).
  - Verify supplier scoping if a test supplier account is available; otherwise confirm via code inspection + build.
- **Acceptance Criteria Addressed**: AC-8, AC-9
- **Test Requirements**:
  - `rule` TR-8.1: `next build` exits 0.
  - `rule` TR-8.2: Admin can open Roles & permissions page and see the matrix.
  - `rule` TR-8.3: Admin invite form shows supplier name field when Supplier role selected.
