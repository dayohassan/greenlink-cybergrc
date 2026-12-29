// Sign-in settings. Leave both values empty to run the browser-only demo with sample data.
// After creating a Supabase project (see docs/login-setup.md), paste its Project URL and its
// publishable key (starts with sb_publishable_) or legacy "anon" key. These two values are meant to be
// public: the database rules in docs/supabase-setup.sql decide what each signed-in user can do.
// NEVER put the secret / service_role key here.
window.GREENLINK_CONFIG = {
  supabaseUrl: "https://kburzmrwweqtacjduihk.supabase.co",
  supabaseKey: "sb_publishable_4GV74BkR6gplpDlun0A7YA_M94F8Qo2",
  idleMinutes: 15 // automatic sign-out after inactivity (HIPAA automatic logoff, 45 CFR 164.312(a)(2)(iii))
};
