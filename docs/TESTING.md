# LankaMarket: final end-to-end test script

Use two accounts: **Account A** (admin) and **Account B** (normal user, in a private window).
Tick each box. Test on your phone as well as your computer.

## Accounts
- [ ] A: register, confirm email (if enabled), log in, log out, log in again
- [ ] A: wrong password shows a clear error
- [ ] A: forgot password email arrives, new password works
- [ ] B: register a second account
- [ ] Logged out: /favorites, /dashboard, /listings/new and /profile all redirect to login and return afterwards
- [ ] B visiting /admin gets a 404

## Profile
- [ ] B: edit name, bio, district, city and photo; the navbar avatar updates
- [ ] B: a 3 MB profile photo is rejected with a clear message

## Listings
- [ ] B: submit an empty listing form, field errors appear
- [ ] B: create a listing with 3 phone photos; they upload quickly and appear on the dashboard
- [ ] B: edit it (price, remove a photo, change the cover)
- [ ] B: mark as sold, relist, then delete another listing; its photos disappear from Storage
- [ ] A: cannot edit B's listing (no edit button, /listings/<id>/edit shows 404)

## Browse and search
- [ ] Search by a title word and a description word
- [ ] Every filter alone and combined: category, subcategory, district, min and max price, condition
- [ ] All three sort orders
- [ ] No results shows the empty state with a clear button
- [ ] Paging works with more than 12 listings (create extras if needed)

## Details, favorites, reports
- [ ] Gallery arrows, thumbnails and keyboard arrows work
- [ ] Share copies the link (desktop) or opens the share sheet (phone)
- [ ] Pasting a listing link into WhatsApp shows a preview with the photo (needs the deployed site)
- [ ] A: heart a listing; it appears on /favorites; un-heart removes it
- [ ] A: report B's listing; reporting it again is blocked; own listing has no Report button

## Admin
- [ ] Overview numbers match reality
- [ ] Resolve a report (dismiss one, remove another listing)
- [ ] Suspend B: login blocked, B's listings hidden; reactivate restores both
- [ ] Add, rename, hide and delete a category; deleting one with listings is blocked

## Limits and safety
- [ ] No service-role key anywhere in the code or in Vercel variables
- [ ] .env.local is not on GitHub
- [ ] Pages still work with JavaScript-heavy features blocked? (browse filters work without JS)
- [ ] Tab through the home page with the keyboard: the first Tab shows "Skip to content" and focus is always visible
