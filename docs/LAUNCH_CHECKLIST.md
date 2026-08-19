# Launch Checklist

## Brand and design
- [ ] Header uses the mini icon
- [ ] Product photos are real and sharp
- [ ] Pink/sage pastel woodland palette feels consistent
- [ ] Test twinkles/glows/page transitions on desktop and mobile
- [ ] Test Reduced Motion accessibility

## Products
- [ ] Replace demo products with real products
- [ ] Confirm all product codes use 3-digit suffixes
- [ ] Enter private per-piece cost breakdowns
- [ ] Confirm Available / Pre-order / Sold Out / Archived / Draft statuses
- [ ] Available items show 2–4 day estimated delivery
- [ ] Pre-order/custom items show 10–14 day making time

## Delivery and payment
- [ ] Inside Dhaka = ৳70
- [ ] Outside Dhaka = ৳120
- [ ] Test default ship-together flow
- [ ] Test separate shipping with extra delivery charge
- [ ] Add real bKash receiving number
- [ ] Test bKash Verification Pending → Paid
- [ ] Test COD Unpaid → Paid after delivery

## Sticker program
- [ ] Confirm each sticker series uses its own saved card size
- [ ] Confirm 1 / 2 / 3 sticker earning rules
- [ ] Create the required sticker designs for Series 01 (six is the default starting size)
- [ ] Test physical Card ID such as WC-01-0042
- [ ] Test progress reaching that series’ final sticker → completion alert
- [ ] Record completion gift in Gift History
- [ ] Create Series 02 before customers need their next physical card

## Orders
- [ ] Website multi-item checkout creates one WEB order number
- [ ] Instagram manual order
- [ ] Facebook manual order
- [ ] University / in-person order
- [ ] Guest confirmation modal shows Whimsy No.
- [ ] Guest tracking works with Whimsy No. only
- [ ] Phone verification unlocks full guest order details

## Accounts
- [ ] Create account
- [ ] Log in / log out / forgot password
- [ ] Save phone + address
- [ ] Checkout auto-fills saved details but allows editing
- [ ] Link a previous guest order
- [ ] My Orders has sample/live cards and timelines
- [ ] Sticker Journey shows exactly the number of positions defined by the customer’s current series

## Custom requests
- [ ] Keychain and Phone Charm only at launch
- [ ] Email required; phone not required at inquiry stage
- [ ] Instagram handle optional
- [ ] Reference upload works
- [ ] Guest request chat works
- [ ] My Account Messages works
- [ ] Workshop message shortcut/unread badge works
- [ ] Private Maker Notes and checklist save
- [ ] Agreed Custom Details save
- [ ] Convert custom request to real order

## Workshop
- [ ] Current sidebar page has active pill
- [ ] Dashboard summary tiles are clickable
- [ ] Product status can be changed directly
- [ ] Product Archive can restore products
- [ ] Customer search works
- [ ] Gift History stays private
- [ ] Finance filters Today / Week / Month / All Time work
- [ ] COGS label includes “Cost of Goods Sold”
- [ ] Expense form spacing looks correct

## Final technical checks

```powershell
npm run typecheck
npm run build
```

Then test the production site on a phone before sharing the link publicly.
