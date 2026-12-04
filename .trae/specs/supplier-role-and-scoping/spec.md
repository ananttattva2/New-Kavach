# Supplier Role & Data Scoping - Product Requirements Document

## Overview
- **Summary**: Introduce a "Supplier" user role so admins can invite suppliers by email, and ensure suppliers who sign in can only view the components and supplier details they are associated with across the audit workspace.
- **Purpose**: Let external suppliers participate in the audit workflow with read-only, scoped access to their own data, while keeping all other clients' and suppliers' data hidden.
- **Target Users**: Super Admin / Admin (invite & assign), Supplier (scoped, read-only view).

## Goals
- Add a "Supplier" role with minimal, view-only permissions.
- Let an admin invite a supplier by email and assign the Supplier role, including the supplier name used to match records.
- Activate the "Roles & permissions" menu item with a readable role/permission matrix.
- When a supplier signs in, they see only the registrations and components where their supplier name appears, and the workspace is read-only.

## Non-Goals
- Allowing suppliers to edit any audit data (read-only only).
- Building a separate supplier portal or redesigning the audit workspace UI.
- Changing the existing role/permission assignment logic for internal roles.
- Real-time supplier-name matching across historical data beyond exact name match.

## Background & Context
- Existing roles live in `src/lib/roles.ts` (`USER_ROLES`). Permissions and role defaults live in `src/lib/permissions.ts`.
- The User model (`src/models/User.ts`) stores `role` and optional `permissions`. `UserInvite` stores pending invites.
- Sessions are JWTs (`src/lib/auth.ts`); `SessionPayload` carries `sub, name, email, role, permissions`.
- The supplier name is stored per finished-good row as `FinishedGoodRow.supplierName`. Components/supplier/PCR rows are joined to FG rows by shared `id`/`sourceComponentId`.
- `clientVisibilityFilter(role, sub)` currently returns `{ createdBy: sub }` for non-admin roles; suppliers did not create registrations, so they need a different visibility rule.
- All product-compliance PUT routes already enforce `audits.manage`, so a supplier with only `audits.view` cannot write.
- The "Roles & permissions" sidebar item is currently `available: false` (renders as "Soon").

## Functional Requirements
- **FR-1**: A new "Supplier" role is added to `USER_ROLES` with default permissions `dashboard.view` and `audits.view`.
- **FR-2**: The User and UserInvite schemas gain an optional `supplierName` field, populated when the role is Supplier.
- **FR-3**: The session JWT includes `supplierName` for supplier users; server code can read it from `getSession()`.
- **FR-4**: The invite form shows a "Supplier name" field when the selected role is Supplier; the value is persisted on the invite and copied to the created user on acceptance.
- **FR-5**: The client list page shows a supplier only registrations that contain at least one finished-good row whose `supplierName` matches the supplier's name (case-insensitive, trimmed).
- **FR-6**: The onsite audit page filters all product-compliance data (finished goods, components, suppliers, PCR, supplier CTO, FG/SKU audit) to only rows belonging to the supplier's matched components.
- **FR-7**: The audit workspace is read-only for suppliers (no save/upload/delete controls); the data tables display only the scoped rows.
- **FR-8**: The "Roles & permissions" menu item is activated (`available: true`, href set) and renders a readable role/permission matrix page.
- **FR-9**: Navigation and page guards permit Supplier role to access Dashboard and the Plastic Waste audit workspace; Administration items remain hidden.

## Non-Functional Requirements
- **NFR-1**: Supplier users cannot modify any audit data (enforced by `audits.view` only + existing route guards).
- **NFR-2**: Supplier-scoped filtering is applied server-side so no out-of-scope data reaches the client.
- **NFR-3**: Existing internal roles and permissions behave exactly as before.
- **NFR-4**: Build passes with no TypeScript errors.

## Constraints
- **Technical**: Next.js 16 App Router, Mongoose, server-side `getSession()`, Ant Design tables, Tailwind v4.
- **Business**: Supplier name match is exact (trimmed, case-insensitive) against `FinishedGoodRow.supplierName`.
- **Dependencies**: Existing `USER_ROLES`, `PERMISSION_IDS`, `canAssignRole`, `clientVisibilityFilter`, product-compliance tables.

