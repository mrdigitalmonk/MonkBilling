# MonkBills — By RiTik Jha · Digital Monk

Free GST invoice & bill generator for Indian shops.
Live: https://monk-bills.vercel.app

100% safe — your data is saved in your device only.

## Features
- Sign Up / Sign In with email OTP verification on sign-up
- Multi-page app: Billing, My Profile, Search Bills, Plans, Contact / Report Issue
- My Profile: save up to 2 shops free (name, phone, GSTIN, address, UPI ID) — billing then only needs customer details
- Shop chooser on billing when you have 2 shops; bill numbers are per shop (e.g. SGS-1001) and change automatically
- Date & time fetched automatically during billing and stamped on the bill
- GST invoice: CGST + SGST / IGST / No GST, discount, paid, balance due, amount in words
- UPI QR on the bill, PDF download (print), WhatsApp share
- Free plan: 100 saved bills, search old bills by bill number / customer
- Paid & customised bill plans available according to your needs — Contact Now form, callback within 24 hours
- Clean professional bill design; no MonkBills branding inside the bill document
- Works offline (PWA), perfect mobile view

## Tech
Static HTML/CSS/JS, localStorage on device, QRCode.js (MIT) via CDN.
Invoice layout originally inspired by Sparksuite simple-html-invoice-template (MIT); design since rebuilt.

## License
MIT — see LICENSE.
