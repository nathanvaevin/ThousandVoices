/* ==========================================================================
   Imago Solis — where guests are stored
   ==========================================================================
   Paste the two values from Supabase → Project Settings → API.

   Both are safe to publish. The "publishable" (or older "anon") key is
   designed to sit in a web page: without a sign-in, all it can do is leave a
   guest's details. It cannot read, change or delete anything.

   NEVER paste the "service_role" / "secret" key here. That one bypasses every
   rule and this file is public.
   ========================================================================== */

window.IMAGO_CONFIG = {
  /* Each guest is emailed here, through formsubmit.co. Works without any
     account. The FIRST submission sends this address an activation email —
     click the link in it once, and every guest after that arrives. */
  relayEmail: "nathanvaevin@gmail.com",

  /* Where guests are kept, and what the door (/door) talks to. Until the key
     is filled in, guests are still emailed but not stored. */
  supabaseUrl: "https://dkdbyqddwmpsepiwtbyq.supabase.co",
  supabaseAnonKey: "sb_publishable_OKLRHFWeyASRD9ZErMkPYg_PfezcQ7b"     // the publishable key, starts with sb_publishable_
};