## Assumptions
- A supplier is matched by the `supplierName` string stored on finished-good rows; admin enters the exact supplier name during invite.
- Suppliers need read-only access; they should not see edit/save/upload actions.
- The existing client list can tolerate in-memory filtering for suppliers because the set of plastic-waste registrations is bounded.

## Acceptance Criteria

### AC-1: Supplier role exists with view-only defaults
- **Type**: `rule`
- **Given**: The roles/permissions config is loaded
- **When**: `USER_ROLES` is inspected and `ROLE_DEFAULT_PERMISSIONS["Supplier"]` is read
- **Then**: "Supplier" is present and its default permissions equal `["dashboard.view", "audits.view"]`
- **Pass Condition**: Both checks true
- **Evidence**: `src/lib/roles.ts` and `src/lib/permissions.ts` source

### AC-2: Invite form captures supplier name for Supplier role
- **Type**: `rule`
- **Given**: An admin opens the Invite user dialog
- **When**: The role is set to "Supplier"
- **Then**: A "Supplier name" input is shown, required, and submitted with the invite
- **Pass Condition**: Field appears only for Supplier role and is included in POST payload
- **Evidence**: `UserManagementPanel.tsx` invite form + `api/admin/users` route

### AC-3: Supplier session carries supplierName
- **Type**: `rule`
- **Given**: A user with role Supplier and a `supplierName` value signs in
- **When**: `getSession()` is called on any server route
- **Then**: `session.supplierName` equals the stored supplier name
- **Pass Condition**: `session.supplierName` is populated
- **Evidence**: `verify-otp` route creates token with `supplierName`; `auth.ts` `SessionPayload` includes field

### AC-4: Supplier client list is scoped
- **Type**: `rule`
- **Given**: A supplier signs in and visits `/dashboard/plastic-waste/clients`
- **When**: The page loads registrations
- **Then**: Only registrations containing at least one FG row with matching `supplierName` are listed
- **Pass Condition**: No registration outside the supplier's scope appears
- **Evidence**: `plastic-waste/clients/page.tsx` filtering logic

### AC-5: Audit workspace data is scoped to supplier's components
- **Type**: `rule`
- **Given**: A supplier opens an onsite audit plant page
- **When**: `ProductComplianceWorkspace` receives its initial data
- **Then**: FG, component, supplier, PCR, supplier-CTO, and FG/SKU audit rows are limited to the supplier's components
- **Pass Condition**: Every visible row belongs to a component whose FG `supplierName` matches
- **Evidence**: `onsite/[plantId]/page.tsx` server-side filtering

### AC-6: Audit workspace is read-only for suppliers
- **Type**: `rule`
- **Given**: A supplier views the audit workspace
- **When**: Any product-compliance tab renders
- **Then**: No Save/Upload/Delete/Edit controls are visible; inputs are disabled or hidden
- **Pass Condition**: No action controls present for supplier role
- **Evidence**: `ProductComplianceWorkspace.tsx` passes `readOnly`; each table respects it

### AC-7: Roles & permissions page is active and readable
- **Type**: `rule`
- **Given**: An admin navigates to Administration
- **When**: They click "Roles & permissions"
- **Then**: A page renders showing each role and its default permissions
- **Pass Condition**: Menu item is clickable (no "Soon" badge) and page loads with role matrix
- **Evidence**: `navigation.ts` item + `dashboard/admin/roles/page.tsx`

### AC-8: Existing roles unaffected
- **Type**: `rule`
- **Given**: A non-supplier user (Admin, Auditor, etc.) signs in
- **When**: They use the workspace
- **Then**: Their permissions, visibility, and editable behavior are unchanged
- **Pass Condition**: No regression for internal roles
- **Evidence**: Manual verification of Admin path + build success

### AC-9: Build succeeds
- **Type**: `rule`
- **Given**: All changes are in place
- **When**: `next build` runs
- **Then**: Build completes with exit code 0
- **Pass Condition**: Exit code 0
- **Evidence**: `npx next build` output

## Open Questions
- [ ] Should suppliers see the FG/SKU Audit Remarks tab (read-only)? Assumed yes, scoped to their components.
