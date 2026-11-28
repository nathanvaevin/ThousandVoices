/* ==========================================================================
   Imago Solis — where guests are stored
   ==========================================================================
   Paste the two values from Supabase → Project Settings → API.

   Both are safe to publish. The "anon" / "publishable" key is designed to sit
   in a web page: row-level security (see supabase.sql) limits it to adding a
   guest. It cannot read, change or delete anything.

   NEVER paste the "service_role" / "secret" key here. That one bypasses every
   rule and this file is public.
   ========================================================================== */

window.IMAGO_CONFIG = {
  /* Each guest is emailed here, through formsubmit.co. Works without any
     account. The FIRST submission sends this address an activation email —
     click the link in it once, and every guest after that arrives. */
  relayEmail: "nathanvaevin@gmail.com",

  /* Optional, for the guest book at /crm. Leave empty until Supabase is set
     up; guests are still emailed in the meantime. */
  supabaseUrl: "",        // e.g. "https://abcdefghijklmnop.supabase.co"
  supabaseAnonKey: ""     // the anon / publishable key
};
