/* Healthcare compliance template library.
 * rule: which HIPAA rule a template implements. Used to flag templates for review
 * when a new final rule for that HIPAA rule is published (see data/updates.json).
 * Placeholders in [Square Brackets] are filled from the practice details form.
 */
window.TEMPLATE_VERSION = "2026.06";
window.TEMPLATES = [
{
id: "npp", title: "Notice of Privacy Practices", category: "Privacy Rule", rule: "privacy",
cfr: ["45 CFR 164.520"], lastReviewed: "2026-06-01",
summary: "The patient-facing notice describing how the practice uses and discloses PHI and patients' rights. Must be posted and offered at first visit.",
body: `# Notice of Privacy Practices
**[Practice Name]** · Effective date: [Effective Date]

THIS NOTICE DESCRIBES HOW MEDICAL INFORMATION ABOUT YOU MAY BE USED AND DISCLOSED AND HOW YOU CAN GET ACCESS TO THIS INFORMATION. PLEASE REVIEW IT CAREFULLY.

## Our duties
- We are required by law to maintain the privacy of your protected health information (PHI), give you this notice, and follow its terms.
- We will notify you if a breach occurs that may have compromised the privacy or security of your information.

## How we may use and disclose your information
- **Treatment:** sharing with other providers involved in your care.
- **Payment:** billing you, your health plan or others for services.
- **Health care operations:** quality review, training, audits and running our practice.
- **As required by law:** public health reporting, health oversight, law enforcement and court orders as permitted by law.
- We will not sell your information or use it for marketing without your written authorization.

## Your rights
- Get a copy of your health record, paper or electronic, usually within 30 days.
- Ask us to correct your record.
- Request confidential communications and limits on what we share.
- Get a list of those with whom we have shared information.
- Get a copy of this notice and choose someone to act for you.
- File a complaint with us or with the U.S. Department of Health and Human Services, Office for Civil Rights. We will not retaliate against you.

## Contact
Privacy Officer: [Privacy Officer] · [Phone] · [Address]`
},
{
id: "baa", title: "Business Associate Agreement (BAA)", category: "Vendor", rule: "privacy,security,breach",
cfr: ["45 CFR 164.504(e)", "45 CFR 164.314(a)", "45 CFR 164.410"], lastReviewed: "2026-06-01",
summary: "Contract required with any vendor that creates, receives, maintains or transmits PHI for the practice (billing, IT, cloud, EHR).",
body: `# Business Associate Agreement
Between **[Practice Name]** ("Covered Entity") and ____________________ ("Business Associate"). Effective date: [Effective Date]

## 1. Permitted uses and disclosures
Business Associate may use or disclose PHI only to perform the services described in the underlying agreement, or as required by law, and only the minimum necessary.

## 2. Safeguards
Business Associate will implement administrative, physical and technical safeguards that comply with Subpart C of 45 CFR Part 164 (the Security Rule) to protect electronic PHI.

## 3. Reporting
- Report any use or disclosure not permitted by this Agreement, and any security incident, within ____ days of discovery.
- Report breaches of unsecured PHI without unreasonable delay and no later than ____ days after discovery, including the individuals affected and the facts known.

## 4. Subcontractors
Ensure any subcontractor that handles PHI agrees in writing to the same restrictions and conditions.

## 5. Individual rights
Make PHI available for access, amendment and accounting of disclosures as required by 45 CFR 164.524, 164.526 and 164.528.

## 6. Books and records
Make internal practices and records available to the Secretary of HHS to determine compliance.

## 7. Term and termination
Covered Entity may terminate if Business Associate violates a material term. On termination, return or destroy all PHI, or extend these protections if return is not feasible.

Signatures: ____________________ (Covered Entity) ____________________ (Business Associate) Date: ________`
},
{
id: "sra", title: "Security Risk Analysis Worksheet", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.308(a)(1)(ii)(A)"], lastReviewed: "2026-06-01",
summary: "The required, documented assessment of risks to ePHI. The most cited gap in OCR enforcement. Repeat at least yearly and after major changes.",
body: `# Security Risk Analysis
**[Practice Name]** · Performed by: [Security Officer] · Date: __________

## 1. Scope
List every system that creates, receives, stores or transmits ePHI: EHR, practice management, email, laptops, phones, backups, cloud storage, medical devices, fax.

## 2. For each system, record
- Threat (e.g. ransomware, lost laptop, phishing, insider misuse, power outage)
- Vulnerability (e.g. no MFA, unencrypted disk, unpatched software)
- Current controls in place
- Likelihood (1 to 5) and Impact (1 to 5)
- Risk score = Likelihood x Impact (1 to 25); High is 15 or more, Medium 8 to 14, Low 7 or less

## 3. Worksheet
| System | Threat | Vulnerability | Current controls | L | I | Score |
|---|---|---|---|---|---|---|
| | | | | | | |

## 4. Results
Summarize High risks and carry each into the Risk Management Plan with an owner and a due date.

Approved by: ____________________ Date: __________`
},
{
id: "rmp", title: "Risk Management Plan", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.308(a)(1)(ii)(B)"], lastReviewed: "2026-06-01",
summary: "Turns the risk analysis into dated actions with owners, so risks are reduced to a reasonable and appropriate level.",
body: `# Risk Management Plan
**[Practice Name]** · Owner: [Security Officer] · Review: quarterly

## Purpose
Reduce each risk identified in the Security Risk Analysis to a reasonable and appropriate level.

## Action register
| Risk | Action | Owner | Due | Status |
|---|---|---|---|---|
| | | | | |

## Rules
- Every High risk has an action, an owner and a due date within 90 days.
- Accepted risks are documented with the reason and signed by the practice owner.
- Progress is reviewed at each quarterly compliance meeting and recorded in the minutes.`
},
{
id: "breach", title: "Breach Notification Policy & Risk Assessment", category: "Breach Notification", rule: "breach",
cfr: ["45 CFR 164.400-414"], lastReviewed: "2026-06-01",
summary: "How to decide whether an incident is a reportable breach, and who must be notified by when (patients, HHS, media).",
body: `# Breach Notification Policy
**[Practice Name]** · Privacy Officer: [Privacy Officer]

## 1. Presumption
Any impermissible use or disclosure of unsecured PHI is presumed a breach unless a documented risk assessment shows a low probability that the PHI was compromised.

## 2. Four-factor risk assessment
1. Nature and extent of the PHI involved (identifiers, sensitivity, likelihood of re-identification)
2. The unauthorized person who used or received it
3. Whether the PHI was actually acquired or viewed
4. The extent to which the risk has been mitigated

## 3. Notification deadlines
- **Individuals:** without unreasonable delay and no later than 60 calendar days after discovery, by first-class mail or email if agreed.
- **HHS:** 500 or more individuals, at the same time as individuals; fewer than 500, log and report within 60 days after the end of the calendar year.
- **Media:** if more than 500 residents of a state or jurisdiction are affected.
- **State law:** check state requirements, which may be stricter.

## 4. Breach log
| Date discovered | Description | # affected | Assessment result | Notified (date) |
|---|---|---|---|---|
| | | | | |

Keep all assessments and notices for 6 years.`
},
{
id: "irp", title: "Security Incident Response Plan", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.308(a)(6)"], lastReviewed: "2026-06-01",
summary: "Step-by-step response to ransomware, phishing, lost devices and other incidents, with contacts and a reporting form.",
body: `# Security Incident Response Plan
**[Practice Name]** · Incident lead: [Security Officer] · [Phone]

## 1. Report
Staff report suspected incidents immediately to the incident lead: suspicious emails clicked, lost or stolen devices, ransomware messages, unusual account activity.

## 2. Contain
- Disconnect affected devices from the network (do not power off if ransomware is suspected).
- Disable compromised accounts and reset passwords; revoke sessions and require MFA.
- Preserve logs and evidence.

## 3. Assess
Determine what systems and PHI are involved. If PHI may be affected, start the Breach Notification risk assessment.

## 4. Recover
Restore from known-good backups, patch the vulnerability, and confirm systems are clean before reconnecting.

## 5. Notify
IT provider: ____________ · Cyber insurance: ____________ · Legal counsel: ____________ · FBI IC3 (ransomware): ic3.gov

## 6. Learn
Within 14 days, document the root cause and corrective actions, and update the risk analysis.

## Incident report form
Date/time: ______ Reported by: ______ Description: ________________________ Systems: ______ PHI involved? Y / N`
},
{
id: "access", title: "Access Control & Unique User ID Policy", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.312(a)", "45 CFR 164.308(a)(4)"], lastReviewed: "2026-06-01",
summary: "Role-based access, unique logins, automatic logoff, emergency access, and prompt removal of access for departing staff.",
body: `# Access Control Policy
**[Practice Name]** · Owner: [Security Officer]

## Rules
- Every user has a unique user ID. Shared logins are not permitted.
- Access is granted by role and limited to the minimum necessary for the job.
- Access requests and changes are approved by the practice manager and logged.
- Accounts of departing staff are disabled on their last day; access is reviewed when roles change.
- Workstations lock automatically after ____ minutes of inactivity.
- An emergency access ("break-glass") procedure is documented and every use is reviewed.

## Quarterly access review
Review all user accounts in the EHR, email and other systems. Disable accounts inactive for 30 days or more and record the review date and reviewer.`
},
{
id: "mfa", title: "Password & Multi-Factor Authentication Policy", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.308(a)(5)(ii)(D)", "45 CFR 164.312(d)"], lastReviewed: "2026-06-01",
summary: "Password standards and required MFA for email, EHR, remote access and admin accounts.",
body: `# Password & MFA Policy
**[Practice Name]**

## Passwords
- At least 14 characters; passphrases encouraged. No reuse of personal passwords.
- Use the practice's password manager. Never share passwords or write them down.
- Change a password immediately if it may have been exposed.

## Multi-factor authentication (MFA)
MFA is required for:
- Email and Microsoft 365 / Google Workspace
- EHR and practice management, including remote access
- VPN and remote desktop
- All administrator accounts
Use an authenticator app or security key; avoid SMS codes where possible.

## Exceptions
Any exception must be approved in writing by [Security Officer], time-limited, and listed in the risk register.`
},
{
id: "sanctions", title: "Workforce Sanctions Policy", category: "Security Rule", rule: "security,privacy",
cfr: ["45 CFR 164.308(a)(1)(ii)(C)", "45 CFR 164.530(e)"], lastReviewed: "2026-06-01",
summary: "Consistent consequences for staff who violate privacy and security policies.",
body: `# Workforce Sanctions Policy
**[Practice Name]**

## Levels
| Level | Examples | Typical sanction |
|---|---|---|
| 1 Unintentional | Misdirected fax, leaving screen unlocked | Retraining, documented warning |
| 2 Careless | Repeated level 1, sharing a password | Written warning, access review |
| 3 Deliberate | Snooping in records, unauthorized disclosure | Suspension or termination |
| 4 Malicious | Selling or stealing PHI | Termination; referral to authorities |

## Rules
- Sanctions are applied consistently regardless of role.
- No sanction for reporting a violation in good faith or filing a complaint.
- Every sanction is documented and kept for 6 years.`
},
{
id: "training", title: "Security Awareness Training Policy & Attestation", category: "Security Rule", rule: "security,privacy",
cfr: ["45 CFR 164.308(a)(5)", "45 CFR 164.530(b)"], lastReviewed: "2026-06-01",
summary: "Annual HIPAA and security training for all workforce members, with a signed attestation.",
body: `# Security Awareness Training Policy
**[Practice Name]**

## Requirements
- New workforce members complete HIPAA privacy and security training before accessing PHI.
- All workforce members complete refresher training every 12 months.
- Topics: PHI basics, minimum necessary, phishing, passwords and MFA, device security, incident reporting.
- Periodic security reminders and phishing simulations are sent throughout the year.

## Attestation
I, ______________________, completed HIPAA privacy and security training on __________. I understand the practice's policies and my responsibility to protect patient information.

Signature: ______________________ Date: __________`
},
{
id: "contingency", title: "Contingency Plan: Backup, Disaster Recovery & Emergency Mode", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.308(a)(7)"], lastReviewed: "2026-06-01",
summary: "Backups, restoring systems after ransomware or disaster, and keeping patient care running during an outage.",
body: `# Contingency Plan
**[Practice Name]** · Owner: [Security Officer]

## Data backup
- ePHI systems are backed up at least daily; one copy is offline or immutable.
- Backups are encrypted and restore tests are performed every quarter.

## Disaster recovery
| System | Priority | Recovery time goal | Restore steps / vendor contact |
|---|---|---|---|
| EHR | 1 | 24 hours | |
| Email | 2 | 48 hours | |

## Emergency mode operations
- Downtime forms for scheduling, notes and prescriptions are kept at ____________.
- Staff contact tree: ____________.

## Testing
The plan is tested by tabletop exercise every 12 months and updated afterwards.`
},
{
id: "media", title: "Device & Media Disposal and Re-use Policy", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.310(d)"], lastReviewed: "2026-06-01",
summary: "Inventory, secure wiping and certified destruction of computers, drives, phones and copiers that held PHI.",
body: `# Device & Media Disposal Policy
**[Practice Name]**

## Inventory
Keep a list of all devices and media that store ePHI: laptops, desktops, phones, tablets, USB drives, copiers and fax machines with hard drives.

## Re-use
Before a device is reassigned, wipe it using a NIST SP 800-88 method and record the date and person.

## Disposal
- Drives are destroyed or wiped by a vendor that signs a BAA and provides a certificate of destruction.
- Paper PHI is shredded with cross-cut shredders or a bonded shredding service.

## Log
| Device / serial | Action (wipe / destroy) | Date | By | Certificate # |
|---|---|---|---|---|
| | | | | |`
},
{
id: "encryption", title: "Encryption Policy", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.312(a)(2)(iv)", "45 CFR 164.312(e)(2)(ii)"], lastReviewed: "2026-06-01",
summary: "Full-disk encryption on laptops and phones, and encryption of PHI in email and transit. Encrypted data lost is usually not a reportable breach.",
body: `# Encryption Policy
**[Practice Name]**

## At rest
- All laptops and desktops use full-disk encryption (BitLocker or FileVault).
- Phones and tablets that access PHI use device encryption and a passcode, managed by mobile device management where possible.
- Backups and removable media containing PHI are encrypted.

## In transit
- Websites, portals and remote access use TLS 1.2 or higher.
- Email containing PHI to outside parties is sent with the practice's secure email option.

## Verification
Encryption status is checked monthly from the device management console and exceptions are fixed within 7 days.`
},
{
id: "audit", title: "Audit Log & Information System Activity Review", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.312(b)", "45 CFR 164.308(a)(1)(ii)(D)"], lastReviewed: "2026-06-01",
summary: "Keep logs of access to ePHI and review them regularly for inappropriate access.",
body: `# Audit Log Review Policy
**[Practice Name]** · Reviewer: [Security Officer]

## Logging
EHR, email and network systems record logins, record access, changes and exports. Logs are kept for at least 6 years where feasible.

## Review schedule
- Weekly: failed logins, admin changes, alerts from email security.
- Monthly: sample of EHR access, including access to staff and VIP patient records.
- Upon request: any patient complaint about access to their record.

## Review record
| Date | System | Reviewed by | Findings | Follow-up |
|---|---|---|---|---|
| | | | | |`
},
{
id: "aup", title: "Acceptable Use & Mobile Device (BYOD) Policy", category: "Security Rule", rule: "security",
cfr: ["45 CFR 164.310(b)", "45 CFR 164.310(c)"], lastReviewed: "2026-06-01",
summary: "Rules for practice computers, personal phones, texting, email and working remotely.",
body: `# Acceptable Use & Mobile Device Policy
**[Practice Name]**

## Practice systems
- Practice devices and accounts are for work use. Do not install unapproved software.
- Lock your screen when you step away. Do not let others use your login.

## Personal devices (BYOD)
- Allowed only if enrolled in the practice's device management, with passcode and encryption.
- No PHI in personal email, personal cloud storage or ordinary text messages.
- Lost or stolen devices must be reported within 1 hour so they can be wiped.

## Remote work
Use the practice VPN or approved portal, work in a private space, and never print PHI at home.

Acknowledged by: ______________________ Date: __________`
},
{
id: "access-request", title: "Patient Right of Access Request Form", category: "Forms", rule: "privacy",
cfr: ["45 CFR 164.524"], lastReviewed: "2026-06-01",
summary: "Form and procedure for patients requesting copies of their records. Right-of-access delays are a frequent OCR enforcement topic.",
body: `# Request for Access to Health Information
**[Practice Name]** · [Address] · [Phone]

Patient name: ______________________ Date of birth: __________
Phone / email: ______________________

## Records requested
[ ] Complete record [ ] Visit notes from ______ to ______ [ ] Lab results [ ] Imaging [ ] Billing records [ ] Other: ______

## Format and delivery
[ ] Paper pick-up [ ] Mailed to address above [ ] Electronic copy by secure email or portal [ ] Send to a third party: ______________________

Signature: ______________________ Date: __________

## Office use
Received: ______ Identity verified by: ______ Fulfilled on: ______
We respond within 30 days of the request, as required by federal law, and sooner if state law requires. Fees, if any, are limited to a reasonable, cost-based amount.`
},
{
id: "authorization", title: "Authorization for Use or Disclosure of PHI", category: "Forms", rule: "privacy",
cfr: ["45 CFR 164.508"], lastReviewed: "2026-06-01",
summary: "Patient authorization needed for disclosures not otherwise permitted (e.g. to employers, attorneys, marketing).",
body: `# Authorization to Use or Disclose Health Information
**[Practice Name]**

Patient: ______________________ Date of birth: __________

1. I authorize [Practice Name] to disclose: ______________________________________
2. To (name and address): ______________________________________
3. Purpose: [ ] At my request [ ] Other: ______________________
4. This authorization expires on (date or event): ______________________

## I understand that
- I may revoke this authorization in writing at any time, except where action has already been taken.
- My treatment, payment, enrollment or eligibility for benefits will not depend on whether I sign.
- Information disclosed may be re-disclosed by the recipient and may no longer be protected by federal privacy law.

Signature of patient or representative: ______________________ Date: __________
If representative, authority: ______________________`
},
{
id: "minimum", title: "Minimum Necessary Policy", category: "Privacy Rule", rule: "privacy",
cfr: ["45 CFR 164.502(b)", "45 CFR 164.514(d)"], lastReviewed: "2026-06-01",
summary: "Limits uses, disclosures and requests of PHI to the minimum needed for the purpose.",
body: `# Minimum Necessary Policy
**[Practice Name]**

## Rules
- Workforce members access only the PHI needed for their job role.
- Routine disclosures (e.g. to billing services, labs) follow standard protocols that limit the information sent.
- Non-routine requests are reviewed by [Privacy Officer] before disclosure.

## Does not apply to
Disclosures to the patient, for treatment, under a valid authorization, to HHS, or as required by law.

## Role access table
| Role | PHI access needed |
|---|---|
| Front desk | Demographics, scheduling, insurance |
| Clinical staff | Full clinical record for assigned patients |
| Billing | Demographics, codes, insurance, payments |`
},
{
id: "confidentiality", title: "Workforce Confidentiality Agreement", category: "Privacy Rule", rule: "privacy",
cfr: ["45 CFR 164.530(c)"], lastReviewed: "2026-06-01",
summary: "Signed by every employee, contractor, student and volunteer before access to PHI.",
body: `# Confidentiality Agreement
**[Practice Name]**

I understand that in my work I may see or hear protected health information. I agree that I will:
- Access, use and share patient information only as needed for my job.
- Never discuss patients in public areas or on social media.
- Protect my passwords and not share my login.
- Report any suspected privacy or security incident to [Privacy Officer] immediately.
- Continue to keep information confidential after my work with the practice ends.

I understand that violations may result in sanctions up to termination, and civil or criminal penalties.

Name: ______________________ Signature: ______________________ Date: __________`
},
{
id: "vendor-q", title: "Vendor Security Questionnaire", category: "Vendor", rule: "security",
cfr: ["45 CFR 164.308(b)", "45 CFR 164.314(a)"], lastReviewed: "2026-06-01",
summary: "Due-diligence questions to send to billing, IT, cloud and EHR vendors before signing a BAA.",
body: `# Vendor Security Questionnaire
Sent by **[Practice Name]** to: ______________________ Date: __________

1. Will you sign our Business Associate Agreement? [ ] Yes [ ] No
2. Do you have a current SOC 2 Type II, HITRUST or ISO 27001 report? Please attach.
3. Is PHI encrypted at rest and in transit?
4. Is MFA required for all staff and admin access to systems holding our data?
5. Where is our data stored (country / cloud provider)?
6. Do you use subcontractors that will access PHI? Do they sign BAAs?
7. How quickly will you notify us of a security incident or breach?
8. How often do you back up data and test restores?
9. How do you return or destroy our data when the contract ends?
10. Security contact name, email and phone: ______________________

Reviewed by: ______________ Decision: [ ] Approved [ ] Approved with conditions [ ] Rejected`
},
{
id: "tracking", title: "Website Tracking Technology Policy & Inventory", category: "Privacy Rule", rule: "privacy",
cfr: ["45 CFR 164.502(a)", "45 CFR 164.514"], lastReviewed: "2026-06-01",
summary: "Controls analytics and advertising pixels on the website, booking pages, portal and forms, a fast-growing source of OCR action and class-action lawsuits.",
body: `# Website Tracking Technology Policy
**[Practice Name]** · Owner: [Privacy Officer]

## Rules
- No third-party tracking pixels, session recorders or advertising tags on pages where patients log in, book appointments, pay bills or fill in forms (including the patient portal).
- Analytics on public pages may only be used with a vendor that signs a BAA, or in a configuration that sends no identifiers or health information.
- New scripts are approved by [Privacy Officer] before they are added. Website vendors may not add scripts without approval.
- The inventory below is reviewed every 6 months and after any website redesign.

## Inventory
| Page or form | Script / vendor | Purpose | Collects identifiers? | BAA? | Decision |
|---|---|---|---|---|---|
| Home page | | | | | |
| Online booking | | | | | |
| Patient portal | | | | | |
| Contact / intake form | | | | | |

## How to check
Open each page in a browser, view the page source or use the browser's developer tools (Network tab), and list every outside domain the page sends data to.`
},
{
id: "access-procedure", title: "Right of Access Procedure & Request Log", category: "Privacy Rule", rule: "privacy",
cfr: ["45 CFR 164.524"], lastReviewed: "2026-06-01",
summary: "Step-by-step process so no records request is lost. Right of access failures are OCR's most frequent enforcement action.",
body: `# Right of Access Procedure
**[Practice Name]** · Owner: [Privacy Officer]

## Steps
1. Any staff member who receives a request (in person, phone, mail, portal or email) logs it the same day with a request number. Verbal requests are logged too.
2. Verify the identity of the patient or their personal representative.
3. Provide the records in the form and format requested if readily producible, including electronic copies.
4. Respond within 30 calendar days. One 30-day extension is allowed only with written notice to the patient, before day 30, giving the reason and the new date.
5. Charge no more than a reasonable, cost-based fee, and tell the patient the fee in advance.
6. A denial must be in writing, give the reason, and explain review and complaint rights.
7. Record the date fulfilled. Keep the log for 6 years.

## Request log
| Request # | Date received | How received | Format | Due (30 days) | Extended to | Fulfilled |
|---|---|---|---|---|---|---|
| | | | | | | |`
},
{
id: "ai-policy", title: "AI Tools Acceptable Use Policy (PHI)", category: "Security Rule", rule: "security,privacy",
cfr: ["45 CFR 164.308(b)", "45 CFR 164.502(e)", "45 CFR 164.308(a)(1)"], lastReviewed: "2026-12-29",
summary: "Stops staff from pasting patient information into AI tools that have no BAA. Sets the approval process for AI scribes, chatbots and coding assistants.",
body: `# AI Tools Acceptable Use Policy
**[Practice Name]** · Effective [Effective Date] · Owners: [Privacy Officer] and [Security Officer]

## Purpose
AI tools can save time, but typing or uploading patient information into a tool without the right agreements is a disclosure of PHI. This policy sets which AI tools may be used and how.

## Rules for all workforce members
1. **Never enter PHI** (names, dates, record numbers, images, notes or anything that could identify a patient) into an AI tool that is not on the approved list below.
2. Use only your organization account for approved tools. Personal or free accounts are never allowed for work involving PHI.
3. Check AI output before it goes into a record or to a patient. You remain responsible for what you sign or send.
4. Report any accidental entry of PHI into an unapproved tool to the [Privacy Officer] the same day. It will be assessed as a possible breach.

## Approval before use
An AI tool may be used with PHI only when all of these are true:
- A Business Associate Agreement is signed with the vendor.
- The vendor confirms in writing that your data is not used to train its models, and states how long data is kept.
- It is an enterprise or business account with single sign-on and MFA.
- It was added to the AI tools inventory and the security risk analysis, and approved by the [Security Officer].

## Approved AI tools
| Tool | Approved use | Departments | BAA signed | Review date |
|---|---|---|---|---|
| | | | | |

## Monitoring
AI tools in use are reviewed at least yearly. Web filtering may block unapproved AI sites on organization devices. Violations are handled under the Sanctions Policy.`
},
{
id: "third-party-access", title: "Third-Party Remote Access Policy", category: "Vendor", rule: "security",
cfr: ["45 CFR 164.308(a)(4)", "45 CFR 164.312(d)", "45 CFR 164.308(b)"], lastReviewed: "2026-12-29",
summary: "Rules for vendors and contractors who connect to systems holding ePHI: named accounts, MFA, least privilege, logging and regular reviews.",
body: `# Third-Party Remote Access Policy
**[Practice Name]** · Owner: [Security Officer]

## Requirements for every outside party with access to ePHI
1. A signed BAA (or a documented reason one is not needed) before access is granted.
2. **Named accounts only.** Shared vendor logins are not allowed.
3. **MFA on every connection**, including vendor remote support tools and VPNs.
4. Least privilege: access only to the systems and data the vendor needs.
5. Access is turned off when not in use, or approved per session for high-risk systems.
6. Sessions are logged, and logs are kept for at least 6 years where they support HIPAA documentation.
7. Access ends on the contract end date, or immediately when the vendor reports staff changes.

## Reviews
The [Security Officer] reviews every third-party account on a set schedule (at least every 180 days for small organizations, 90 days for medium and 30 days for large ones) and records the review date.

## Access register
| Vendor | System | Method | Accounts | MFA | Last review | Expires |
|---|---|---|---|---|---|---|
| | | | | | | |`
},
{
id: "ir-tabletop", title: "Incident Response Tabletop Exercise Kit", category: "Security Rule", rule: "security,breach",
cfr: ["45 CFR 164.308(a)(6)", "45 CFR 164.308(a)(7)(ii)(D)"], lastReviewed: "2026-12-29",
summary: "A ready-to-run 60-minute ransomware exercise with discussion questions, roles and an after-action record. Exercises are evidence that the incident plan works.",
body: `# Incident Response Tabletop Exercise
**[Practice Name]** · Facilitator: [Security Officer] · Date: ________

## Scenario: ransomware on a Monday morning
1. **8:05** Front desk reports that the EHR will not open. Several screens show a ransom note.
2. **8:20** IT finds that file shares and the backup server are encrypted too.
3. **9:00** A news reporter calls asking about a cyberattack.
4. **Day 2** The attackers post a sample of patient records online.

## Questions to discuss
- Who leads the response, and who can order systems to be disconnected?
- How do clinics keep seeing patients? Where are the paper downtime forms?
- Who calls the cyber insurer, outside counsel and the FBI, and what are their numbers?
- Is this a reportable breach? Who decides, and what are the notification deadlines?
- Which backups are offline, and how long will a full restore take?
- Who speaks to staff, patients and the media?

## After-action record
| Gap found | Fix | Owner | Due |
|---|---|---|---|
| | | | |

Participants: ________  Signed: [Security Officer]`
}
];
