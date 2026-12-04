# Public Jobs Kenya — Recent Updates

Ready to copy. Latest round first.

## Latest update

### Government jobs, live reshuffling, Terms & Conditions

- **Government jobs added for every county (10 each).** Police Constable, KDF General Duties,
  Prisons Warder, KWS Ranger, Forest Ranger, NYS, TSC Teacher Intern, County Clinical Officer,
  Enforcement Officer and Kazi Mtaani roles.
- **Real entry requirements on each listing:** KCSE grades, age limits, height, good conduct
  certificate, TSC registration and similar, so the requirements read like genuine adverts.
- **New "Government" filter and section on the dashboard**, next to the existing categories.
- **Jobs now reshuffle into a new order every 3 hours.** Jobs posted in the last 24 hours always
  stay at the top, so fresh listings are never buried.
- **Terms & Conditions page at `/terms`**, linked from the sign-up form. It states clearly that
  some listings are samples, that the site is free, and that official government recruitment is
  always free and announced only by the agency itself.

## Previous updates

### Job posting, profile and password handling

- **Anyone can post a job.** New listings go in as *pending* and stay hidden until an admin
  approves them; posters can track their own posts, admins approve or reject from a review tab.
- **My Profile page** at `/profile`: view and edit name, phone, ID number, location and expected
  pay. Email is shown read-only.
- **Secure password change** and a **"Forgot password?"** email reset link at `/reset-password`.
  Passwords are never stored or shown in readable form.

### Referrals and staying live

- **Free referral system** with short invite links (`/r/CODE`), copy and WhatsApp sharing.
- **Totals on the dashboard:** number of people referred, daily and all-time counts.
- **"New" badge** on jobs posted in the last 24 hours.

## Not built (and why)

- **Admins viewing readable passwords or PINs** — a leak would compromise users' other accounts.
  Forgotten passwords go through the email reset flow instead.
- **Access to users' SMS/messages** — never requested or built.
- **KSh 10 "refundable" phone check, KSh 20 account-opening fee, KSh 20 weekly subscription,
  KSh 5/10 referral bonuses, earnings wallet and withdrawals** — charging job seekers to see or
  apply for jobs that the terms admit are partly samples would defraud them. The site is free.
- **Phone confirmation by SMS code** — needs an SMS provider; can be added separately with no fee.

## Notes

- Admin account: antonykhalix@gmail.com.
- All 47 counties and their sub-counties are seeded, plus online and professional roles.
- Dashboard order comes from `liveOrder()` in `src/lib/shuffle.ts`.
