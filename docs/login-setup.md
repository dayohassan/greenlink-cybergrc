# Turning on sign-in (Supabase)

Until these steps are done, Greenlink runs as a browser-only demo. Once they're done, everyone signs in with their own account and works in one shared workspace for their organization. The database rules then decide what each role can see and change, not the web page.

Time needed: about 15 minutes.

## 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com), sign up (free), and click **New project**.
2. Name it `greenlink`, choose a strong database password (store it in your password manager), and pick a US region (for example East US).

## 2. Create the tables and security rules
1. In the project, open **SQL Editor → New query**.
2. Paste the whole of [`supabase-setup.sql`](supabase-setup.sql) and click **Run**. It should finish with "Success. No rows returned".

## 3. Configure sign-in
In **Authentication**:
- **URL Configuration**: set **Site URL** to `https://dayohassan.github.io/greenlink-cybergrc/` and add the same address under **Redirect URLs**. If you move the app to your own domain, add that too.
- **Sign In / Providers → Email**: keep Email enabled and **Confirm email** on. Set the minimum password length to **12**. On paid plans, also turn on **leaked password protection**.
- **Emails → SMTP Settings**: Supabase's built-in email is for testing only and sends just a few emails an hour. Before inviting staff, connect your own email service (for example Microsoft 365, Google Workspace, Resend or SendGrid) so confirmation and reset emails arrive reliably.
- **Multi-factor**: authenticator app (TOTP) is on by default; leave it on.

## 4. Connect the app
1. Open **Project Settings → API Keys** and copy:
   - the **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - the **publishable key** (starts with `sb_publishable_`), or the legacy **anon** key
2. Put them in [`js/config.js`](../js/config.js), or send them to Claude to publish.

Both values are designed to be public. **Never** use the **secret** or **service_role** key. It bypasses every rule. The app refuses to start if one is pasted by mistake.

## 5. First sign-in
1. Open the site, choose **Create an account** with your work email, and confirm it from your inbox.
2. Sign in and **create your organization**. You become its **Admin**, and the setup wizard opens (size, officers, sample or empty start).
3. In **Settings → Your account**, turn on **two-step sign-in**.
4. In **Settings → Users & roles**, invite colleagues by email with a role. Greenlink doesn't send the invitation email: tell them to create an account with that address, and they join automatically once it's confirmed.
5. Medium and large organizations: tick **Require two-step sign-in for everyone**.

## Roles
| Role | Can do |
|---|---|
| Admin | Everything, plus invite and remove people, change roles, sign-in rules, reset or import data |
| Privacy Officer | Edit the whole HIPAA program |
| Security Officer | Edit the whole HIPAA program |
| Viewer | Read only: board members, auditors, department heads |

## What protects the data
- **Database rules (Row Level Security)**: people see only organizations they belong to. Only Admins and officers can save changes. Only Admins manage users. An organization always keeps at least one Admin.
- **Two-step sign-in**: once a person turns it on, the database refuses their data without the second step. An Admin can require it for the whole organization.
- **Automatic sign-out** after 15 minutes without activity (change `idleMinutes` in `js/config.js`), with a one-minute warning.
- **Save conflicts**: if two people edit at the same time, the second save is refused rather than overwriting the first, and the person is asked to reload.
- **Activity log**: sign-ins, sign-outs, time-outs, invitations, role changes, removals, two-step changes, resets and imports, visible to Admins in Settings.

## Before real patient information
The app is designed not to hold PHI. If you ever store PHI in it, Supabase must sign a Business Associate Agreement, which requires its paid Team plan with the HIPAA add-on, plus their HIPAA project settings. Vendor lists, incidents and vulnerabilities are still sensitive business information, so use two-step sign-in either way.

## Troubleshooting
- **"Email link is invalid or has expired"**: links expire after about an hour, and each link works once. Request a new one.
- **No emails arriving**: check spam, then set up custom SMTP (step 3).
- **Signed in but "Join or create an organization"**: the Admin must invite your exact email address. Then click "check again".
- **Locked out of two-step sign-in**: another Admin can't reset it from the app. In Supabase, open **Authentication → Users**, select the user and delete their MFA factor.
