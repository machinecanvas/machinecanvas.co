import { proofPage } from "@/lib/server/proof";

// Opened from the admin's email, not the app, so it's guarded by the long key in the link.
export const GET = proofPage;
export const POST = proofPage;
