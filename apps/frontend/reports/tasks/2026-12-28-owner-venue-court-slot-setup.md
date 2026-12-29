# Plan: clarify the owner venue, court, and slot setup flow

## Goal

Make the setup order clear to venue owners: register a venue complex first, add one or more courts to that complex, then configure prices and available time slots for those courts.

## Current issue

On `/doi-tac/them-san`, the page heading says “Thêm sân vào cụm sân” and the empty-state subtitle says “Đăng ký cụm sân trước khi thêm sân.” Owners can interpret “sân” as the venue they are trying to create, while this form actually creates a court (a sân con) inside an already registered venue complex. The page also leaves the court form visible with no venue selected, even though submission is disabled.

## Planned changes

1. **Clarify names and sequence on the add-court page** (`src/pages/partner/PartnerAddVenue.tsx`):
   - Use “cụm sân” only for the owner’s venue/location and “sân con” for the individual playable court.
   - Change the title and form labels to make clear that this action adds a sân con to a cụm sân.
   - Replace the current empty-state warning with a short sequence: “Bạn cần đăng ký cụm sân trước. Sau khi tạo cụm sân, hãy thêm sân con, rồi thiết lập giá và khung giờ trống.”
   - Provide a prominent “Đăng ký cụm sân” action linking to `/doi-tac/thong-tin-cum-san`.
   - When no owned venue complexes exist, hide or replace the unusable court form instead of showing required fields that cannot be submitted.
   - Keep the form available when at least one owned venue complex exists and select the desired complex before creating a court.

2. **Explain the next step after a court is created** (`src/pages/partner/PartnerAddVenue.tsx`):
   - Update the success message to say the owner can now set pricing and availability slots in “Lịch & bảo trì.”
   - Add a direct action to `/doi-tac/lich-bao-tri` after successful court creation so the owner can continue setup.

3. **Align entry points to this flow**:
   - Review the empty states and “Thêm sân con” buttons on the venue management and pricing pages so they route to venue registration when no venue complex exists, and to court creation when one does.
   - Keep the venue approval explanation visible: a pending venue complex can be configured by its owner, but public booking is available only after admin approval and active court status.

## Acceptance criteria

- An owner with no venue complexes sees an explicit first step to register a venue complex and is not presented with a misleading or unusable court form.
- An owner with a venue complex can add a court (sân con) and sees the selected venue complex clearly.
- After adding a court, the owner is told where to configure prices and availability slots and can navigate there directly.
- Vietnamese copy consistently distinguishes “cụm sân,” “sân con,” and “khung giờ trống.”
- Existing API behavior and approval rules remain unchanged.

## Scope

- Frontend copy, empty states, conditional rendering, and navigation only.
- No backend or schema changes are planned.
