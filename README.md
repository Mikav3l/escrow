# VaultDrop — locked video delivery

This frontend is configured for the existing Escrow Supabase project. The revised database, private storage, receipt upload and download Edge Functions have already been deployed. Do not run the older VaultDrop migration or use the earlier ZIP.

## Deploy
Upload the contents of this folder to a private GitHub repository, then import it into Vercel. Framework: Other; build command: `npm run build`; output directory: `dist`; no environment variables required. Use a plan that permits commercial use if accepting client payments. `/admin` is the admin dashboard. Sign in with the already-authorized Supabase account.

## Workflow
Create a delivery in the admin dashboard, upload one final MP4, enter the ETB amount, and generate/copy the random private link. The client sees only an abstract blurred lock screen, not frames of the uploaded video. CBE and Telebirr payment defaults are preconfigured in the database. The customer submits a PNG/JPG/WebP screenshot (max 5 MB). The admin can view the screenshot privately and must independently verify receipt in their own bank or Telebirr account before clicking Approve & Unlock. A screenshot never proves that money was received. The original video then becomes playable and downloadable via a 60-minute signed URL. A holder of the delivery link may access the released file; share only with the intended customer.

## Testing and limitations
Run `npm test` and `npm run build` locally. Local tests cover demo workflows and frontend checks, not real uploads or live payment verification. Test the entire flow using a small non-sensitive sample video before real client use. Supabase upload/storage limits may apply. Receipt submissions are limited to ten per delivery and at least thirty seconds apart to limit abuse. The preview is an abstract placeholder, not a blurred copy of the real video. Payment receipts and original video remain private in Supabase storage. No automatic payment confirmation or transfer checking is implemented. Payment method details are user supplied, not independently verified. Telebirr account holder name has not been confirmed.
