'use strict';
/* Digi Manager — Digi Nepal. Data lives in localStorage on this device and,
   when signed in, syncs to the user's own Supabase cloud database. */
var LS_KEY = 'digiManagerV1';

/* ---------- cloud config ---------- */
var SUPABASE_URL = 'https://ysbeddnvxsunkvibiggu.supabase.co';
var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYmVkZG52eHN1bmt2aWJpZ2d1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ1MzE4ODUsImV4cCI6MjExMDEwNzg4NX0.My8n9lCrsWNR1rQ2mdDOyDVZcASXYU-d9_X1g1VOw2E';
var sb = null, cloudUser = null, pushTimer = null, lastPullAt = 0;
/* ===== PHASE 4 PREVIEW ONLY — cloud sync DISABLED =====
   The Supabase client is deliberately never created in this preview build
   (sb stays null). Every sync path in this file (pushCloud, pullCloud,
   schedulePush, afterUnlock, doAuth) already no-ops when sb is null, so the
   preview can NEVER read from or write to the owner's real cloud data.
   Production does not have this change. */
sb = null;

var SERVICES = [
  { name: 'Netflix 4K', price: 350 },
  { name: 'Prime Video', price: 99 },
  { name: 'CapCut Pro (1 Device)', price: 250 },
  { name: 'CapCut Pro (2 Devices PC)', price: 375 },
  { name: 'Gemini AI Pro', price: 350 },
  { name: 'ChatGPT Plus', price: 0 },
  { name: 'Spotify Premium', price: 0 },
  { name: 'Canva Pro', price: 400 },
  { name: 'YouTube Premium', price: 0 },
  { name: 'Disney+', price: 0 },
  { name: 'Other', price: 0 }
];
var PAYMENTS = ['eSewa', 'Khalti', 'Bank', 'Cash', 'Other'];
var USED_FOR = ['Gemini', 'ChatGPT', 'Netflix', 'OTP', 'Business', 'Personal', 'Other'];
var SPEND_CATS = ['Account Purchase', 'Renewal', 'Ads', 'Other'];
var PLANS = ['1 Month', '3 Months', '6 Months', '1 Year', '1 Device', '2 Devices'];

/* ---------- storage ---------- */
function blankData() { return { pinHash: '', accounts: [], emails: [], customers: [], sales: [], spends: [], orders: [] }; }
function load() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return blankData();
    var d = JSON.parse(raw);
    var b = blankData();
    b.pinHash = d.pinHash || '';
    ['accounts', 'emails', 'customers', 'sales', 'spends', 'orders'].forEach(function (k) { if (Array.isArray(d[k])) b[k] = d[k]; });
    return b;
  } catch (e) { return blankData(); }
}
/* ===== PHASE 4 PREVIEW ONLY — first-run seed with real data =====
   The preview starts pre-loaded with a snapshot of the owner's real Digi
   Manager backup (2026-12-02: 9 accounts, 49 customers, 58 sales,
   19 spends) so he can check every screen with his real numbers. The seed
   is written when there is no saved book yet OR the saved book is still
   empty (0 accounts, 0 customers, 0 sales). A PIN he already set in the
   preview is kept. A book with anything real in it is NEVER overwritten.
   Production does not have this block. */
var PREVIEW_SEED = {
  "accounts": [
    {
      "cost": 1098,
      "expiry": "2026-12-17",
      "id": "imp-acct-diginepal22",
      "login": "diginepal22@outlook.com",
      "password": "",
      "profile": "P1 Resma | P2 Kamal | P3 Future Skill | P4 Krisa | P5 Raunak",
      "purchase": "2026-10-17",
      "service": "Netflix",
      "slots": 5,
      "supplier": ""
    },
    {
      "cost": 1098,
      "expiry": "2026-12-10",
      "id": "imp-acct-diginepal2",
      "login": "diginepal2@outlook.com",
      "password": "",
      "profile": "Digi Nepal 1: 9818478613 + 9825950221 | dhurandhur: 9769737374 | Screenshot: - | Digital Store: 9768687123 | Digi Nepal 3: Abcd 9818464192",
      "purchase": "2026-10-30",
      "service": "Netflix",
      "slots": 5,
      "supplier": ""
    },
    {
      "cost": 1098,
      "expiry": "2026-12-05",
      "id": "imp-acct-diginepalnet",
      "login": "diginepalnet@outlook.com",
      "password": "",
      "profile": "Nikel: Resma / Nikel Bajracharya (@nikelbajra) | R: 9705403479 | Faishal: 9800910080 | Lazrossi: 9841311855 (TV, PIN 6967) + 9810687482 (2nd person, TV)",
      "purchase": "2026-10-27",
      "service": "Netflix",
      "slots": 5,
      "supplier": ""
    },
    {
      "cost": 0,
      "expiry": "2026-12-19",
      "id": "imp-acct-prime-niki762",
      "login": "niki.762@outlook.com",
      "password": "",
      "profile": "P1 Lucifer",
      "purchase": "2026-11-19",
      "service": "Prime Video",
      "slots": 4,
      "supplier": ""
    },
    {
      "cost": 864.2,
      "expiry": "2026-12-20",
      "id": "imp-acct-spotify-1",
      "login": "Spotify Account 1",
      "password": "",
      "profile": "P3 9716611820",
      "purchase": "2026-11-20",
      "service": "Spotify Premium",
      "slots": 5,
      "supplier": ""
    },
    {
      "cost": 1098,
      "expiry": "2026-12-27",
      "id": "imp-acct-sastosubs",
      "login": "sastosubsnepal@outlook.com",
      "password": "",
      "profile": "Rk: 9817476752 (2 screens) | P3 It's me: 9800910080 | P4 Miki: 9869036907",
      "purchase": "2026-11-27",
      "service": "Netflix",
      "slots": 5,
      "supplier": ""
    },
    {
      "cost": 180,
      "expiry": "2027-05-28",
      "id": "imp-acct-prime-takbhai",
      "login": "takbhai2988@outlook.com",
      "password": "",
      "profile": "Full Account: 9817329678",
      "purchase": "2026-11-28",
      "service": "Prime Video",
      "slots": 1,
      "supplier": ""
    },
    {
      "cost": 180,
      "expiry": "2027-05-27",
      "id": "imp-acct-prime-20261127",
      "login": "b5bwhx176@outlook.com",
      "password": "",
      "profile": "nikel: 9869036907 | First Profile: 9827758589 | Yuvraj: 9865257693 | 9842746117",
      "purchase": "2026-11-27",
      "service": "Prime Video",
      "slots": 4,
      "supplier": ""
    },
    {
      "cost": 180,
      "expiry": "2027-05-27",
      "id": "imp-acct-prime-b4kwyh529",
      "login": "b4kwyh529@outlook.com",
      "password": "",
      "profile": "Full Account: 9742936255",
      "purchase": "2026-11-27",
      "service": "Prime Video",
      "slots": 1,
      "supplier": ""
    }
  ],
  "customers": [
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "end": "2026-12-17",
      "id": "imp-cust-kamal",
      "name": "Kamal",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 2",
      "service": "Netflix",
      "start": "2026-10-17",
      "whatsapp": "9857067748"
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "end": "2026-12-19",
      "id": "imp-cust-resma",
      "name": "Resma",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 1",
      "service": "Netflix",
      "start": "2026-10-17",
      "whatsapp": ""
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "end": "2026-12-19",
      "id": "imp-cust-futureskill",
      "name": "Future Skill",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 3",
      "service": "Netflix",
      "start": "2026-10-17",
      "whatsapp": ""
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "cancelled": true,
      "cancelledOn": "2026-11-19",
      "end": "2026-11-17",
      "id": "imp-cust-pratk",
      "name": "Pratk",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 4",
      "service": "Netflix",
      "start": "2026-10-17",
      "whatsapp": "9768687123"
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 350,
      "end": "2026-12-13",
      "id": "imp-cust-dn1a",
      "name": "Digi Nepal 1",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Digi Nepal 1",
      "service": "Netflix",
      "start": "2026-11-13",
      "whatsapp": "9818478613"
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 350,
      "end": "2026-12-13",
      "id": "imp-cust-dn1b",
      "name": "Digi Nepal 1 (2nd person)",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Digi Nepal 1",
      "service": "Netflix",
      "start": "2026-11-13",
      "whatsapp": "9825950221"
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 325,
      "end": "2026-12-11",
      "id": "imp-cust-dhurandhur",
      "name": "Dhurandhur",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "dhurandhur",
      "service": "Netflix",
      "start": "2026-11-11",
      "whatsapp": "9769737374"
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 325,
      "end": "2026-11-30",
      "id": "imp-cust-screenshot",
      "name": "Screenshot",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Screenshot",
      "service": "Netflix",
      "start": "2026-10-31",
      "whatsapp": ""
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 320,
      "end": "2026-11-29",
      "id": "imp-cust-digitalstore",
      "name": "Digital Store",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Digital Store",
      "service": "Netflix",
      "start": "2026-10-30",
      "whatsapp": "9768687123"
    },
    {
      "accountId": "imp-acct-diginepal2",
      "amount": 325,
      "end": "2026-12-30",
      "id": "imp-cust-abcd",
      "name": "Abcd",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Digi Nepal 3",
      "service": "Netflix",
      "start": "2026-10-30",
      "whatsapp": "9818464192"
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 325,
      "end": "2026-12-27",
      "id": "imp-cust-nikel-net",
      "name": "Nikel",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Nikel",
      "service": "Netflix",
      "start": "2026-10-27",
      "whatsapp": ""
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 325,
      "end": "2026-12-30",
      "id": "imp-cust-r-net",
      "name": "Profile R",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "R",
      "service": "Netflix",
      "start": "2026-10-30",
      "whatsapp": "9705403479"
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 310,
      "end": "2026-12-12",
      "id": "imp-cust-faishal-net",
      "name": "Faishal",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Faishal",
      "service": "Netflix",
      "start": "2026-11-12",
      "whatsapp": "9800910080"
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 0,
      "cancelled": true,
      "cancelledOn": "2026-11-25",
      "end": "2026-11-26",
      "id": "imp-cust-nextgen-net",
      "name": "Next Gen",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Next Gen",
      "service": "Netflix",
      "start": "2026-10-26",
      "whatsapp": "9808873813"
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "end": "2026-12-13",
      "id": "imp-cust-raunak-phone",
      "name": "Raunak (Phone)",
      "payment": "eSewa",
      "plan": "29 Days",
      "profile": "Profile 5",
      "service": "Netflix",
      "start": "2026-11-14",
      "whatsapp": "9864477032"
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 325,
      "end": "2026-12-13",
      "id": "imp-cust-raunak-tv",
      "name": "Raunak (TV)",
      "payment": "eSewa",
      "plan": "29 Days",
      "profile": "Profile 5",
      "service": "Netflix",
      "start": "2026-11-14",
      "whatsapp": "9864477032"
    },
    {
      "accountId": "",
      "amount": 2880,
      "end": "2026-12-16",
      "id": "cust-indra-20261116",
      "name": "Indra",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "",
      "service": "ChatGPT Plus",
      "start": "2026-11-16",
      "whatsapp": "9804503173"
    },
    {
      "accountId": "imp-acct-prime-niki762",
      "amount": 99,
      "end": "2026-12-19",
      "id": "imp-cust-lucifer",
      "name": "Lucifer Yesk",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 1",
      "service": "Prime Video",
      "start": "2026-11-19",
      "whatsapp": "9813836489"
    },
    {
      "accountId": "",
      "amount": 350,
      "end": "2027-02-20",
      "id": "imp-cust-spotify-9847371356",
      "name": "9847371356",
      "payment": "eSewa",
      "plan": "3 Months",
      "profile": "Pre-activated (own account)",
      "service": "Spotify Premium",
      "start": "2026-11-20",
      "whatsapp": "9847371356"
    },
    {
      "accountId": "",
      "amount": 1600,
      "end": "2027-05-22",
      "id": "imp-cust-apeksha",
      "name": "Apeksha",
      "payment": "eSewa",
      "plan": "6 Months",
      "profile": "",
      "service": "Spotify Premium",
      "start": "2026-11-22",
      "whatsapp": "9868051581"
    },
    {
      "accountId": "",
      "amount": 825,
      "end": "2027-02-22",
      "id": "imp-cust-jeeven",
      "name": "Jeeven",
      "payment": "eSewa",
      "plan": "3 Months",
      "profile": "",
      "service": "Spotify Premium",
      "start": "2026-11-22",
      "whatsapp": "9767296312"
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 620,
      "end": "2027-01-25",
      "id": "imp-cust-lazrossi-net",
      "name": "Lazrossi",
      "payment": "eSewa",
      "plan": "2 Months",
      "profile": "Lazrossi",
      "service": "Netflix",
      "start": "2026-11-25",
      "whatsapp": "9841311855"
    },
    {
      "accountId": "imp-acct-diginepalnet",
      "amount": 250,
      "end": "2026-12-26",
      "id": "imp-cust-lazrossi-net-2nd",
      "name": "Lazrossi (2nd person)",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Lazrossi",
      "service": "Netflix",
      "start": "2026-11-26",
      "whatsapp": "9810687482"
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 300,
      "end": "2026-12-26",
      "id": "imp-cust-krisa-22",
      "name": "Krisa",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 4",
      "service": "Netflix",
      "start": "2026-11-26",
      "whatsapp": "9804737236"
    },
    {
      "accountId": "imp-acct-sastosubs",
      "amount": 650,
      "end": "2026-12-28",
      "id": "imp-cust-sastosubs-9817476752",
      "name": "One People, Two Profile",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Rk",
      "service": "Netflix",
      "start": "2026-11-28",
      "whatsapp": "9817476752"
    },
    {
      "accountId": "",
      "amount": 400,
      "end": "2026-12-28",
      "id": "imp-cust-capcut-9806799926",
      "name": "CapCut 9806799926",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "2 Devices - Account: hazemud769@gpt2day.com",
      "service": "CapCut Pro",
      "start": "2026-11-28",
      "whatsapp": "9806799926"
    },
    {
      "accountId": "imp-acct-prime-takbhai",
      "amount": 300,
      "end": "2026-12-28",
      "id": "imp-cust-prime-9817329678",
      "name": "Prime 9817329678",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Full Account",
      "service": "Prime Video",
      "start": "2026-11-28",
      "whatsapp": "9817329678"
    },
    {
      "accountId": "imp-acct-prime-b4kwyh529",
      "amount": 350,
      "end": "2026-12-27",
      "id": "imp-cust-prime-9742936255",
      "name": "Prime 9742936255",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Full Account",
      "service": "Prime Video",
      "start": "2026-11-27",
      "whatsapp": "9742936255"
    },
    {
      "accountId": "",
      "amount": 399,
      "end": "2027-02-27",
      "id": "imp-cust-spotify-9709204009",
      "name": "Spotify 9709204009",
      "payment": "eSewa",
      "plan": "3 Months",
      "profile": "Pre-activated - Account: anton7918022002@hotmail.com (with warranty)",
      "service": "Spotify Premium",
      "start": "2026-11-27",
      "whatsapp": "9709204009"
    },
    {
      "accountId": "",
      "amount": 280,
      "end": "2026-12-26",
      "id": "imp-cust-capcut-9825950221",
      "name": "Paribinash Shrestha",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Team",
      "service": "CapCut Pro",
      "start": "2026-11-26",
      "whatsapp": "9825950221"
    },
    {
      "accountId": "",
      "amount": 300,
      "end": "2026-12-24",
      "id": "imp-cust-capcut-9709430916",
      "name": "CapCut 9709430916",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "",
      "service": "CapCut Pro",
      "start": "2026-11-24",
      "whatsapp": "9709430916"
    },
    {
      "accountId": "imp-acct-spotify-1",
      "amount": 300,
      "end": "2026-12-23",
      "id": "imp-cust-spotify-9716611820",
      "name": "Spotify 9716611820",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Profile 3",
      "service": "Spotify Premium",
      "start": "2026-11-23",
      "whatsapp": "9716611820"
    },
    {
      "accountId": "",
      "amount": 325,
      "end": "2026-12-23",
      "id": "imp-cust-capcut-9714602883",
      "name": "CapCut 9714602883",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "",
      "service": "CapCut Pro",
      "start": "2026-11-23",
      "whatsapp": "9714602883"
    },
    {
      "accountId": "imp-acct-diginepal22",
      "amount": 350,
      "end": "2026-12-23",
      "id": "imp-cust-diwas",
      "name": "Diwas Singh Thakuri",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Diwas Singh Thakuri",
      "service": "Netflix",
      "start": "2026-11-23",
      "whatsapp": "9716537019"
    },
    {
      "accountId": "",
      "amount": 300,
      "end": "2026-12-19",
      "id": "imp-cust-capcut-9747237424",
      "name": "CapCut 9747237424",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "",
      "service": "CapCut Pro",
      "start": "2026-11-19",
      "whatsapp": "9747237424"
    },
    {
      "accountId": "imp-acct-prime-20261127",
      "amount": 99,
      "end": "2026-12-29",
      "id": "imp-cust-prime-9869036907",
      "name": "Prime 9869036907",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "nikel",
      "service": "Prime Video",
      "start": "2026-11-29",
      "whatsapp": "9869036907"
    },
    {
      "accountId": "",
      "amount": 300,
      "end": "2027-01-02",
      "id": "imp-cust-spotify-9849927611",
      "name": "Spotify 9849927611",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: sastosubsnepal@outlook.com",
      "service": "Spotify Premium",
      "start": "2026-12-02",
      "whatsapp": "9849927611"
    },
    {
      "accountId": "imp-acct-sastosubs",
      "amount": 300,
      "end": "2027-01-02",
      "id": "imp-cust-sastosubs-9800910080",
      "name": "Netflix 9800910080",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "It's me",
      "service": "Netflix",
      "start": "2026-12-02",
      "whatsapp": "9800910080"
    },
    {
      "accountId": "",
      "amount": 350,
      "end": "2027-01-02",
      "id": "imp-cust-capcut-9709996712",
      "name": "DS Photographer",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: sibar6790@yahot.link",
      "service": "CapCut Pro",
      "start": "2026-12-02",
      "whatsapp": "9709996712"
    },
    {
      "accountId": "imp-acct-prime-20261127",
      "amount": 99,
      "end": "2027-01-02",
      "id": "imp-cust-prime-9827758589",
      "name": "Prime 9827758589",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "First Profile",
      "service": "Prime Video",
      "start": "2026-12-02",
      "whatsapp": "9827758589"
    },
    {
      "accountId": "",
      "amount": 1600,
      "end": "2027-05-30",
      "id": "imp-cust-prasdihha",
      "name": "Prasdihha",
      "payment": "eSewa",
      "plan": "6 Months",
      "profile": "Profile 2",
      "service": "Spotify Premium",
      "start": "2026-11-30",
      "whatsapp": "9802850300"
    },
    {
      "accountId": "imp-acct-sastosubs",
      "amount": 350,
      "end": "2027-01-02",
      "id": "imp-cust-sasto-nikel-9869036907",
      "name": "Nikel Bajracharya",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Miki",
      "service": "Netflix",
      "start": "2026-12-02",
      "whatsapp": "9869036907"
    },
    {
      "accountId": "",
      "amount": 290,
      "end": "2026-12-29",
      "id": "imp-cust-capcut-9829618200",
      "name": "CapCut 9829618200",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: g0rtblv1va@tmailku.com",
      "service": "CapCut Pro",
      "start": "2026-11-29",
      "whatsapp": "9829618200"
    },
    {
      "accountId": "",
      "amount": 99,
      "end": "2026-12-27",
      "id": "imp-cust-prime-9709204009",
      "name": "Prime 9709204009",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: anton7918022002@hotmail.com",
      "service": "Prime Video",
      "start": "2026-11-27",
      "whatsapp": "9709204009"
    },
    {
      "accountId": "imp-acct-prime-20261127",
      "amount": 99,
      "end": "2026-12-27",
      "id": "imp-cust-prime-yuvraj-9865257693",
      "name": "Yuvraj Varma",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Yuvraj",
      "service": "Prime Video",
      "start": "2026-11-27",
      "whatsapp": "9865257693"
    },
    {
      "accountId": "imp-acct-prime-20261127",
      "amount": 99,
      "end": "2026-12-27",
      "id": "imp-cust-prime-9842746117",
      "name": "Prime 9842746117",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "9842746117",
      "service": "Prime Video",
      "start": "2026-11-27",
      "whatsapp": "9842746117"
    },
    {
      "accountId": "",
      "amount": 450,
      "end": "2027-02-26",
      "id": "imp-cust-spotify-gaurav-9840266970",
      "name": "Gaurav",
      "payment": "eSewa",
      "plan": "3 Months",
      "profile": "Account: jeronica2423011998@hotmail.com",
      "service": "Spotify Premium",
      "start": "2026-11-26",
      "whatsapp": "9840266970"
    },
    {
      "accountId": "",
      "amount": 300,
      "end": "2026-12-25",
      "id": "imp-cust-capcut-9849174902",
      "name": "CapCut 9849174902",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: lantas9091@digivo.digital",
      "service": "CapCut Pro",
      "start": "2026-11-25",
      "whatsapp": "9849174902"
    },
    {
      "accountId": "",
      "amount": 325,
      "end": "2026-12-17",
      "id": "imp-cust-capcut-maulikta-9744308454",
      "name": "Maulikta",
      "payment": "eSewa",
      "plan": "1 Month",
      "profile": "Account: astralcondor5n4t8z10@tmailku.com",
      "service": "CapCut Pro",
      "start": "2026-11-17",
      "whatsapp": "9744308454"
    }
  ],
  "emails": [
    {
      "email": "diginepal22@outlook.com",
      "id": "imp-email-diginepal22",
      "note": "Netflix account login. Billing cycle: 17 Oct to 17 Nov 2026.",
      "password": "",
      "type": "Outlook",
      "usedFor": "Netflix"
    },
    {
      "email": "diginepal2@outlook.com",
      "id": "imp-email-diginepal2",
      "note": "Second Netflix account. Own billing date to confirm.",
      "password": "",
      "type": "Outlook",
      "usedFor": "Netflix"
    },
    {
      "email": "diginepalnet@outlook.com",
      "id": "imp-email-diginepalnet",
      "note": "Third Netflix account. Own billing date to confirm.",
      "password": "",
      "type": "Outlook",
      "usedFor": "Netflix"
    }
  ],
  "pinHash": "",
  "sales": [
    {
      "amount": 325,
      "autoFrom": "imp-cust-kamal",
      "customer": "Kamal",
      "date": "2026-10-17",
      "id": "imp-sale-kamal",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-resma",
      "customer": "Resma",
      "date": "2026-10-17",
      "id": "imp-sale-resma",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-futureskill",
      "customer": "Future Skill",
      "date": "2026-10-17",
      "id": "imp-sale-futureskill",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-pratk",
      "customer": "Pratk",
      "date": "2026-10-17",
      "id": "imp-sale-pratk",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-dn1a",
      "customer": "Digi Nepal 1",
      "date": "2026-11-13",
      "id": "imp-sale-dn1a",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-dn1b",
      "customer": "Digi Nepal 1 (2nd person)",
      "date": "2026-11-13",
      "id": "imp-sale-dn1b",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-dhurandhur",
      "customer": "Dhurandhur",
      "date": "2026-11-11",
      "id": "imp-sale-dhurandhur",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-screenshot",
      "customer": "Screenshot",
      "date": "2026-10-31",
      "id": "imp-sale-screenshot",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 320,
      "autoFrom": "imp-cust-digitalstore",
      "customer": "Digital Store",
      "date": "2026-10-30",
      "id": "imp-sale-digitalstore",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-abcd",
      "customer": "Abcd",
      "date": "2026-10-30",
      "id": "imp-sale-abcd",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-nikel-net",
      "customer": "Nikel",
      "date": "2026-10-27",
      "id": "imp-sale-nikel-net",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-r-net",
      "customer": "Profile R",
      "date": "2026-10-30",
      "id": "imp-sale-r-net",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 310,
      "autoFrom": "imp-cust-faishal-net",
      "customer": "Faishal",
      "date": "2026-11-12",
      "id": "imp-sale-faishal-net",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-nusharat-net",
      "customer": "Nusharat",
      "date": "2026-11-03",
      "id": "imp-sale-nusharat-net",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-raunak-phone",
      "customer": "Raunak",
      "date": "2026-11-14",
      "id": "imp-sale-raunak",
      "payment": "eSewa",
      "plan": "29 Days",
      "product": "Netflix"
    },
    {
      "amount": 2880,
      "autoFrom": "cust-indra-20261116",
      "customer": "Indra",
      "date": "2026-11-16",
      "id": "sale-indra-20261116",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "ChatGPT Plus"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-kamal:ext:renew20261116",
      "customer": "Kamal",
      "date": "2026-11-16",
      "id": "sale-kamal-renew-20261116",
      "payment": "eSewa",
      "plan": "1 Month renewal",
      "product": "Netflix"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-lucifer",
      "customer": "Lucifer Yesk",
      "date": "2026-11-19",
      "id": "imp-sale-lucifer",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-resma:ext:mwn1pl03mz5bi",
      "customer": "Resma",
      "date": "2026-11-19",
      "id": "mwn1pl03whpm8",
      "payment": "eSewa",
      "plan": "1 Month renewal",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-futureskill:ext:mwn1pmkm6ozy0",
      "customer": "Future Skill",
      "date": "2026-11-19",
      "id": "mwn1pmkmihzlo",
      "payment": "eSewa",
      "plan": "1 Month renewal",
      "product": "Netflix"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-spotify-9847371356",
      "customer": "9847371356",
      "date": "2026-11-20",
      "id": "sale-spotify-9847371356-20261120",
      "payment": "eSewa",
      "plan": "3 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-prasdihha",
      "customer": "Prasdihha",
      "date": "2026-11-20",
      "id": "sale-spotify-prasdihha-20261120",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Spotify Premium"
    },
    {
      "amount": 1600,
      "autoFrom": "imp-cust-apeksha",
      "customer": "Apeksha",
      "date": "2026-11-22",
      "id": "sale-spotify-apeksha-20261122",
      "payment": "eSewa",
      "plan": "6 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 825,
      "autoFrom": "imp-cust-jeeven",
      "customer": "Jeeven",
      "date": "2026-11-22",
      "id": "sale-spotify-jeeven-20261122",
      "payment": "eSewa",
      "plan": "3 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 620,
      "autoFrom": "imp-cust-lazrossi-net",
      "customer": "Lazrossi",
      "date": "2026-11-25",
      "id": "sale-netflix-lazrossi-20261125",
      "payment": "eSewa",
      "plan": "2 Months",
      "product": "Netflix"
    },
    {
      "amount": 250,
      "autoFrom": "imp-cust-lazrossi-net-2nd",
      "customer": "Lazrossi (2nd person)",
      "date": "2026-11-26",
      "id": "sale-netflix-lazrossi2-20261126",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-nikel-net",
      "customer": "Nikel",
      "date": "2026-11-26",
      "id": "sale-netflix-nikel-renew-20261126",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-krisa-22",
      "customer": "Krisa",
      "date": "2026-11-26",
      "id": "sale-netflix-krisa-20261126",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 650,
      "autoFrom": "imp-cust-sastosubs-9817476752",
      "customer": "One People, Two Profile",
      "date": "2026-11-28",
      "id": "sale-netflix-sastosubs-20261128",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 400,
      "autoFrom": "imp-cust-capcut-9806799926",
      "customer": "CapCut 9806799926",
      "date": "2026-11-28",
      "id": "sale-capcut-20261128",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "id": "mwz9ebvuc7q3r",
      "date": "2026-11-27",
      "plan": "1 Month renewal",
      "amount": 325,
      "payment": "eSewa",
      "product": "Netflix",
      "autoFrom": "imp-cust-abcd:ext:mwz9ebvuehr5j",
      "customer": "Abcd"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-prime-9817329678",
      "customer": "Prime 9817329678",
      "date": "2026-11-28",
      "id": "sale-prime-takbhai-20261128",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-prime-9742936255",
      "customer": "Prime 9742936255",
      "date": "2026-11-27",
      "id": "sale-prime-20261127",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 399,
      "autoFrom": "imp-cust-spotify-9709204009",
      "customer": "Spotify 9709204009",
      "date": "2026-11-27",
      "id": "sale-spotify-9709204009-20261127",
      "payment": "eSewa",
      "plan": "3 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 280,
      "autoFrom": "imp-cust-capcut-9825950221",
      "customer": "Paribinash Shrestha",
      "date": "2026-11-26",
      "id": "sale-capcut-9825950221-20261126",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-capcut-9709430916",
      "customer": "CapCut 9709430916",
      "date": "2026-11-24",
      "id": "sale-capcut-9709430916-20261124",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-spotify-9716611820",
      "customer": "Spotify 9716611820",
      "date": "2026-11-23",
      "id": "sale-spotify-9716611820-20261123",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Spotify Premium"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-capcut-9714602883",
      "customer": "CapCut 9714602883",
      "date": "2026-11-23",
      "id": "sale-capcut-9714602883-20261123",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-diwas",
      "customer": "Diwas Singh Thakuri",
      "date": "2026-11-23",
      "id": "sale-netflix-diwas-20261123",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-capcut-9747237424",
      "customer": "CapCut 9747237424",
      "date": "2026-11-19",
      "id": "sale-capcut-9747237424-20261119",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-prime-9869036907",
      "customer": "Prime 9869036907",
      "date": "2026-11-29",
      "id": "sale-prime-nikel-20261129",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "id": "mx1xwtk29m9po",
      "date": "2026-11-29",
      "plan": "1 Month renewal",
      "amount": 350,
      "payment": "eSewa",
      "product": "Netflix",
      "autoFrom": "imp-cust-r-net:ext:mx1xwtk2sd68x",
      "customer": "Profile R"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-spotify-9849927611",
      "customer": "Spotify 9849927611",
      "date": "2026-12-02",
      "id": "sale-spotify-9849927611-20261202",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Spotify Premium"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-sastosubs-9800910080",
      "customer": "Netflix 9800910080",
      "date": "2026-12-02",
      "id": "sale-netflix-9800910080-20261202",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-capcut-9709996712",
      "customer": "DS Photographer",
      "date": "2026-12-02",
      "id": "sale-capcut-9709996712-20261202",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-prime-9827758589",
      "customer": "Prime 9827758589",
      "date": "2026-12-02",
      "id": "sale-prime-9827758589-20261202",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 400,
      "autoFrom": "",
      "customer": "Muse 9820756693",
      "date": "2026-12-02",
      "id": "sale-claude-9820756693-20261202",
      "payment": "eSewa",
      "plan": "2B Tokens",
      "product": "Muse AI"
    },
    {
      "amount": 1600,
      "autoFrom": "imp-cust-prasdihha",
      "customer": "Prasdihha",
      "date": "2026-11-30",
      "id": "sale-spotify-prasdihha-6m-20261130",
      "payment": "eSewa",
      "plan": "6 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 350,
      "autoFrom": "imp-cust-sasto-nikel-9869036907",
      "customer": "Nikel Bajracharya",
      "date": "2026-12-02",
      "id": "sale-netflix-sasto-nikel-20261202",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Netflix"
    },
    {
      "amount": 270,
      "autoFrom": "",
      "customer": "Sujan",
      "date": "2026-12-02",
      "id": "sale-prime-jigneshbhai-20261202",
      "payment": "Pending",
      "plan": "6 Months",
      "product": "Prime Video"
    },
    {
      "amount": 290,
      "autoFrom": "imp-cust-capcut-9829618200",
      "customer": "CapCut 9829618200",
      "date": "2026-11-29",
      "id": "sale-capcut-9829618200-20261129",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-prime-9709204009",
      "customer": "Prime 9709204009",
      "date": "2026-11-27",
      "id": "sale-prime-9709204009-20261127",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-prime-yuvraj-9865257693",
      "customer": "Yuvraj Varma",
      "date": "2026-11-27",
      "id": "sale-prime-yuvraj-20261127",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 99,
      "autoFrom": "imp-cust-prime-9842746117",
      "customer": "Prime 9842746117",
      "date": "2026-11-27",
      "id": "sale-prime-9842746117-20261127",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "Prime Video"
    },
    {
      "amount": 410,
      "autoFrom": "",
      "customer": "Keshav Adhikari",
      "date": "2026-12-02",
      "id": "sale-fbfollowers-keshav-20261202",
      "payment": "eSewa",
      "plan": "Followers",
      "product": "Facebook Followers"
    },
    {
      "amount": 450,
      "autoFrom": "imp-cust-spotify-gaurav-9840266970",
      "customer": "Gaurav",
      "date": "2026-11-26",
      "id": "sale-spotify-gaurav-20261126",
      "payment": "eSewa",
      "plan": "3 Months",
      "product": "Spotify Premium"
    },
    {
      "amount": 300,
      "autoFrom": "imp-cust-capcut-9849174902",
      "customer": "CapCut 9849174902",
      "date": "2026-11-25",
      "id": "sale-capcut-9849174902-20261125",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    },
    {
      "amount": 325,
      "autoFrom": "imp-cust-capcut-maulikta-9744308454",
      "customer": "Maulikta",
      "date": "2026-11-17",
      "id": "sale-capcut-maulikta-20261117",
      "payment": "eSewa",
      "plan": "1 Month",
      "product": "CapCut Pro"
    }
  ],
  "spends": [
    {
      "amount": 2537.5,
      "category": "Account Purchase",
      "date": "2026-11-16",
      "id": "spend-indra-20261116",
      "item": "ChatGPT Plus purchase for Indra ($14.5 x 175)",
      "product": "ChatGPT Plus",
      "supplier": ""
    },
    {
      "amount": 214,
      "category": "Account Purchase",
      "date": "2026-11-16",
      "id": "spend-kamal-renew-20261116",
      "item": "Netflix renewal cost - Kamal (diginepal22)",
      "product": "Netflix",
      "supplier": ""
    },
    {
      "amount": 864.2,
      "autoFrom": "imp-acct-spotify-1",
      "category": "Account Purchase",
      "date": "2026-11-20",
      "id": "spend-spotify-acct-20261120",
      "item": "Spotify Premium account purchase ($5.8 x 149) - 5 profiles",
      "product": "Spotify Premium",
      "supplier": ""
    },
    {
      "amount": 261,
      "category": "Account Purchase",
      "date": "2026-11-28",
      "id": "spend-capcut-20261128",
      "item": "CapCut Pro account purchase for 9806799926 (1.45 USDT x 180)",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 180,
      "autoFrom": "imp-acct-prime-takbhai",
      "category": "Account Purchase",
      "date": "2026-11-28",
      "id": "spend-prime-takbhai-20261128",
      "item": "Prime Video account purchase takbhai2988@outlook.com ($1 x 180) - full account, 6 months",
      "product": "Prime Video",
      "supplier": ""
    },
    {
      "amount": 180,
      "autoFrom": "imp-acct-prime-20261127",
      "category": "Account Purchase",
      "date": "2026-11-27",
      "id": "spend-prime-20261127",
      "item": "Prime Video account purchase b5bwhx176@outlook.com ($1 x 180) - full account, 6 months, bought 27 Nov",
      "product": "Prime Video",
      "supplier": ""
    },
    {
      "amount": 180,
      "category": "Account Purchase",
      "date": "2026-11-27",
      "id": "spend-spotify-20261127",
      "item": "Spotify Premium 3 Months pre-activated account purchase ($1 x 180) for 9709204009 - with warranty",
      "product": "Spotify Premium",
      "supplier": ""
    },
    {
      "amount": 255,
      "category": "Account Purchase",
      "date": "2026-11-26",
      "id": "spend-capcut-20261126",
      "item": "CapCut Pro Team 1 Month purchase (Rs 255) for Paribinash Shrestha 9825950221",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 216,
      "category": "Account Purchase",
      "date": "2026-11-24",
      "id": "spend-capcut-20261124",
      "item": "CapCut Pro 1 Month purchase ($1.2 x 180 = Rs 216) for 9709430916",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 198,
      "category": "Account Purchase",
      "date": "2026-11-23",
      "id": "spend-capcut-20261123",
      "item": "CapCut Pro 1 Month purchase ($1.1 x 180 = Rs 198) for 9714602883",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 216,
      "category": "Account Purchase",
      "date": "2026-11-19",
      "id": "spend-capcut-20261119",
      "item": "CapCut Pro 1 Month purchase ($1.2 x 180 = Rs 216) for 9747237424",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 270,
      "category": "Account Purchase",
      "date": "2026-12-02",
      "id": "spend-capcut-9709996712-20261202",
      "item": "CapCut Pro purchase for DS Photographer ($1.5 x 180) - supplier order #28990",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 180,
      "category": "Account Purchase",
      "date": "2026-12-02",
      "id": "spend-prime-jigneshbhai-20261202",
      "item": "Prime Video account purchase jigneshbhai2759@outlook.com ($1 x 180) - full account, 6 months",
      "product": "Prime Video",
      "supplier": ""
    },
    {
      "amount": 261,
      "category": "Account Purchase",
      "date": "2026-11-29",
      "id": "spend-capcut-9829618200-20261129",
      "item": "CapCut Pro purchase for 9829618200 ($1.45 x 180)",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 180,
      "autoFrom": "imp-acct-prime-b4kwyh529",
      "category": "Account Purchase",
      "date": "2026-11-27",
      "id": "spend-prime-b4kwyh529-20261127",
      "item": "Prime Video account purchase b4kwyh529@outlook.com ($1 x 180) - full account, 6 months, bought 27 Nov",
      "product": "Prime Video",
      "supplier": ""
    },
    {
      "amount": 200,
      "category": "Service Cost",
      "date": "2026-12-02",
      "id": "spend-fbfollowers-keshav-20261202",
      "item": "Facebook followers cost for Keshav Adhikari 9766274260",
      "product": "Facebook Followers",
      "supplier": ""
    },
    {
      "amount": 180,
      "category": "Account Purchase",
      "date": "2026-11-26",
      "id": "spend-spotify-gaurav-20261126",
      "item": "Spotify Premium 3M ready account cost $1 (jeronica2423011998@hotmail.com)",
      "product": "Spotify Premium",
      "supplier": ""
    },
    {
      "amount": 243,
      "category": "Account Purchase",
      "date": "2026-11-25",
      "id": "spend-capcut-9849174902-20261125",
      "item": "CapCut Pro 1 Month cost $1.35, supplier order #11952 (lantas9091@digivo.digital)",
      "product": "CapCut Pro",
      "supplier": ""
    },
    {
      "amount": 216,
      "category": "Account Purchase",
      "date": "2026-11-17",
      "id": "spend-capcut-maulikta-20261117",
      "item": "CapCut Pro 1 Month cost $1.2, supplier order #11695 (astralcondor5n4t8z10@tmailku.com)",
      "product": "CapCut Pro",
      "supplier": ""
    }
  ]
};
try {
  var _savedBook = null;
  try { _savedBook = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) {}
  var _bookEmpty = !_savedBook || ['accounts', 'customers', 'sales'].every(function (k) { return !Array.isArray(_savedBook[k]) || _savedBook[k].length === 0; });
  if (_bookEmpty) {
    var _seed = JSON.parse(JSON.stringify(PREVIEW_SEED));
    if (_savedBook && _savedBook.pinHash) _seed.pinHash = _savedBook.pinHash; /* keep a PIN he already set in this preview */
    localStorage.setItem(LS_KEY, JSON.stringify(_seed));
  }
} catch (e) {}

var DB = load();
function save() { localStorage.setItem(LS_KEY, JSON.stringify(DB)); schedulePush(); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function hashPin(pin) { var h = 5381; for (var i = 0; i < pin.length; i++) { h = ((h << 5) + h + pin.charCodeAt(i)) >>> 0; } return 'h' + h.toString(36); }

/* ---------- helpers ---------- */
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function num(n) { n = parseFloat(n) || 0; return 'Rs ' + n.toLocaleString('en-IN'); }
function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function parseDate(s) { if (!s) return null; var p = s.split('-'); if (p.length !== 3) return null; var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setHours(0, 0, 0, 0); return isNaN(d.getTime()) ? null : d; }
function daysLeft(s) { var d = parseDate(s); if (!d) return null; return Math.round((d - today()) / 86400000); }
function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function plusDays(s, n) { var d = parseDate(s) || today(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addMonths(s, n) { var d = parseDate(s) || today(); var day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function planMonths(plan) { var p = String(plan || '').toLowerCase(); var m = p.match(/(\d+)\s*(year|yr)/); if (m) return parseInt(m[1], 10) * 12; m = p.match(/(\d+)\s*(month|mo)/); if (m) return parseInt(m[1], 10); return 1; }
function extendBase(c) { var dl = daysLeft(c.end); return (dl !== null && dl >= 0) ? c.end : todayStr(); }
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(s) { var d = parseDate(s); if (!d) return '—'; return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
function inMonth(s) { var d = parseDate(s); if (!d) return false; var t = new Date(); return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth(); }
function inWeek(s) { var d = parseDate(s); if (!d) return false; var diff = Math.round((today() - d) / 86400000); return diff >= 0 && diff < 7; }
function inToday(s) { return s === todayStr(); }

function badge(days) {
  if (days === null) return '<span class="badge ok">No date</span>';
  if (days < 0) return '<span class="badge exp">Expired</span>';
  if (days === 0) return '<span class="badge bad">Ends today</span>';
  if (days === 1) return '<span class="badge bad">1 day left</span>';
  if (days <= 3) return '<span class="badge urgent">' + days + ' days left</span>';
  if (days <= 7) return '<span class="badge warn">' + days + ' days left</span>';
  return '<span class="badge ok">' + days + ' days left</span>';
}
function leftClass(days) {
  if (days === null) return '';
  if (days < 0) return 'left-grey';
  if (days === 0) return 'left-red';
  if (days <= 3) return 'left-orange';
  if (days <= 7) return 'left-yellow';
  return 'left-green';
}
function expiryClass(days) {
  if (days === null) return '';
  if (days < 0) return 'exp-grey';
  if (days === 0) return 'exp-red';
  if (days <= 3) return 'exp-orange';
  if (days <= 7) return 'exp-yellow';
  return 'exp-green';
}
var toastTimer = null;
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2200);
}
var revealed = {};
function pwHtml(kind, id, pw) {
  if (!pw) return '<span class="sub">No password saved</span>';
  if (revealed[kind + id]) return '<span class="pw">' + esc(pw) + '</span> <button type="button" class="reveal" data-reveal="' + kind + ':' + id + '">Hide</button>';
  return '<span class="pw">••••••••</span> <button type="button" class="reveal" data-reveal="' + kind + ':' + id + '">Show</button>';
}
function accountLabel(a) { return a.service + ' — ' + a.login + (a.profile ? ' (' + a.profile + ')' : ''); }
function assignedCount(accountId) { return DB.customers.filter(function (c) { return c.accountId === accountId && !c.cancelled; }).length; }
function profilesOf(accountId) {
  var seen = {}, out = [];
  DB.customers.forEach(function (c) {
    if (c.accountId !== accountId || c.cancelled) return;
    var p = (c.profile || '').trim();
    if (!p) return;
    var k = p.toLowerCase();
    if (!seen[k]) { seen[k] = 1; out.push(p); }
  });
  return out;
}
function slotTag(a) {
  var total = parseInt(a.slots, 10) || 0;
  if (!total) return '';
  var free = total - profilesOf(a.id).length;
  return free > 0 ? ' · ✅ ' + free + ' free' : ' · 🔴 FULLY PACKED';
}
function svcMatch(accountService, chosen) {
  var A = (accountService || '').toLowerCase(), B = (chosen || '').toLowerCase();
  if (!A || !B) return true;
  return B.indexOf(A) === 0 || A.indexOf(B) === 0;
}


/* ================= v15: finance engine (single source of truth) =================
   Rules: account purchase cost is counted ONCE (at account level via account.cost,
   mirrored once as an auto spend). Business profit = sales - spends (the auto spend
   is the one counting of that cost). Customer allocated cost = account cost spread
   across the account's slots. Missing cost => profit is ESTIMATED, never confirmed. */
function acctById(id) { return DB.accounts.find(function (a) { return a.id === id; }) || null; }
function accountCustomers(aid) { return DB.customers.filter(function (c) { return c.accountId === aid && !c.cancelled; }); }
function renewalSalesOf(custId) { return DB.sales.filter(function (s) { return s.autoFrom && String(s.autoFrom).indexOf(custId + ':ext:') === 0; }); }
function accountRevenue(aid) {
  var rev = 0;
  accountCustomers(aid).forEach(function (c) {
    rev += parseFloat(c.amount) || 0;
    renewalSalesOf(c.id).forEach(function (s) { rev += parseFloat(s.amount) || 0; });
  });
  return rev;
}
function accountCostMissing(a) { return !(parseFloat(a && a.cost) > 0); }
function accountProfit(a) {
  var rev = accountRevenue(a.id), cost = parseFloat(a.cost) || 0, missing = accountCostMissing(a);
  return { revenue: rev, cost: cost, profit: rev - cost, missing: missing, assigned: accountCustomers(a.id).length, free: Math.max(0, (parseInt(a.slots, 10) || 0) - profilesOf(a.id).length) };
}
function accountGlance(a) {
  var cs = accountCustomers(a.id);
  var active = 0, next = null, nextDl = null;
  cs.forEach(function (c) {
    var d = daysLeft(c.end);
    if (d === null || d >= 0) active++;
    if (d !== null && (nextDl === null || d < nextDl)) { next = c; nextDl = d; }
  });
  return { active: active, total: cs.length, next: next, nextDl: nextDl };
}
/* ================= Phase 4: allocated-cost profit engine =================
   Owner rule (Master Prompt Phase 4, ordered 2026-12-02): customer profit =
   price - allocated cost. The head account's cost is counted ONCE: spread
   over the account's own validity (purchase -> expiry) and divided by its
   slots, giving a per-profile MONTHLY cost. A customer is charged that
   monthly cost x their plan months, split between the customers sharing
   one profile (owner rule 2026-11-28: one profile carries one cost, split
   between its sharers - never one full cost per person). If no cost is
   recorded, profit is NOT confirmed - never shown as a fake number. */
function acctValidityMonths(a) {
  if (!a || !a.purchase || !a.expiry) return 1;
  var n = 0;
  while (n < 120 && addMonths(a.purchase, n + 1) <= a.expiry) n++;
  return Math.max(1, n);
}
function acctMonthlyCost(a) {
  if (!a || accountCostMissing(a)) return null;
  return (parseFloat(a.cost) || 0) / acctValidityMonths(a);
}
function profileMonthCost(a) {
  var mc = acctMonthlyCost(a); if (mc === null) return null;
  var divisor = parseInt(a.slots, 10) || accountCustomers(a.id).length || 1;
  return mc / divisor;
}
function profileSharers(c) {
  if (!c || !c.accountId) return 1;
  var key = (c.profile || '').trim().toLowerCase();
  if (!key) return 1;
  return accountCustomers(c.accountId).filter(function (x) { return (x.profile || '').trim().toLowerCase() === key; }).length || 1;
}
function allocatedCost(c) {
  if (!c || !c.accountId) return null;
  var a = acctById(c.accountId); if (!a) return null;
  var pm = profileMonthCost(a); if (pm === null) return null;
  /* Phase 4: per-profile MONTHLY cost x plan months, split between sharers.
     (Before Phase 4 this charged the account's whole validity cost against
     every plan, however long or short it ran - e.g. a 6-month Prime account
     cost was charged in full to a 1-month profile sale.) */
  return pm * planMonths(c.plan) / profileSharers(c);
}
function customerProfit(c) { var ac = allocatedCost(c); if (ac === null) return null; return (parseFloat(c.amount) || 0) - ac; }
function anyMissingCost() { return DB.accounts.some(function (a) { return accountCostMissing(a) && accountCustomers(a.id).length > 0; }); }
/* Reports are built from SALES (the financial truth): every sale is a
   "stream" whose income and allocated cost spread over its plan months in
   the Monthly view, and whose full allocated cost is attributed to its
   sale period in the Daily / Product views. Spends that mirror an account
   purchase (autoFrom = account id) are the allocation SOURCE and are never
   counted a second time; a spend linked to a non-account sale (the
   supplier cost of one CapCut / ChatGPT / pre-activated sale, matched by
   the WhatsApp number or customer name in its note, else by product +
   date) attaches to that sale; any remaining spend is an unlinked cost,
   charged to its own month. */
function saleCustomer(s) {
  if (!s || !s.autoFrom) return null;
  var cid = String(s.autoFrom).split(':ext:')[0];
  return DB.customers.find(function (c) { return c.id === cid; }) || null;
}
function profitStreams() {
  var matched = {}; /* spendId -> true */
  var direct = DB.spends.filter(function (sp) { return !sp.autoFrom; });
  function matchSpend(sale, cust) {
    var tokens = [];
    if (cust && cust.whatsapp) tokens.push(String(cust.whatsapp));
    [sale.customer, cust && cust.name].forEach(function (nm) { if (nm && String(nm).length >= 3) tokens.push(String(nm).toLowerCase()); });
    var cands = direct.filter(function (sp) { return !matched[sp.id] && (sp.product || '') === (sale.product || ''); });
    var i, t, item;
    for (i = 0; i < cands.length; i++) {
      item = (cands[i].item || '').toLowerCase();
      for (t = 0; t < tokens.length; t++) { if (item.indexOf(tokens[t]) !== -1) { matched[cands[i].id] = 1; return cands[i]; } }
    }
    for (i = 0; i < cands.length; i++) { if (cands[i].date === sale.date) { matched[cands[i].id] = 1; return cands[i]; } }
    return null;
  }
  var sorted = DB.sales.slice().sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')); });
  var streams = sorted.map(function (s) {
    var cust = saleCustomer(s);
    var months = planMonths(s.plan);
    var cost = null;
    if (cust && cust.accountId) {
      var a = acctById(cust.accountId);
      var pm = a ? profileMonthCost(a) : null;
      if (pm !== null) cost = pm * months / profileSharers(cust);
    } else {
      var sp = matchSpend(s, cust);
      if (sp) cost = parseFloat(sp.amount) || 0;
    }
    return { sale: s, cust: cust, months: months, amount: parseFloat(s.amount) || 0, cost: cost, missing: cost === null };
  });
  var unlinked = direct.filter(function (sp) { return !matched[sp.id]; });
  return { streams: streams, unlinked: unlinked };
}
function customerStreams(custId, P) {
  return P.streams.filter(function (st) { return st.cust && st.cust.id === custId; });
}
function businessTotals(fromFn) {
  var rev = DB.sales.filter(fromFn).reduce(function (t, s) { return t + (parseFloat(s.amount) || 0); }, 0);
  var exp = DB.spends.filter(fromFn).reduce(function (t, s) { return t + (parseFloat(s.amount) || 0); }, 0);
  return { revenue: rev, expenses: exp, profit: rev - exp, estimated: anyMissingCost() };
}
/* ================= v15: orders ================= */
function orderRef() {
  var mx = 0;
  DB.orders.forEach(function (o) { var m = String(o.ref || '').match(/(\d+)$/); if (m) mx = Math.max(mx, parseInt(m[1], 10)); });
  return 'DM-' + (mx + 1);
}
function orderOutstanding(o) { return Math.max(0, (parseFloat(o.amount) || 0) - (parseFloat(o.paidAmount) || 0)); }
function orderPayStatus(o) {
  if (o.status === 'Cancelled') return 'Cancelled';
  var out = orderOutstanding(o);
  if ((parseFloat(o.amount) || 0) > 0 && out <= 0) return 'Paid';
  if ((parseFloat(o.paidAmount) || 0) > 0) return 'Partial';
  return 'Unpaid';
}
function pendingPayments() {
  return DB.orders.filter(function (o) { return o.status !== 'Cancelled' && orderOutstanding(o) > 0; });
}
function pendingPaymentsTotal() { return pendingPayments().reduce(function (t, o) { return t + orderOutstanding(o); }, 0); }
function custOutstanding(c) {
  return DB.orders.filter(function (o) { return o.status !== 'Cancelled' && ((o.customerId && o.customerId === c.id) || (c.whatsapp && o.whatsapp && waNum(o.whatsapp) === waNum(c.whatsapp))); }).reduce(function (t, o) { return t + orderOutstanding(o); }, 0);
}
function createSaleForOrder(o) {
  var ex = DB.sales.find(function (s) { return s.autoFrom === 'order:' + o.id; });
  if (ex) return ex;
  var sale = { id: uid(), date: o.date || todayStr(), customer: o.customerName || '', product: o.product || '', plan: o.plan || '', amount: parseFloat(o.amount) || 0, payment: o.paymentMethod || 'eSewa', autoFrom: 'order:' + o.id, orderId: o.id };
  DB.sales.push(sale);
  return sale;
}
function completeOrder(o, startStr) {
  if (!o || o.status === 'Cancelled') return o;
  var start = startStr || o.date || todayStr();
  var months = planMonths(o.plan);
  var cust = o.customerId ? DB.customers.find(function (c) { return c.id === o.customerId; }) : null;
  if (!cust) {
    cust = { id: uid(), name: o.customerName || '', whatsapp: o.whatsapp || '', service: o.product || '', plan: o.plan || '', accountId: o.accountId || '', profile: o.profile || '', start: start, end: addMonths(start, months), amount: parseFloat(o.amount) || 0, payment: o.paymentMethod || 'eSewa' };
    DB.customers.push(cust);
    o.customerId = cust.id;
  } else {
    if (o.accountId) cust.accountId = o.accountId;
    if (o.profile) cust.profile = o.profile;
    if (!cust.end) cust.end = addMonths(start, months);
  }
  o.expiry = cust.end;
  var sale = createSaleForOrder(o);
  o.saleId = sale.id;
  o.status = 'Completed';
  return o;
}
function renewalMsg(c) {
  return 'Hello ' + (c.name || '') + '! Your ' + (c.service || '') + (c.plan ? ' (' + c.plan + ')' : '') + ' subscription is expiring on ' + fmtDate(c.end) + '. Would you like to renew your profile? Please let us know so we can continue your service without interruption. — Digi Nepal';
}
function copyText(txt, msg) {
  function done() { toast(msg || 'Copied ✓'); }
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done).catch(function () { window.prompt('Copy this:', txt); }); }
  else window.prompt('Copy this:', txt);
}

/* ---------- PIN lock ---------- */
var pinBuf = '', pinStage = 'enter', pinFirst = '';
function pinMsg(t) { $('lock-msg').textContent = t; }
function drawDots() {
  var dots = $('pin-dots').children;
  for (var i = 0; i < dots.length; i++) dots[i].className = i < pinBuf.length ? 'fill' : '';
}
function shake() { var b = document.querySelector('.lock-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
function initLock() {
  if (!DB.pinHash) { pinStage = 'set1'; pinMsg('Set your 4-digit PIN'); }
  else { pinStage = 'enter'; pinMsg('Enter your PIN'); }
  pinBuf = ''; pinFirst = ''; drawDots();
}
function unlock() { $('lock').classList.add('hidden'); $('app').classList.remove('hidden'); renderAll(); afterUnlock(); }
function pinDone(pin) {
  if (pinStage === 'set1') { pinFirst = pin; pinStage = 'set2'; pinMsg('Enter the PIN again to confirm'); }
  else if (pinStage === 'set2') {
    if (pin === pinFirst) { DB.pinHash = hashPin(pin); save(); toast('PIN set ✓'); unlock(); }
    else { shake(); pinStage = 'set1'; pinFirst = ''; pinMsg('PINs did not match — set your PIN again'); }
  } else if (pinStage === 'enter') {
    if (hashPin(pin) === DB.pinHash) unlock();
    else { shake(); pinMsg('Wrong PIN — try again'); }
  } else if (pinStage === 'chg-verify') {
    if (hashPin(pin) === DB.pinHash) { pinStage = 'chg-new'; pinMsg('Enter your NEW 4-digit PIN'); }
    else { shake(); pinMsg('Wrong current PIN — try again'); }
  } else if (pinStage === 'chg-new') { pinFirst = pin; pinStage = 'chg-confirm'; pinMsg('Enter the NEW PIN again'); }
  else if (pinStage === 'chg-confirm') {
    if (pin === pinFirst) { DB.pinHash = hashPin(pin); save(); $('lock').classList.add('hidden'); toast('PIN changed ✓'); }
    else { shake(); pinStage = 'chg-new'; pinFirst = ''; pinMsg('PINs did not match — enter NEW PIN again'); }
  }
  pinBuf = ''; drawDots();
}
$('pin-pad').addEventListener('click', function (e) {
  var btn = e.target.closest('button'); if (!btn) return;
  var k = btn.getAttribute('data-k');
  if (k === 'c') pinBuf = '';
  else if (k === 'b') pinBuf = pinBuf.slice(0, -1);
  else if (pinBuf.length < 4) pinBuf += k;
  drawDots();
  if (pinBuf.length === 4) setTimeout(function () { pinDone(pinBuf); }, 120);
});

/* ---------- navigation ---------- */
var currentTab = 'home';
function show(tab) {
  currentTab = tab;
  ['home', 'orders', 'accounts', 'emails', 'customers', 'money', 'others', 'reports', 'renewals', 'settings', 'products'].forEach(function (v) {
    $('view-' + v).classList.toggle('hidden', v !== tab);
  });
  var btns = $('tabbar').querySelectorAll('button');
  btns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
  window.scrollTo(0, 0);
}
$('tabbar').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  show(b.getAttribute('data-tab'));
});
$('btn-settings').addEventListener('click', function () { show('settings'); });
$('btn-back').addEventListener('click', function () { show('home'); });
document.addEventListener('click', function (e) { var g = e.target.closest('[data-goto]'); if (g) show(g.getAttribute('data-goto')); });

/* ---------- rendering: home (Phase 1 layout) ----------
   Spec order, top to bottom: Today · This Month · Customers Needing Action ·
   Main Account Alerts · Free Slots (one block) · Warnings (one card) · Recent Orders ·
   Expired Subscriptions (very last, only when someone expired > 3 days ago).
   All numbers come from the same helpers the other screens use (businessTotals,
   pendingPayments, profilesOf, accountCostMissing, custOutstanding) — one source of truth. */
var homeActionFilter = 'all';
function statHtml(x) { return '<div class="stat"><div class="num ' + x.c + '">' + x.n + '</div><div class="lbl">' + x.l + '</div></div>'; }
function actionBuckets() {
  /* Non-overlapping buckets: each customer lands in exactly one. */
  var b = { expired: [], today: [], d13: [], d47: [] };
  DB.customers.forEach(function (c) {
    if (c.cancelled) return;
    var d = daysLeft(c.end);
    if (d === null) return;
    if (d < 0) b.expired.push(c);
    else if (d === 0) b.today.push(c);
    else if (d <= 3) b.d13.push(c);
    else if (d <= 7) b.d47.push(c);
  });
  return b;
}
function isSunkExpired(c) {
  /* Owner rule (2026-11-28): a subscription expired MORE than 3 days ago sinks
     out of the Needing Action list and the main Customers list into the bottom
     "Expired Subscriptions" section. Expired 3 days or less stays where it is.
     Display placement only — the record itself is never changed. */
  if (c.cancelled) return false;
  var d = daysLeft(c.end);
  return d !== null && d < -3;
}
function renderHome() {
  /* Today: Orders, Revenue, Profit */
  var tO = DB.orders.filter(function (o) { return inToday(o.date); }).length;
  var tT = businessTotals(function (s) { return inToday(s.date); });
  $('dash-today').innerHTML = [
    { n: String(tO), l: "Today's Orders", c: '' },
    { n: num(tT.revenue), l: "Today's Revenue", c: 'green' },
    { n: num(tT.profit), l: "Today's Profit", c: tT.profit >= 0 ? 'green' : 'red' }
  ].map(statHtml).join('');
  /* This Month: Revenue, Expenses, Net Profit, Pending Payments (+ one estimated line) */
  var mT = businessTotals(function (s) { return inMonth(s.date); });
  $('dash-month').innerHTML = [
    { n: num(mT.revenue), l: 'Monthly Revenue', c: 'green' },
    { n: num(mT.expenses), l: 'Monthly Expenses', c: 'red' },
    { n: num(mT.profit), l: 'Monthly Net Profit', c: mT.profit >= 0 ? 'green' : 'red' },
    { n: num(pendingPaymentsTotal()), l: 'Pending Payments', c: 'yellow' }
  ].map(statHtml).join('') + (anyMissingCost() ? '<div class="tip" style="grid-column:1/-1;margin-top:0">Profit is estimated</div>' : '');
  renderHomeAction();
  renderHomeMainAlerts();
  renderHomeSlots();
  renderHomeWarnings();
  renderHomeRecent();
  renderHomeExpired();
}
function renderHomeAction() {
  var b = actionBuckets();
  var defs = [
    { k: 'expired', l: 'Expired', c: 'red', list: b.expired },
    { k: 'today', l: 'Expiring Today', c: 'red', list: b.today },
    { k: 'd13', l: '1–3 Days', c: 'yellow', list: b.d13 },
    { k: 'd47', l: '4–7 Days', c: 'yellow', list: b.d47 }
  ];
  $('dash-action-counts').innerHTML = defs.map(function (d) {
    return '<button type="button" class="stat statbtn' + (homeActionFilter === d.k ? ' on' : '') + '" data-hfilter="' + d.k + '"><div class="num ' + d.c + '">' + d.list.length + '</div><div class="lbl">' + d.l + '</div></button>';
  }).join('');
  var pool = defs.reduce(function (acc, d) { return acc.concat(d.list); }, []);
  if (homeActionFilter !== 'all') {
    var f = null;
    defs.forEach(function (d) { if (d.k === homeActionFilter) f = d; });
    pool = f ? f.list : pool;
  }
  /* Sunk customers (expired > 3 days) never appear in this list — they live in
     the bottom Expired Subscriptions section. The count chips above are NOT
     filtered: Expired still counts every expired customer. */
  pool = pool.filter(function (c) { return !isSunkExpired(c); });
  pool = pool.slice().sort(function (x, y) { return daysLeft(x.end) - daysLeft(y.end); });
  if (!pool.length) {
    $('dash-action-list').innerHTML = '<div class="empty">✅ No customers need action' + (homeActionFilter !== 'all' ? ' in this group — tap the count again to reset' : '') + '</div>';
    return;
  }
  /* The 5 soonest customers — customers only, never main accounts. */
  $('dash-action-list').innerHTML = pool.slice(0, 5).map(function (c) {
    var dl = daysLeft(c.end);
    var inner = '';
    if (c.whatsapp) {
      var msg = encodeURIComponent('Namaste ' + c.name + ', your ' + c.service + (c.plan ? ' (' + c.plan + ')' : '') + ' from Digi Nepal expires on ' + fmtDate(c.end) + '. Please renew in time so your service does not stop. Thank you! — Digi Nepal');
      inner += '<a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '?text=' + msg + '" target="_blank" rel="noopener">💬 WhatsApp</a>';
    }
    inner += '<button class="mini-btn ext" data-extend="' + c.id + '">⏳ Extend</button>';
    if (dl < 0) inner += '<button class="mini-btn canc" data-cancel="' + c.id + '">🚫 Cancel</button>';
    return '<div class="card ' + leftClass(dl) + '"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + '</div></div>' + badge(dl) + '</div><div class="meta">Expiry: <b>' + fmtDate(c.end) + '</b></div><div class="actions">' + inner + '</div></div>';
  }).join('') + '<button type="button" class="wide-btn" data-goto="renewals" style="margin:0 0 10px">See all in Renewal Center ›</button>';
}
function renderHomeMainAlerts() {
  /* Only accounts expiring within 7 days or already expired. Distinct scheme (.macct). */
  var alerts = DB.accounts.filter(function (a) { var d = daysLeft(a.expiry); return d !== null && d <= 7; })
    .sort(function (x, y) { return daysLeft(x.expiry) - daysLeft(y.expiry); });
  $('dash-acct-alerts').innerHTML = alerts.length ? alerts.map(function (a) {
    var d = daysLeft(a.expiry);
    var n = assignedCount(a.id);
    return '<div class="card macct"><div class="top"><div><div class="svc">🔑 ' + esc(a.login) + '</div><div class="sub">MAIN ACCOUNT · ' + esc(a.service) + '</div></div>' + badge(d) + '</div><div class="meta">Main expiry: <b>' + fmtDate(a.expiry) + '</b> · <b>' + n + '</b> customer' + (n === 1 ? '' : 's') + ' on this account</div></div>';
  }).join('') : '<div class="empty">✅ No main account expiring in the next 7 days</div>';
}
function renderHomeSlots() {
  /* One block: service totals first (unchanged), then compact one-line account
     rows GROUPED BY SERVICE under a heading per service ("Netflix · 5 free"),
     so at a glance it is clear which accounts are Netflix's and which are
     Spotify's. No profile names here — they live on the account detail page. */
  var el = $('dash-slots'); if (!el) return;
  var tot = '<div class="slot-totals"><span>🎬 Netflix: <b>' + freeProfiles('netflix') + ' free</b></span><span>📺 Prime: <b>' + freeProfiles('prime') + ' free</b></span><span>🎵 Spotify: <b>' + freeProfiles('spotify') + ' free</b></span></div>';
  var slotted = DB.accounts.filter(function (a) { return (parseInt(a.slots, 10) || 0) > 0; });
  function slotRow(a) {
    var total = parseInt(a.slots, 10) || 0;
    var used = profilesOf(a.id).length;
    var free = Math.max(0, total - used);
    var segs = '';
    for (var i = 0; i < total; i++) segs += '<span class="qseg ' + (i < used ? 'used' : 'free') + '"></span>';
    for (var j = total; j < used; j++) segs += '<span class="qseg used"></span>';
    return '<div class="qrow"><span class="qlogin">' + esc(a.login) + '</span><span class="qbar">' + segs + '</span><span class="qleft">' + (free > 0 ? '<b style="color:var(--green)">' + free + ' left</b>' : '<b style="color:var(--red)">FULL</b>') + '</span></div>';
  }
  function slotGroup(icon, label, list) {
    var free = list.reduce(function (t, a) { return t + Math.max(0, (parseInt(a.slots, 10) || 0) - profilesOf(a.id).length); }, 0);
    return '<div class="slot-group"><div class="slot-group-head">' + icon + ' ' + label + ' · ' + free + ' free</div>' + list.map(slotRow).join('') + '</div>';
  }
  var groups = [
    { key: 'netflix', icon: '🎬', label: 'Netflix' },
    { key: 'prime', icon: '📺', label: 'Prime Video' },
    { key: 'spotify', icon: '🎵', label: 'Spotify' }
  ];
  var grouped = {};
  var body = groups.map(function (g) {
    var list = slotted.filter(function (a) { return (a.service || '').toLowerCase().indexOf(g.key) >= 0; });
    if (!list.length) return '';
    list.forEach(function (a) { grouped[a.id] = 1; });
    return slotGroup(g.icon, g.label, list);
  }).join('');
  var rest = slotted.filter(function (a) { return !grouped[a.id]; });
  if (rest.length) body += slotGroup('📦', 'Other', rest);
  el.innerHTML = '<div class="card quota">' + tot + (body || '<div class="empty">No accounts yet.</div>') + '</div>';
}
function renderHomeWarnings() {
  /* One card: missing-cost accounts + customers with unpaid balance. Each row opens its list. */
  var el = $('dash-warnings'); if (!el) return;
  var miss = DB.accounts.filter(accountCostMissing);
  var unpaid = DB.customers.filter(function (c) { return !c.cancelled && custOutstanding(c) > 0; });
  var unpaidTot = unpaid.reduce(function (t, c) { return t + custOutstanding(c); }, 0);
  var rows = '';
  if (miss.length) rows += '<button type="button" class="warn-row" data-goto="money"><span>💰 Cost missing in ' + miss.length + ' account' + (miss.length === 1 ? '' : 's') + '</span><span class="warn-go">Finance ›</span></button>';
  if (unpaid.length) rows += '<button type="button" class="warn-row" data-hunpaid="1"><span>⏳ ' + unpaid.length + ' customer' + (unpaid.length === 1 ? '' : 's') + ' with unpaid balance · ' + num(unpaidTot) + ' due</span><span class="warn-go">View ›</span></button>';
  el.innerHTML = rows ? '<div class="card warn-card">' + rows + '</div>' : '<div class="empty">✅ No warnings — all account costs recorded, no unpaid customers</div>';
}
function renderHomeRecent() {
  /* Last 5 orders, one line each (falls back to latest sales when no orders exist yet). */
  var recent = DB.orders.slice().sort(function (a, b) { return String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')); }).slice(0, 5);
  if (!recent.length) recent = DB.sales.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).slice(0, 5).map(function (s) { return { ref: '', customerName: s.customer, product: s.product, plan: s.plan, amount: s.amount, date: s.date, status: 'Completed' }; });
  $('dash-recent').innerHTML = recent.length ? '<div class="card">' + recent.map(function (o) {
    return '<div class="oneline"><span class="ol-main">' + (o.ref ? '<b>' + esc(o.ref) + '</b> · ' : '') + esc(o.customerName || '—') + ' — ' + esc(o.product || '') + (o.plan ? ' (' + esc(o.plan) + ')' : '') + '</span><span class="ol-side">' + fmtDate(o.date) + ' · <b>' + num(o.amount) + '</b> · ' + esc(o.status || '') + '</span></div>';
  }).join('') + '</div>' : '<div class="empty">No orders yet.</div>';
}
function renderHomeExpired() {
  /* LAST Home section (owner rule 2026-11-28): subscriptions expired more than
     3 days ago sit here at the very bottom in their own section, out of the
     way of the action list. Hidden entirely when there are none. Most recently
     expired first. Rows mirror the Needing Action rows. */
  var el = $('dash-expired'); if (!el) return;
  var sunk = DB.customers.filter(isSunkExpired)
    .sort(function (x, y) { return daysLeft(y.end) - daysLeft(x.end); });
  if (!sunk.length) { el.innerHTML = ''; return; }
  el.innerHTML = '<h2>⚫ Expired Subscriptions</h2>' + sunk.map(function (c) {
    var dl = daysLeft(c.end);
    var inner = '';
    if (c.whatsapp) {
      var msg = encodeURIComponent('Namaste ' + c.name + ', your ' + c.service + (c.plan ? ' (' + c.plan + ')' : '') + ' from Digi Nepal expired on ' + fmtDate(c.end) + '. Please renew in time so your service does not stop. Thank you! — Digi Nepal');
      inner += '<a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '?text=' + msg + '" target="_blank" rel="noopener">💬 WhatsApp</a>';
    }
    inner += '<button class="mini-btn ext" data-extend="' + c.id + '">⏳ Extend</button>';
    return '<div class="card ' + leftClass(dl) + '"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + '</div></div><span class="badge exp">Expired ' + Math.abs(dl) + 'd ago</span></div><div class="meta">Expiry: <b>' + fmtDate(c.end) + '</b></div><div class="actions">' + inner + '</div></div>';
  }).join('');
}
function waNum(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (d.length === 10 && d.charAt(0) === '9') d = '977' + d;
  return d;
}

/* ---------- rendering: accounts ---------- */
function renderAccounts() {
  var q = ($('search-accounts').value || '').toLowerCase();
  var list = DB.accounts.filter(function (a) {
    return !q || (a.service + ' ' + a.login + ' ' + a.supplier + ' ' + (a.profile || '')).toLowerCase().indexOf(q) >= 0;
  });
  if (!list.length) { $('accounts-list').innerHTML = '<div class="empty">' + (DB.accounts.length ? 'No match found.' : 'No accounts yet.<br>Tap + Add to save the first account you bought.') + '</div>'; return; }
  $('accounts-list').innerHTML = list.map(function (a) {
    var dl = daysLeft(a.expiry);
    var used = profilesOf(a.id).length, total = parseInt(a.slots, 10) || 0;
    var gl = accountGlance(a);
    return '<div class="card clickable ' + leftClass(dl) + '" data-acct="' + a.id + '"><div class="top"><div><div class="svc">' + esc(a.service) + '</div><div class="sub">' + esc(a.login) + '</div></div>' + badge(dl) + '</div>' +
      '<div class="meta">Password: ' + pwHtml('a', a.id, a.password) + '<br>' +
      (a.profile ? 'Profile / PIN: <b>' + esc(a.profile) + '</b><br>' : '') +
      'Bought: <b>' + fmtDate(a.purchase) + '</b> · <b style="color:var(--yellow)">MAIN ACCOUNT EXPIRY: ' + fmtDate(a.expiry) + '</b><br>' +
      'Cost: <b>' + num(a.cost) + '</b>' + (a.supplier ? ' · Supplier: <b>' + esc(a.supplier) + '</b>' : '') + (accountCostMissing(a) ? ' · <b style="color:var(--red)">⚠ NO PURCHASE COST RECORDED</b>' : '') + '<br>' +
      (function () { var ap = accountProfit(a); return 'Revenue: <b>' + num(ap.revenue) + '</b> · Account Profit: <b>' + (ap.missing ? 'estimated ' : '') + num(ap.profit) + '</b><br>'; })() +
      'Profiles: <b>' + used + ' used / ' + Math.max(0, total - used) + ' free</b> of ' + total + '<br>' +
      '👥 Active customers: <b>' + gl.active + '</b> of ' + gl.total + ' · Slots: <b>' + used + '/' + total + ' · ' + Math.max(0, total - used) + ' free</b><br>' +
      (gl.next ? '🔜 Soonest renewal: <b>' + esc(gl.next.name) + '</b> — ends <b>' + fmtDate(gl.next.end) + '</b> ' + badge(gl.nextDl) : '🔜 Soonest renewal: <b>—</b>') + '</div>' +
      '<div class="dhint">👁 Tap card for account &amp; profile details ›</div>' +
      '<div class="actions"><button class="mini-btn" data-edit="account:' + a.id + '">✏️ Edit</button><button class="mini-btn del" data-del="account:' + a.id + '">Delete</button></div></div>';
  }).join('');
}

/* ---------- account detail (tap a card) ---------- */
function openAccountDetail(id) {
  var a = DB.accounts.find(function (x) { return x.id === id; });
  if (!a) return;
  sheetKind = 'detail'; sheetId = id;
  $('sheet-title').textContent = a.service + ' — Details';
  var dl = daysLeft(a.expiry);
  var total = parseInt(a.slots, 10) || 0;
  var profs = profilesOf(a.id);
  var used = profs.length, free = Math.max(0, total - used);
  function row(k, v) { return '<div class="drow"><span>' + k + '</span><b>' + v + '</b></div>'; }
  var apD = accountProfit(a);
  var headHtml = '<div class="acct-head"><div class="ah-main">MAIN ACCOUNT EXPIRY<br><span>' + fmtDate(a.expiry) + (dl === null ? '' : dl < 0 ? ' · EXPIRED' : ' · ' + dl + ' days left') + '</span></div>' +
    '<div class="ah-grid"><div>Cost<b>' + num(a.cost) + '</b></div><div>Revenue<b>' + num(apD.revenue) + '</b></div><div>Assigned<b>' + apD.assigned + '</b></div><div>Free slots<b>' + apD.free + '</b></div><div>Profit<b>' + (apD.missing ? 'est. ' : '') + num(apD.profit) + '</b></div><div>Renewal cost<b>' + (a.renewalCost ? num(a.renewalCost) : '—') + '</b></div></div>' +
    (apD.missing ? '<div class="ah-warn">⚠ No purchase cost recorded for this account — profit is ESTIMATED, not confirmed.</div>' : '') +
    (dl !== null && dl <= 14 ? '<div class="ah-warn">⏰ This MAIN ACCOUNT expires soon (' + dl + ' days). Renew it before customer profiles stop working.</div>' : '') +
    (a.notes ? '<div class="sub" style="margin-top:6px">📝 ' + esc(a.notes) + '</div>' : '') + '</div>';
  var rows = row('Service', esc(a.service)) +
    row('Login', esc(a.login)) +
    row('Password', a.password ? 'Saved (hidden)' : 'No password saved') +
    (a.profile ? row('Profile / PIN', esc(a.profile)) : '') +
    row('Bought', fmtDate(a.purchase)) +
    row('Expires', fmtDate(a.expiry) + (dl === null ? '' : dl < 0 ? ' · ' + Math.abs(dl) + ' days ago' : ' · ' + dl + ' days left')) +
    row('Cost', num(a.cost)) +
    (a.supplier ? row('Supplier', esc(a.supplier)) : '') +
    row('Profiles', used + ' used / ' + free + ' free of ' + total);
  var custs = DB.customers.filter(function (c) { return c.accountId === a.id; });
  function custLine(c) {
    var st = c.cancelled ? '<span class="badge canc">Cancelled</span>' : badge(daysLeft(c.end));
    return '<div class="dprof-cust"><div><b>' + esc(c.name) + '</b>' + (c.whatsapp ? ' · ' + esc(c.whatsapp) : '') + '<div class="sub">' + esc(c.plan || '') + ' · Ends ' + fmtDate(c.end) + ' · ' + num(c.amount) + '</div></div>' + st + '</div>';
  }
  var profHtml = profs.map(function (p) {
    var cs = custs.filter(function (c) { return (c.profile || '').trim().toLowerCase() === p.toLowerCase(); }).map(custLine).join('');
    return '<div class="dprof"><div class="dprof-name">👤 ' + esc(p) + '</div>' + cs + '</div>';
  }).join('');
  var noProf = custs.filter(function (c) { return !(c.profile || '').trim(); });
  if (noProf.length) profHtml += '<div class="dprof"><div class="dprof-name">👤 No profile name</div>' + noProf.map(custLine).join('') + '</div>';
  for (var i = 0; i < free; i++) profHtml += '<div class="dprof free"><div class="dprof-name">➕ Free slot</div><div class="sub">Available for a new customer</div></div>';
  $('sheet-form').innerHTML = headHtml + '<div class="detail-box">' + rows + '</div>' +
    '<h3 class="dhead">Profiles (' + used + ' of ' + total + ')</h3>' +
    (profHtml || '<div class="empty">No customers on this account yet.</div>') +
    '<button type="button" class="add-btn" id="detail-edit" style="width:100%;margin-top:6px">✏️ Edit this account</button>';
  $('sheet-wrap').classList.remove('hidden');
  $('detail-edit').addEventListener('click', function () { openSheet('account', a.id); });
}

/* ---------- rendering: products (v17) ----------
   Aggregated live from customers + sales only — no separate product data.
   Cancelled customers are excluded everywhere, matching Reports/Renewals. */
function productStats() {
  var map = {};
  function entry(k) {
    k = String(k || 'Other').trim() || 'Other';
    if (!map[k]) map[k] = { name: k, active: 0, expiring: 0, expired: 0, salesTotal: 0, salesCount: 0, plans: {}, customers: [] };
    return map[k];
  }
  DB.customers.forEach(function (c) {
    if (c.cancelled) return;
    var p = entry(c.service);
    p.customers.push(c);
    var d = daysLeft(c.end);
    if (d === null || d >= 0) p.active++;
    if (d !== null && d >= 0 && d <= 7) p.expiring++;
    if (d !== null && d < 0) p.expired++;
  });
  DB.sales.forEach(function (s) {
    var p = entry(s.product);
    var amt = parseFloat(s.amount) || 0;
    p.salesTotal += amt;
    p.salesCount++;
    var pk = String(s.plan || '') + '|' + amt;
    if (!p.plans[pk]) p.plans[pk] = { plan: s.plan || '', amount: amt, n: 0 };
    p.plans[pk].n++;
  });
  return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return (b.salesTotal - a.salesTotal) || a.name.localeCompare(b.name); });
}
function renderProducts() {
  var el = $('products-list'); if (!el) return;
  var stats = productStats();
  if (!stats.length) { el.innerHTML = '<div class="empty">No products yet.<br>Products appear here automatically from your customers and sales.</div>'; return; }
  el.innerHTML = stats.map(function (p) {
    var plans = Object.keys(p.plans).map(function (k) { return p.plans[k]; }).sort(function (a, b) { return a.amount - b.amount; });
    var planHtml = plans.length ? plans.map(function (pl) { return '<span class="plan-chip">' + esc(pl.plan || 'Plan') + ' · ' + num(pl.amount) + (pl.n > 1 ? ' ×' + pl.n : '') + '</span>'; }).join('') : '<span class="sub">No sales recorded yet</span>';
    return '<div class="card clickable" data-prod="' + esc(p.name) + '"><div class="top"><div><div class="svc">📦 ' + esc(p.name) + '</div><div class="sub">' + p.customers.length + ' customer' + (p.customers.length === 1 ? '' : 's') + ' · ' + p.salesCount + ' sale' + (p.salesCount === 1 ? '' : 's') + '</div></div><div class="amt-in">' + num(p.salesTotal) + '</div></div>' +
      '<div class="prod-stats"><span class="pstat ok">🟢 ' + p.active + ' active</span><span class="pstat warn">🟡 ' + p.expiring + ' expiring ≤7d</span><span class="pstat exp">⚫ ' + p.expired + ' expired</span></div>' +
      '<div class="prod-plans">' + planHtml + '</div>' +
      '<div class="dhint">👁 Tap card for customer list ›</div></div>';
  }).join('');
}

/* ---------- product detail (tap a product card) ---------- */
function openProductDetail(name) {
  var p = null;
  productStats().forEach(function (x) { if (x.name === name) p = x; });
  if (!p) return;
  sheetKind = 'detail'; sheetId = name;
  $('sheet-title').textContent = p.name + ' — Customers';
  var list = p.customers.slice().sort(function (a, b) {
    var da = daysLeft(a.end), db = daysLeft(b.end);
    return (da === null ? 9999 : da) - (db === null ? 9999 : db);
  });
  var head = '<div class="prod-stats" style="margin:0 0 10px"><span class="pstat ok">🟢 ' + p.active + ' active</span><span class="pstat warn">🟡 ' + p.expiring + ' expiring ≤7d</span><span class="pstat exp">⚫ ' + p.expired + ' expired</span><span class="pstat">💰 ' + num(p.salesTotal) + ' total sales</span></div>';
  var rows = list.length ? list.map(function (c) {
    var wa = c.whatsapp ? '<div class="actions" style="margin-top:6px"><a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '" target="_blank" rel="noopener">💬 Chat on WhatsApp</a></div>' : '';
    return '<div class="dprof-cust"><div><b>' + esc(c.name) + '</b>' + (c.whatsapp ? ' · ' + esc(c.whatsapp) : '') + '<div class="sub">' + esc(c.plan || '—') + ' · Ends ' + fmtDate(c.end) + ' · ' + num(c.amount) + '</div>' + wa + '</div>' + badge(daysLeft(c.end)) + '</div>';
  }).join('') : '<div class="empty">No current customers for this product.</div>';
  $('sheet-form').innerHTML = head + rows;
  $('sheet-wrap').classList.remove('hidden');
}

/* ---------- rendering: emails ---------- */
var emailFilter = 'All';
$('email-filter').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  emailFilter = b.getAttribute('data-f');
  $('email-filter').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
  renderEmails();
});
function renderEmails() {
  var q = ($('search-emails').value || '').toLowerCase();
  var list = DB.emails.filter(function (em) {
    var okF = emailFilter === 'All' || em.type === emailFilter;
    var okQ = !q || (em.email + ' ' + em.usedFor + ' ' + (em.note || '')).toLowerCase().indexOf(q) >= 0;
    return okF && okQ;
  });
  if (!list.length) { $('emails-list').innerHTML = '<div class="empty">' + (DB.emails.length ? 'No match found.' : 'No emails yet.<br>Tap + Add to save a Gmail or Outlook.') + '</div>'; return; }
  $('emails-list').innerHTML = list.map(function (em) {
    return '<div class="card"><div class="top"><div><div class="svc">' + esc(em.email) + '</div><div class="sub">' + esc(em.type) + ' · For: ' + esc(em.usedFor) + '</div></div></div>' +
      '<div class="meta">Password: ' + pwHtml('e', em.id, em.password) +
      (em.note ? '<br>Note: ' + esc(em.note) : '') + '</div>' +
      '<div class="actions"><button class="mini-btn" data-edit="email:' + em.id + '">✏️ Edit</button><button class="mini-btn del" data-del="email:' + em.id + '">Delete</button></div></div>';
  }).join('');
}

/* ---------- rendering: customers ---------- */
function renderCustomers() {
  var q = ($('search-customers').value || '').toLowerCase();
  var list = DB.customers.slice().sort(function (a, b) {
    if (!!a.cancelled !== !!b.cancelled) return a.cancelled ? 1 : -1;
    var da = daysLeft(a.end), db = daysLeft(b.end);
    return (da === null ? 9999 : da) - (db === null ? 9999 : db);
  }).filter(function (c) {
    return !q || (c.name + ' ' + c.service + ' ' + (c.whatsapp || '') + ' ' + (c.plan || '')).toLowerCase().indexOf(q) >= 0;
  }).filter(function (c) {
    if (custFilter === 'all') return true;
    var d = daysLeft(c.end);
    if (custFilter === 'active') return !c.cancelled && (d === null || d >= 0);
    if (custFilter === 'today') return !c.cancelled && d === 0;
    if (custFilter === '3days') return !c.cancelled && d !== null && d >= 0 && d <= 3;
    if (custFilter === 'expiring') return !c.cancelled && d !== null && d >= 0 && d <= 7;
    if (custFilter === 'expired') return !c.cancelled && d !== null && d < 0;
    if (custFilter === 'unpaid') return !c.cancelled && custOutstanding(c) > 0;
    return true;
  });
  var expEl0 = $('customers-expired');
  if (!list.length) { $('customers-list').innerHTML = '<div class="empty">' + (DB.customers.length ? 'No match found.' : 'No customers yet.<br>Tap + Add when you sell a subscription.') + '</div>'; if (expEl0) expEl0.innerHTML = ''; return; }
  /* Owner rule (2026-11-28): customers expired MORE than 3 days ago sink to
     a separate 'Expired Subscriptions' section at the very bottom of this
     page — never mixed into the main list. The split runs AFTER search +
     filter, so the Expired filter still shows them (in the bottom section)
     and every other filter behaves exactly as before. */
  var sunk = list.filter(isSunkExpired);
  var main = list.filter(function (c) { return !isSunkExpired(c); });
  $('customers-list').innerHTML = main.length ? main.map(customerCardHtml).join('') : (sunk.length ? '<div class="empty">No customers here — see Expired Subscriptions below.</div>' : '<div class="empty">No match found.</div>');
  var expEl = $('customers-expired');
  if (expEl) expEl.innerHTML = sunk.length ? '<h2 style="margin-top:16px">⚫ Expired Subscriptions</h2>' + sunk.map(customerCardHtml).join('') : '';
}
function customerCardHtml(c) {
    var dl = daysLeft(c.end);
    var acct = DB.accounts.find(function (a) { return a.id === c.accountId; });
    var acctTxt = acct ? accountLabel(acct) : (c.profile || '');
    var waBtn = '';
    if (c.whatsapp && !c.cancelled) {
      var msg = encodeURIComponent('Namaste ' + c.name + ', your ' + c.service + (c.plan ? ' (' + c.plan + ')' : '') + ' from Digi Nepal expires on ' + fmtDate(c.end) + '. Please renew in time so your service does not stop. Thank you! — Digi Nepal');
      waBtn = '<a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '?text=' + msg + '" target="_blank" rel="noopener">💬 Renewal</a>';
    }
    if (c.cancelled) {
      return '<div class="card cancelled"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + '</div></div><span class="badge canc">Cancelled</span></div>' +
        '<div class="meta">' +
        (c.whatsapp ? 'WhatsApp: <b>' + esc(c.whatsapp) + '</b><br>' : '') +
        (acctTxt ? 'Account: <b>' + esc(acctTxt) + '</b><br>' : '') +
        (c.profile && acct ? 'Profile: <b>' + esc(c.profile) + '</b><br>' : '') +
        'Start: <b>' + fmtDate(c.start) + '</b> · End: <b>' + fmtDate(c.end) + '</b><br>' +
        'Paid: <b>' + num(c.amount) + '</b>' + (c.payment ? ' · ' + esc(c.payment) : '') +
        (c.cancelledOn ? '<br>Cancelled on: <b>' + fmtDate(c.cancelledOn) + '</b> · profile slot freed' : '') + '</div>' +
        '<div class="actions"><button class="mini-btn ext" data-reactivate="' + c.id + '">↩ Reactivate</button><button class="mini-btn" data-edit="customer:' + c.id + '">✏️ Edit</button><button class="mini-btn del" data-del="customer:' + c.id + '">Delete</button></div></div>';
    }
    var cancBtn = (dl !== null && dl < 0) ? '<button class="mini-btn canc" data-cancel="' + c.id + '">🚫 Cancel</button>' : '';
    var outC = custOutstanding(c);
    var profC = customerProfit(c);
    return '<div class="card clickable ' + leftClass(dl) + '" data-cust="' + c.id + '"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + '</div></div>' + badge(dl) + '</div>' +
      '<div class="cust-expiry ' + expiryClass(dl) + '">EXPIRY: ' + fmtDate(c.end) + (dl === null ? '' : dl < 0 ? ' · EXPIRED ' + Math.abs(dl) + 'd ago' : dl === 0 ? ' · TODAY' : ' · ' + dl + ' DAYS LEFT') + '</div>' +
      '<div class="meta">' +
      (c.whatsapp ? 'WhatsApp: <b>' + esc(c.whatsapp) + '</b><br>' : '') +
      (acctTxt ? 'Account: <b>' + esc(acctTxt) + '</b><br>' : '') +
      (c.profile && acct ? 'Profile: <b>' + esc(c.profile) + '</b><br>' : '') +
      'Start: <b>' + fmtDate(c.start) + '</b><br>' +
      'Price: <b>' + num(c.amount) + '</b>' + (c.payment ? ' · ' + esc(c.payment) : '') + (outC > 0 ? ' · <b style="color:var(--orange)">' + num(outC) + ' UNPAID</b>' : ' · <b style="color:var(--green)">Paid</b>') + '<br>' +
      (profC === null ? 'Profit: <b style="color:var(--yellow)">estimated — cost missing</b>' : 'Profit: <b>' + num(Math.round(profC)) + '</b> (allocated cost)') + '</div>' +
      '<div class="dhint">👁 Tap card for full history ›</div>' +
      '<div class="actions">' + waBtn + '<button class="mini-btn ext" data-extend="' + c.id + '">⏳ Extend</button>' + cancBtn + '<button class="mini-btn" data-edit="customer:' + c.id + '">✏️ Edit</button><button class="mini-btn del" data-del="customer:' + c.id + '">Delete</button></div></div>';
}

/* ---------- rendering: other subscriptions ----------
   Owner rule (2026-11-28): subscriptions NOT attached to a shared account
   slot (no accountId) get their own tab, grouped by product (service).
   Expiry urgency ranks everything: the group whose soonest expiry is
   nearest sits at the top, and inside a group the soonest expiry comes
   first (most overdue first). Rows mirror the Customers cards — tapping a
   row opens the same customer detail (document-level data-cust handler). */
function renderOthers() {
  var el = $('others-list'); if (!el) return;
  var list = DB.customers.filter(function (c) { return !c.accountId && !c.cancelled; });
  if (!list.length) { el.innerHTML = '<div class="empty">No other subscriptions yet.</div>'; return; }
  var groups = {};
  list.forEach(function (c) { var k = c.service || 'Other'; (groups[k] = groups[k] || []).push(c); });
  function soonestDl(cs) {
    var m = null;
    cs.forEach(function (c) { var d = daysLeft(c.end); if (d !== null && (m === null || d < m)) m = d; });
    return m;
  }
  function byExpiry(x, y) {
    var da = daysLeft(x.end), db = daysLeft(y.end);
    return (da === null ? 9999 : da) - (db === null ? 9999 : db);
  }
  var keys = Object.keys(groups).sort(function (a, b) {
    var da = soonestDl(groups[a]), db = soonestDl(groups[b]);
    return (da === null ? 9999 : da) - (db === null ? 9999 : db);
  });
  el.innerHTML = keys.map(function (k) {
    var cs = groups[k].slice().sort(byExpiry);
    var sd = soonestDl(cs);
    var soonestCust = sd === null ? null : cs.filter(function (c) { return daysLeft(c.end) === sd; })[0];
    var head = '<div class="slot-group-head" style="margin:14px 0 6px">' + esc(k) + ' · ' + cs.length + ' customer' + (cs.length === 1 ? '' : 's') + (soonestCust ? ' · next expiry ' + fmtDate(soonestCust.end) : '') + '</div>';
    return head + cs.map(function (c) {
      var dl = daysLeft(c.end);
      var waBtn = '';
      if (c.whatsapp) {
        var msg = encodeURIComponent('Namaste ' + c.name + ', your ' + c.service + (c.plan ? ' (' + c.plan + ')' : '') + ' from Digi Nepal expires on ' + fmtDate(c.end) + '. Please renew in time so your service does not stop. Thank you! — Digi Nepal');
        waBtn = '<a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '?text=' + msg + '" target="_blank" rel="noopener">💬 WhatsApp</a>';
      }
      return '<div class="card clickable ' + leftClass(dl) + '" data-cust="' + c.id + '"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + '</div></div>' + badge(dl) + '</div>' +
        '<div class="meta">Bought: <b>' + fmtDate(c.start) + '</b> · Expiry: <b>' + fmtDate(c.end) + '</b><br>' +
        (c.whatsapp ? 'WhatsApp: <b>' + esc(c.whatsapp) + '</b><br>' : '') +
        'Price: <b>' + num(c.amount) + '</b>' + (c.payment ? ' · ' + esc(c.payment) : '') + '</div>' +
        '<div class="dhint">👁 Tap card for full history ›</div>' +
        '<div class="actions">' + waBtn + '<button class="mini-btn ext" data-extend="' + c.id + '">⏳ Extend</button></div></div>';
    }).join('');
  }).join('');
}

/* ---------- rendering: money ---------- */
function sumWhere(arr, fn) { return arr.filter(fn).reduce(function (s, x) { return s + (parseFloat(x.amount) || 0); }, 0); }
/* ---------- rendering: reports ---------- */
var reportPeriod = 'month';
var reportQuery = '';
function monthKeyOf(y, m) { return y + '-' + String(m).padStart(2, '0'); }
function addMonthKey(y, m, n) { var t = (y * 12 + (m - 1)) + n; return monthKeyOf(Math.floor(t / 12), (t % 12) + 1); }
function monthLabel(k) { var p = String(k).split('-'); return (MONTHS[parseInt(p[1], 10) - 1] || p[1]) + ' ' + p[0]; }
var reportFrom = '', reportTo = '';
function yesterdayStr() { return plusDays(todayStr(), -1); }
function inPeriod(s) {
  if (reportPeriod === 'today') return inToday(s);
  if (reportPeriod === 'yesterday') return s === yesterdayStr();
  if (reportPeriod === 'week') return inWeek(s);
  if (reportPeriod === 'month') return inMonth(s);
  if (reportPeriod === 'lastmonth') { var d = parseDate(s); if (!d) return false; var t = new Date(); var lm = new Date(t.getFullYear(), t.getMonth() - 1, 1); return d.getFullYear() === lm.getFullYear() && d.getMonth() === lm.getMonth(); }
  if (reportPeriod === 'custom') { if (!s) return false; if (reportFrom && s < reportFrom) return false; if (reportTo && s > reportTo) return false; return true; }
  return true;
}
function renderReports() {
  if (!$('report-stats')) return;
  /* Phase 4: every figure below comes from profitStreams() - sales with
     their allocated cost attached. A period/product/month/customer whose
     cost is missing shows "Cost missing - profit not confirmed" instead of
     a profit number (Master Prompt Phase 4 rule). */
  var P = profitStreams();
  var sel = P.streams.filter(function (st) { return inPeriod(st.sale.date); });
  var tot = sel.reduce(function (a, st) { return a + st.amount; }, 0);
  var cTot = sel.reduce(function (a, st) { return a + (st.missing ? 0 : st.cost); }, 0);
  var unSel = P.unlinked.filter(function (sp) { return inPeriod(sp.date); });
  var unTot = unSel.reduce(function (a, sp) { return a + (parseFloat(sp.amount) || 0); }, 0);
  var missN = sel.filter(function (st) { return st.missing; }).length;
  var profit = tot - cTot - unTot;
  var stats = [
    { n: String(sel.length), l: 'Orders', c: '' },
    { n: num(tot), l: 'Sales', c: 'green' },
    { n: num(Math.round(cTot + unTot)), l: 'Costs (allocated)', c: 'red' },
    missN ? { n: '\u26a0\ufe0f', l: 'Profit - cost missing', c: 'red' } : { n: num(Math.round(profit)), l: 'Profit', c: profit >= 0 ? 'green' : 'red' }
  ];
  $('report-stats').innerHTML = stats.map(function (s) { return '<div class="stat"><div class="num ' + s.c + '">' + s.n + '</div><div class="lbl">' + s.l + '</div></div>'; }).join('') +
    (missN ? '<div class="tip" style="grid-column:1/-1;margin-top:0">\u26a0\ufe0f Cost missing for ' + missN + ' sale' + (missN > 1 ? 's' : '') + ' in this period - profit not confirmed for those.</div>' : '');

  var byDay = {};
  sel.forEach(function (st) { var d = st.sale.date || '\u2014'; (byDay[d] = byDay[d] || []).push(st); });
  var days = Object.keys(byDay).sort().reverse();
  $('report-daily').innerHTML = days.length ? days.map(function (d) {
    var rows = byDay[d].slice().sort(function (a, b) { return String(a.sale.customer || '').localeCompare(String(b.sale.customer || '')); });
    var dTot = rows.reduce(function (a, st) { return a + st.amount; }, 0);
    var dCost = rows.reduce(function (a, st) { return a + (st.missing ? 0 : st.cost); }, 0);
    var dMiss = rows.some(function (st) { return st.missing; });
    var dUn = P.unlinked.filter(function (sp) { return sp.date === d; }).reduce(function (a, sp) { return a + (parseFloat(sp.amount) || 0); }, 0);
    var dProfit = dTot - dCost - dUn;
    return '<div class="card"><div class="money-row"><div><div class="svc">\ud83d\uddd3\ufe0f ' + esc(fmtDate(d)) + '</div><div class="sub">' + rows.length + ' order' + (rows.length > 1 ? 's' : '') + ' \u00b7 Sales ' + num(dTot) + ' \u00b7 Cost ' + num(Math.round(dCost + dUn)) + '</div></div><div class="' + (dMiss ? 'amt-out' : (dProfit >= 0 ? 'amt-in' : 'amt-out')) + '">' + (dMiss ? 'cost missing' : ((dProfit >= 0 ? '+' : '\u2212') + num(Math.round(Math.abs(dProfit))))) + '</div></div>' +
      rows.map(function (st) { var s = st.sale; return '<div class="sub rpt-line">' + esc(s.customer || '\u2014') + ' \u00b7 ' + esc(s.product || '') + (s.plan ? ' (' + esc(s.plan) + ')' : '') + (s.payment ? ' \u00b7 ' + esc(s.payment) : '') + ' \u2014 <b>' + num(st.amount) + '</b>' + (st.missing ? ' \u00b7 <span style="color:var(--yellow)">cost missing - profit not confirmed</span>' : ' \u00b7 profit <b>' + num(Math.round(st.amount - st.cost)) + '</b>') + '</div>'; }).join('') + '</div>';
  }).join('') : '<div class="empty">No sales in this period.</div>';

  var byProd = {};
  sel.forEach(function (st) { var k = st.sale.product || 'Other'; byProd[k] = byProd[k] || { n: 0, sales: 0, cost: 0, other: 0, missing: false }; byProd[k].n++; byProd[k].sales += st.amount; if (st.missing) byProd[k].missing = true; else byProd[k].cost += st.cost; });
  unSel.forEach(function (sp) { var k = sp.product || 'Other spends'; byProd[k] = byProd[k] || { n: 0, sales: 0, cost: 0, other: 0, missing: false }; byProd[k].other += parseFloat(sp.amount) || 0; });
  var pkeys = Object.keys(byProd).sort(function (a, b) { return (byProd[b].sales - byProd[b].cost - byProd[b].other) - (byProd[a].sales - byProd[a].cost - byProd[a].other); });
  $('report-products').innerHTML = pkeys.length ? pkeys.map(function (k) {
    var p = byProd[k]; var pl = p.sales - p.cost - p.other;
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(k) + '</div><div class="sub">' + p.n + ' order' + (p.n > 1 ? 's' : '') + ' \u00b7 Sales ' + num(p.sales) + ' \u00b7 Cost ' + num(Math.round(p.cost)) + (p.other ? ' \u00b7 Other costs ' + num(Math.round(p.other)) + ' (not linked to a sale)' : '') + '</div></div><div class="' + (p.missing ? 'amt-out' : (pl >= 0 ? 'amt-in' : 'amt-out')) + '">' + (p.missing ? 'cost missing' : ((pl >= 0 ? '+' : '\u2212') + num(Math.round(Math.abs(pl))))) + '</div></div>' + (p.missing ? '<div class="sub" style="color:var(--yellow)">\u26a0\ufe0f Cost missing - profit not confirmed</div>' : '') + '</div>';
  }).join('') : '<div class="empty">No product activity in this period.</div>';

  var inc = {}, cst = {}, missM = {};
  P.streams.forEach(function (st) {
    if (!st.sale.date) return;
    var sy = parseInt(st.sale.date.slice(0, 4), 10), sm = parseInt(st.sale.date.slice(5, 7), 10);
    for (var i = 0; i < st.months; i++) {
      var k = addMonthKey(sy, sm, i);
      inc[k] = (inc[k] || 0) + st.amount / st.months;
      if (st.missing) missM[k] = true; else cst[k] = (cst[k] || 0) + st.cost / st.months;
    }
  });
  P.unlinked.forEach(function (sp) { if (sp.date) { var k = sp.date.slice(0, 7); cst[k] = (cst[k] || 0) + (parseFloat(sp.amount) || 0); } });
  var mkeys = Object.keys(inc).concat(Object.keys(cst)).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort().reverse().slice(0, 8);
  $('report-monthly').innerHTML = mkeys.length ? mkeys.map(function (k) {
    var i2 = inc[k] || 0, c2 = cst[k] || 0, pl = i2 - c2, miss = !!missM[k];
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(monthLabel(k)) + '</div><div class="sub">Income ' + num(Math.round(i2)) + ' \u00b7 Cost ' + num(Math.round(c2)) + '</div></div><div class="' + (miss ? 'amt-out' : (pl >= 0 ? 'amt-in' : 'amt-out')) + '">' + (miss ? 'cost missing' : ((pl >= 0 ? '+' : '\u2212') + num(Math.round(Math.abs(pl))))) + '</div></div>' + (miss ? '<div class="sub" style="color:var(--yellow)">\u26a0\ufe0f Cost missing - profit not confirmed</div>' : '') + '</div>';
  }).join('') : '<div class="empty">No monthly data yet.</div>';

  var outEl = $('report-outstanding');
  if (outEl) {
    var pp = pendingPayments();
    outEl.innerHTML = pp.length ? pp.map(function (o) { return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(o.ref || 'Order') + ' \u00b7 ' + esc(o.customerName || '') + '</div><div class="sub">' + esc(o.product || '') + ' \u00b7 ' + fmtDate(o.date) + ' \u00b7 ' + orderPayStatus(o) + '</div></div><div class="amt-out">' + num(orderOutstanding(o)) + ' due</div></div></div>'; }).join('') : '<div class="empty">\u2705 No outstanding payments</div>';
  }
  var q = reportQuery.trim().toLowerCase();
  var groups = {};
  DB.customers.filter(function (c) { return !c.cancelled; }).forEach(function (c) {
    var k = c.service || 'Other';
    if (q) {
      var hay = (k + ' ' + (c.name || '') + ' ' + (c.whatsapp || '') + ' ' + (c.plan || '')).toLowerCase();
      if (hay.indexOf(q) === -1) return;
    }
    (groups[k] = groups[k] || []).push(c);
  });
  var gkeys = Object.keys(groups).sort();
  $('report-customers').innerHTML = gkeys.length ? gkeys.map(function (k) {
    var list = groups[k].slice().sort(function (a, b) { return String(a.end || '').localeCompare(String(b.end || '')); });
    var gTot = list.reduce(function (a, c) { return a + (parseFloat(c.amount) || 0); }, 0);
    var gMo = list.reduce(function (a, c) { return a + (parseFloat(c.amount) || 0) / planMonths(c.plan); }, 0);
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(k) + '</div><div class="sub">' + list.length + ' customer' + (list.length > 1 ? 's' : '') + ' \u00b7 ' + num(gTot) + ' \u00b7 ' + num(Math.round(gMo * 100) / 100) + '/month</div></div></div>' +
      list.map(function (c) {
        var dl = daysLeft(c.end);
        var mo = (parseFloat(c.amount) || 0) / planMonths(c.plan);
        var sts = customerStreams(c.id, P);
        var rev = 0, cost = 0, miss = false;
        if (sts.length) {
          sts.forEach(function (st) { rev += st.amount; if (st.missing) miss = true; else cost += st.cost; });
        } else {
          rev = parseFloat(c.amount) || 0;
          var ac = allocatedCost(c);
          if (ac === null) miss = rev > 0; else cost = ac;
        }
        var prof = rev - cost;
        return '<div class="sub rpt-line">' + esc(c.name || '\u2014') + (c.plan ? ' \u00b7 ' + esc(c.plan) : '') + (c.whatsapp ? ' \u00b7 ' + esc(c.whatsapp) : '') + ' \u00b7 till ' + fmtDate(c.end) + (dl !== null ? ' (' + (dl < 0 ? 'expired' : dl + 'd left') + ')' : '') + ' \u00b7 \u2248 ' + num(Math.round(mo * 100) / 100) + '/mo \u2014 <b>' + num(c.amount) + '</b>' + (miss ? ' \u00b7 <span style="color:var(--yellow)">cost missing - profit not confirmed</span>' : ' \u00b7 profit <b>' + num(Math.round(prof)) + '</b>') + '</div>';
      }).join('') + '</div>';
  }).join('') : '<div class="empty">No customers match.</div>';
}
$('report-period').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  reportPeriod = b.getAttribute('data-p');
  $('report-period').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
  renderReports();
});
$('search-report').addEventListener('input', function (e) { reportQuery = e.target.value; renderReports(); });

var custFilter = 'all';
$('cust-filter').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  custFilter = b.getAttribute('data-f');
  $('cust-filter').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
  renderCustomers();
});

function renderMoney() {
  var sT = sumWhere(DB.sales, function (s) { return inToday(s.date); });
  var sW = sumWhere(DB.sales, function (s) { return inWeek(s.date); });
  var sM = sumWhere(DB.sales, function (s) { return inMonth(s.date); });
  var xT = sumWhere(DB.spends, function (s) { return inToday(s.date); });
  var xM = sumWhere(DB.spends, function (s) { return inMonth(s.date); });
  var stats = [
    { n: num(sT), l: 'Sales Today', c: 'green' },
    { n: num(sW), l: 'Sales This Week', c: 'green' },
    { n: num(sM), l: 'Sales This Month', c: 'green' },
    { n: num(xT), l: 'Spends Today', c: 'red' },
    { n: num(xM), l: 'Spends This Month', c: 'red' },
    { n: num(sM - xM), l: 'Profit This Month', c: sM - xM >= 0 ? 'green' : 'red' }
  ];
  $('money-stats').innerHTML = stats.map(function (s) { return '<div class="stat"><div class="num ' + s.c + '">' + s.n + '</div><div class="lbl">' + s.l + '</div></div>'; }).join('');

  var sales = DB.sales.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
  $('sales-list').innerHTML = sales.length ? sales.map(function (s) {
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(s.product) + '</div><div class="sub">' + esc(s.customer || '') + (s.plan ? ' · ' + esc(s.plan) : '') + ' · ' + fmtDate(s.date) + (s.payment ? ' · ' + esc(s.payment) : '') + '</div></div><div class="amt-in">+' + num(s.amount) + '</div></div>' +
      '<div class="actions"><button class="mini-btn" data-edit="sale:' + s.id + '">✏️ Edit</button><button class="mini-btn del" data-del="sale:' + s.id + '">Delete</button></div></div>';
  }).join('') : '<div class="empty">No sales yet.</div>';

  var spends = DB.spends.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
  $('spends-list').innerHTML = spends.length ? spends.map(function (s) {
    var spA = (s.accountId || s.autoFrom) ? acctById(s.accountId || s.autoFrom) : null;
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(s.item) + '</div><div class="sub">' + esc(s.category || '') + (s.supplier ? ' · ' + esc(s.supplier) : '') + ' · ' + fmtDate(s.date) + (spA ? ' · 🔑 ' + esc(spA.login) : '') + (s.payStatus ? ' · ' + esc(s.payStatus) : '') + '</div></div><div class="amt-out">−' + num(s.amount) + '</div></div>' +
      '<div class="actions"><button class="mini-btn" data-edit="spend:' + s.id + '">✏️ Edit</button><button class="mini-btn del" data-del="spend:' + s.id + '">Delete</button></div></div>';
  }).join('') : '<div class="empty">No spends yet.</div>';

  var byProd = {};
  DB.sales.filter(function (s) { return inMonth(s.date); }).forEach(function (s) {
    var k = s.product || 'Other'; byProd[k] = byProd[k] || { sales: 0, spends: 0 }; byProd[k].sales += parseFloat(s.amount) || 0;
  });
  DB.spends.filter(function (s) { return inMonth(s.date); }).forEach(function (s) {
    var k = s.product || 'Other spends'; byProd[k] = byProd[k] || { sales: 0, spends: 0 }; byProd[k].spends += parseFloat(s.amount) || 0;
  });
  var fa = $('finance-accounts');
  if (fa) {
    fa.innerHTML = DB.accounts.length ? DB.accounts.map(function (a) { var ap = accountProfit(a); return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(a.service) + ' — ' + esc(a.login) + '</div><div class="sub">Revenue ' + num(ap.revenue) + ' · Cost ' + (ap.missing ? 'MISSING' : num(ap.cost)) + ' · ' + ap.assigned + ' customers</div></div><div class="' + (ap.profit >= 0 ? 'amt-in' : 'amt-out') + '">' + (ap.missing ? 'est. ' : '') + num(ap.profit) + '</div></div></div>'; }).join('') : '<div class="empty">No accounts yet.</div>';
    var fp = $('finance-pending');
    if (fp) { var ppl = pendingPayments(); fp.innerHTML = ppl.length ? ppl.map(function (o) { return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(o.ref || '') + ' · ' + esc(o.customerName || '') + '</div><div class="sub">' + esc(o.product || '') + ' · ' + orderPayStatus(o) + '</div></div><div class="amt-out">' + num(orderOutstanding(o)) + ' due</div></div><div class="actions"><button class="mini-btn" data-orderpay="' + o.id + '">💵 Record Payment</button></div></div>'; }).join('') : '<div class="empty">✅ No pending payments</div>'; }
    var fm = $('finance-missing');
    if (fm) { var miss = DB.accounts.filter(accountCostMissing); fm.innerHTML = miss.length ? miss.map(function (a) { return '<div class="card left-red"><div class="svc">⚠ ' + esc(a.service) + ' — ' + esc(a.login) + '</div><div class="sub">No purchase cost recorded — profit for this account is estimated only. Edit the account and add its cost.</div><div class="actions"><button class="mini-btn" data-edit="account:' + a.id + '">✏️ Add Cost</button></div></div>'; }).join('') : '<div class="empty">✅ All accounts have a purchase cost</div>'; }
  }
  var keys = Object.keys(byProd);
  $('profit-list').innerHTML = keys.length ? keys.map(function (k) {
    var p = byProd[k].sales - byProd[k].spends;
    return '<div class="card"><div class="money-row"><div><div class="svc">' + esc(k) + '</div><div class="sub">Sales ' + num(byProd[k].sales) + ' · Spends ' + num(byProd[k].spends) + '</div></div><div class="' + (p >= 0 ? 'amt-in' : 'amt-out') + '">' + num(p) + '</div></div></div>';
  }).join('') : '<div class="empty">No money activity this month yet.</div>';
}


/* ================= free-slot totals (used by Phase 1 Home) ================= */
function freeProfiles(match) {
  return DB.accounts.filter(function (a) { return (a.service || '').toLowerCase().indexOf(match) >= 0; }).reduce(function (t, a) { return t + Math.max(0, (parseInt(a.slots, 10) || 0) - profilesOf(a.id).length); }, 0);
}
/* ================= v15: ORDERS ================= */
var orderFilter = 'today';
function renderOrders() {
  var el = $('orders-list'); if (!el) return;
  var list = DB.orders.slice().sort(function (a, b) { return String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')); }).filter(function (o) {
    if (orderFilter === 'today') return inToday(o.date);
    if (orderFilter === 'week') return inWeek(o.date);
    if (orderFilter === 'month') return inMonth(o.date);
    return true;
  });
  var tRev = DB.orders.filter(function (o) { return inToday(o.date) && o.status !== 'Cancelled'; }).reduce(function (t, o) { return t + (parseFloat(o.amount) || 0); }, 0);
  var ost = $('orders-stats');
  if (ost) ost.innerHTML = [
    { n: String(DB.orders.filter(function (o) { return inToday(o.date); }).length), l: 'Orders Today', c: '' },
    { n: num(tRev), l: 'Order Value Today', c: 'green' },
    { n: num(pendingPaymentsTotal()), l: 'Pending Payments', c: 'yellow' }
  ].map(function (x) { return '<div class="stat"><div class="num ' + x.c + '">' + x.n + '</div><div class="lbl">' + x.l + '</div></div>'; }).join('');
  if (!list.length) { el.innerHTML = '<div class="empty">No orders in this period.<br>Tap + Add Order when a customer orders — even before you assign an account.</div>'; return; }
  el.innerHTML = list.map(function (o) {
    var ps = orderPayStatus(o), out = orderOutstanding(o);
    var acct = o.accountId ? acctById(o.accountId) : null;
    return '<div class="card"><div class="top"><div><div class="svc">' + esc(o.ref || 'Order') + ' · ' + esc(o.customerName || '—') + '</div><div class="sub">' + esc(o.product || '') + (o.plan ? ' · ' + esc(o.plan) : '') + ' · ' + fmtDate(o.date) + (o.time ? ' ' + esc(o.time) : '') + '</div></div><span class="badge ' + (o.status === 'Completed' ? 'ok' : o.status === 'Cancelled' ? 'exp' : 'warn') + '">' + esc(o.status || 'Pending') + '</span></div>' +
      '<div class="meta">' + (o.whatsapp ? 'WhatsApp: <b>' + esc(o.whatsapp) + '</b><br>' : '') +
      'Price: <b>' + num(o.amount) + '</b>' + (parseFloat(o.cost) > 0 ? ' · Cost: <b>' + num(o.cost) + '</b> · Profit: <b>' + num((parseFloat(o.amount) || 0) - (parseFloat(o.cost) || 0)) + '</b>' : ' · Cost: <b style="color:var(--yellow)">not set</b>') + '<br>' +
      'Payment: <b>' + ps + '</b>' + (out > 0 ? ' · <b style="color:var(--orange)">' + num(out) + ' due</b>' : '') + '<br>' +
      (acct ? 'Account: <b>' + esc(acct.service + ' — ' + acct.login) + '</b>' + (o.profile ? ' · Profile: <b>' + esc(o.profile) + '</b>' : '') + '<br>' : 'Account: <b>Not assigned yet</b><br>') +
      (o.expiry ? 'Customer expiry: <b>' + fmtDate(o.expiry) + '</b>' : '') + (o.notes ? '<br>📝 ' + esc(o.notes) : '') + '</div>' +
      '<div class="actions">' + (out > 0 && o.status !== 'Cancelled' ? '<button class="mini-btn" data-orderpay="' + o.id + '">💵 Payment</button>' : '') +
      (o.status !== 'Completed' && o.status !== 'Cancelled' ? '<button class="mini-btn ext" data-ordercomplete="' + o.id + '">✅ Assign & Complete</button>' : '') +
      '<button class="mini-btn" data-edit="order:' + o.id + '">✏️ Edit</button><button class="mini-btn del" data-del="order:' + o.id + '">Delete</button></div></div>';
  }).join('');
}

/* ================= v15: RENEWAL CENTER ================= */
function renewalCard(c) {
  var dl = daysLeft(c.end);
  var msg = renewalMsg(c);
  var wa = c.whatsapp ? '<a class="mini-btn wa" style="text-decoration:none;color:#fff" href="https://wa.me/' + waNum(c.whatsapp) + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">💬 WhatsApp</a>' : '';
  return '<div class="card ' + leftClass(dl) + '"><div class="top"><div><div class="svc">' + esc(c.name) + '</div><div class="sub">' + esc(c.service) + (c.plan ? ' · ' + esc(c.plan) : '') + (c.whatsapp ? ' · ' + esc(c.whatsapp) : '') + '</div></div>' + badge(dl) + '</div>' +
    '<div class="cust-expiry ' + expiryClass(dl) + '">EXPIRY: ' + fmtDate(c.end) + (dl === null ? '' : dl < 0 ? ' · EXPIRED' : dl === 0 ? ' · TODAY' : ' · ' + dl + ' DAYS LEFT') + '</div>' +
    '<div class="meta">Last price: <b>' + num(c.amount) + '</b> · Suggested renewal: <b>' + num(c.amount) + '</b></div>' +
    '<div class="actions">' + wa + '<button class="mini-btn" data-copymsg="' + c.id + '">📋 Copy Message</button><button class="mini-btn ext" data-extend="' + c.id + '">🔄 Renew</button></div></div>';
}
function renderRenewals() {
  var el = $('renewals-list'); if (!el) return;
  var cs = DB.customers.filter(function (c) { return !c.cancelled; });
  function bucket(test) { return cs.filter(function (c) { var d = daysLeft(c.end); return d !== null && test(d); }).sort(function (a, b) { return daysLeft(a.end) - daysLeft(b.end); }); }
  var groups = [
    { t: '🔴 Expiring Today', list: bucket(function (d) { return d === 0; }) },
    { t: '🟠 Expiring Tomorrow', list: bucket(function (d) { return d === 1; }) },
    { t: '🟡 Within 3 Days', list: bucket(function (d) { return d >= 2 && d <= 3; }) },
    { t: '🟡 Within 7 Days', list: bucket(function (d) { return d >= 4 && d <= 7; }) },
    { t: '⚫ Already Expired', list: bucket(function (d) { return d < 0; }) }
  ];
  var any = groups.some(function (g) { return g.list.length; });
  el.innerHTML = any ? groups.map(function (g) { return g.list.length ? '<h3>' + g.t + ' (' + g.list.length + ')</h3>' + g.list.map(renewalCard).join('') : ''; }).join('') : '<div class="empty">✅ No renewals due in the next 7 days</div>';
}

/* ================= v15: CUSTOMER DETAIL ================= */
function openCustomerDetail(id) {
  var c = DB.customers.find(function (x) { return x.id === id; });
  if (!c) return;
  sheetKind = 'detail'; sheetId = id;
  $('sheet-title').textContent = c.name + ' — Details';
  var dl = daysLeft(c.end);
  var acct = c.accountId ? acctById(c.accountId) : null;
  var prof = customerProfit(c);
  function row(k, v) { return '<div class="drow"><span>' + k + '</span><b>' + v + '</b></div>'; }
  var rows = row('Product', esc(c.service)) + row('Plan', esc(c.plan || '—')) +
    row('Assigned Account', acct ? esc(acct.service + ' — ' + acct.login) : 'Not assigned') +
    row('Assigned Profile', esc(c.profile || '—')) +
    row('WhatsApp', esc(c.whatsapp || '—')) +
    row('Selling Price', num(c.amount)) +
    row('Allocated Cost', allocatedCost(c) === null ? 'Missing — profit estimated' : num(Math.round(allocatedCost(c)))) +
    row('Profit', prof === null ? 'Estimated (cost missing)' : num(Math.round(prof))) +
    row('Unpaid (orders)', num(custOutstanding(c))) +
    row('Start', fmtDate(c.start));
  var salesHist = DB.sales.filter(function (s) { return s.autoFrom === c.id || (s.autoFrom && String(s.autoFrom).indexOf(c.id + ':ext:') === 0) || (s.orderId && DB.orders.some(function (o) { return o.id === s.orderId && o.customerId === c.id; })); }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
  var hist = salesHist.length ? salesHist.map(function (s) { return '<div class="dprof-cust"><div><b>' + esc(s.product || '') + '</b><div class="sub">' + esc(s.plan || '') + ' · ' + fmtDate(s.date) + (s.payment ? ' · ' + esc(s.payment) : '') + '</div></div><b>' + num(s.amount) + '</b></div>'; }).join('') : '<div class="sub">No sales history linked yet.</div>';
  $('sheet-form').innerHTML = '<div class="cust-expiry ' + expiryClass(dl) + '" style="margin-bottom:10px">EXPIRY DATE: ' + fmtDate(c.end) + (dl === null ? '' : dl < 0 ? ' · EXPIRED' : ' · ' + dl + ' DAYS REMAINING') + '</div>' +
    '<div class="detail-box">' + rows + '</div><h3 class="dhead">Subscription & Payment History</h3>' + hist +
    '<div class="actions" style="margin-top:12px"><button type="button" class="mini-btn ext" id="cd-renew">🔄 Renew Subscription</button>' +
    (c.whatsapp ? '<button type="button" class="mini-btn" id="cd-copywa">📋 Copy WhatsApp</button><button type="button" class="mini-btn" id="cd-copymsg">📋 Copy Renewal Message</button>' : '') +
    '<button type="button" class="mini-btn" id="cd-edit">✏️ Edit / Change Account or Profile</button></div>';
  $('sheet-wrap').classList.remove('hidden');
  $('cd-renew').addEventListener('click', function () { openSheet('extend', c.id); });
  $('cd-edit').addEventListener('click', function () { openSheet('customer', c.id); });
  var cw = $('cd-copywa'); if (cw) cw.addEventListener('click', function () { copyText(c.whatsapp, 'WhatsApp number copied ✓'); });
  var cm = $('cd-copymsg'); if (cm) cm.addEventListener('click', function () { copyText(renewalMsg(c), 'Renewal message copied ✓'); });
}

function renderAll() { renderHome(); renderOrders(); renderAccounts(); renderEmails(); renderCustomers(); renderOthers(); renderMoney(); renderReports(); renderRenewals(); renderProducts(); }

/* ---------- global click: reveal / edit / delete ---------- */
document.addEventListener('click', function (e) {
  var rv = e.target.closest('[data-reveal]');
  if (rv) { var key = rv.getAttribute('data-reveal'); revealed[key] = !revealed[key]; renderAll(); return; }
  var ex = e.target.closest('[data-extend]');
  if (ex) { openSheet('extend', ex.getAttribute('data-extend')); return; }
  var cx = e.target.closest('[data-cancel]');
  if (cx) { cancelSubscription(cx.getAttribute('data-cancel')); return; }
  var ra = e.target.closest('[data-reactivate]');
  if (ra) { reactivateSubscription(ra.getAttribute('data-reactivate')); return; }
  var ed = e.target.closest('[data-edit]');
  if (ed) { var p1 = ed.getAttribute('data-edit').split(':'); openSheet(p1[0], p1[1]); return; }
  var del = e.target.closest('[data-del]');
  if (del) { var p2 = del.getAttribute('data-del').split(':'); deleteRecord(p2[0], p2[1]); return; }
  var cm2 = e.target.closest('[data-copymsg]');
  if (cm2) { var cc = DB.customers.find(function (x) { return x.id === cm2.getAttribute('data-copymsg'); }); if (cc) copyText(renewalMsg(cc), 'Renewal message copied ✓'); return; }
  var op = e.target.closest('[data-orderpay]');
  if (op) { openSheet('orderpay', op.getAttribute('data-orderpay')); return; }
  var oc = e.target.closest('[data-ordercomplete]');
  if (oc) { openSheet('ordercomplete', oc.getAttribute('data-ordercomplete')); return; }
  var cu = e.target.closest('[data-cust]');
  if (cu && !e.target.closest('button') && !e.target.closest('a')) { openCustomerDetail(cu.getAttribute('data-cust')); return; }
  var ac = e.target.closest('[data-acct]');
  if (ac && !e.target.closest('button')) { openAccountDetail(ac.getAttribute('data-acct')); return; }
  var pd = e.target.closest('[data-prod]');
  if (pd && !e.target.closest('button') && !e.target.closest('a')) { openProductDetail(pd.getAttribute('data-prod')); return; }
  var hf = e.target.closest('[data-hfilter]');
  if (hf) { var hk = hf.getAttribute('data-hfilter'); homeActionFilter = (homeActionFilter === hk) ? 'all' : hk; renderHome(); return; }
  var hu = e.target.closest('[data-hunpaid]');
  if (hu) {
    custFilter = 'unpaid';
    $('cust-filter').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-f') === 'unpaid'); });
    renderCustomers(); show('customers'); return;
  }
  var add = e.target.closest('[data-add]');
  if (add) { openSheet(add.getAttribute('data-add'), null); return; }
});
['search-accounts', 'search-emails', 'search-customers'].forEach(function (id) {
  $(id).addEventListener('input', renderAll);
});

function deleteRecord(kind, id) {
  var map = { account: 'accounts', email: 'emails', customer: 'customers', sale: 'sales', spend: 'spends', order: 'orders' };
  var arr = DB[map[kind]]; if (!arr) return;
  if (!confirm('Delete this record? This cannot be undone.')) return;
  DB[map[kind]] = arr.filter(function (x) { return x.id !== id; });
  if (kind === 'account') { /* keep auto spend as history */ }
  save(); renderAll(); toast('Deleted');
}

function cancelSubscription(id) {
  var c = getRec('customer', id); if (!c || !c.id) return;
  if (!confirm('Cancel ' + c.name + "'s subscription?\n\nThe profile slot will be freed for a new customer. The record and its sales history stay saved, and you can reactivate it anytime.")) return;
  DB.customers = DB.customers.map(function (x) { if (x.id === id) { x.cancelled = true; x.cancelledOn = todayStr(); } return x; });
  save(); renderAll(); toast('Subscription cancelled — slot freed');
}
function reactivateSubscription(id) {
  DB.customers = DB.customers.map(function (x) { if (x.id === id) { delete x.cancelled; delete x.cancelledOn; } return x; });
  save(); renderAll(); toast('Subscription reactivated');
}

/* ---------- form sheet ---------- */
var sheetKind = null, sheetId = null;
function fieldHtml(f) {
  var v = f.value == null ? '' : f.value;
  var req = f.required ? ' required' : '';
  var inner = '';
  if (f.type === 'select') {
    inner = '<select name="' + f.name + '"' + req + '>' + f.options.map(function (o) {
      var ov = typeof o === 'string' ? o : o.value;
      var ol = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>';
    }).join('') + '</select>';
  } else if (f.type === 'service') {
    inner = '<input name="' + f.name + '" list="dl-services" value="' + esc(v) + '" placeholder="e.g. Netflix 4K" autocomplete="off"' + req + '>';
  } else if (f.type === 'plan') {
    inner = '<input name="' + f.name + '" list="dl-plans" value="' + esc(v) + '" placeholder="e.g. 1 Month" autocomplete="off">';
  } else if (f.type === 'textarea') {
    inner = '<textarea name="' + f.name + '" rows="2">' + esc(v) + '</textarea>';
  } else {
    inner = '<input name="' + f.name + '" type="' + f.type + '" value="' + esc(v) + '"' + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + ' autocomplete="off"' + req + '>';
  }
  return '<div' + (f.half ? ' class="half"' : '') + '><label>' + esc(f.label) + '</label>' + inner + '</div>';
}
function formHtml(fields) {
  var out = '<datalist id="dl-services">' + SERVICES.map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join('') + '</datalist>' +
    '<datalist id="dl-plans">' + PLANS.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>';
  var i = 0;
  while (i < fields.length) {
    if (fields[i].half && fields[i + 1] && fields[i + 1].half) { out += '<div class="two">' + fieldHtml(fields[i]) + fieldHtml(fields[i + 1]) + '</div>'; i += 2; }
    else { out += fieldHtml(fields[i]); i += 1; }
  }
  out += '<button type="submit" class="save">Save</button>';
  if (sheetId && sheetKind !== 'extend' && sheetKind !== 'orderpay' && sheetKind !== 'ordercomplete') out += '<button type="button" class="del" id="sheet-delete">Delete this record</button>';
  return out;
}
function getRec(kind, id) {
  var map = { account: DB.accounts, email: DB.emails, customer: DB.customers, sale: DB.sales, spend: DB.spends, order: DB.orders };
  return (map[kind] || []).find(function (x) { return x.id === id; }) || {};
}
function openSheet(kind, id) {
  sheetKind = kind; sheetId = id;
  var r = id ? getRec(kind === 'extend' ? 'customer' : (kind === 'orderpay' || kind === 'ordercomplete') ? 'order' : kind, id) : {};
  var titles = { account: 'Account', email: 'Email', customer: 'Customer', sale: 'Sale', spend: 'Spend', extend: 'Subscription', order: 'Order', orderpay: 'Payment', ordercomplete: 'Assign & Complete' };
  $('sheet-title').textContent = kind === 'extend' ? 'Extend Subscription' : kind === 'orderpay' ? 'Record Payment' : kind === 'ordercomplete' ? 'Assign Account & Complete Order' : (id ? 'Edit ' : 'Add ') + titles[kind];
  var fields = [];
  if (kind === 'account') {
    fields = [
      { name: 'service', label: 'Service', type: 'service', value: r.service || 'Netflix 4K', required: true },
      { name: 'login', label: 'Login email / ID', type: 'text', value: r.login || '', required: true },
      { name: 'password', label: 'Password', type: 'text', value: r.password || '' },
      { name: 'profile', label: 'Profile / PIN (optional)', type: 'text', value: r.profile || '' },
      { name: 'purchase', label: 'Purchase date', type: 'date', value: r.purchase || todayStr(), half: true },
      { name: 'expiry', label: 'Expiry date', type: 'date', value: r.expiry || plusDays(todayStr(), 30), half: true },
      { name: 'cost', label: 'Cost (Rs)', type: 'number', value: r.cost != null ? r.cost : '', half: true },
      { name: 'slots', label: 'Total slots / profiles', type: 'number', value: r.slots != null ? r.slots : 4, half: true },
      { name: 'supplier', label: 'Supplier (bought from)', type: 'text', value: r.supplier || '' },
      { name: 'renewalCost', label: 'Renewal cost (Rs, optional)', type: 'number', value: r.renewalCost != null ? r.renewalCost : '' },
      { name: 'notes', label: 'Notes (optional)', type: 'textarea', value: r.notes || '' }
    ];
  } else if (kind === 'email') {
    fields = [
      { name: 'type', label: 'Type', type: 'select', options: ['Gmail', 'Outlook'], value: r.type || 'Gmail', half: true },
      { name: 'usedFor', label: 'Used for', type: 'select', options: USED_FOR, value: r.usedFor || 'OTP', half: true },
      { name: 'email', label: 'Email address', type: 'email', value: r.email || '', required: true },
      { name: 'password', label: 'Password', type: 'text', value: r.password || '' },
      { name: 'note', label: 'Note (optional)', type: 'textarea', value: r.note || '' }
    ];
  } else if (kind === 'customer') {
    var acctOpts = [{ value: '', label: '— No account linked —' }].concat(DB.accounts.map(function (a) { return { value: a.id, label: accountLabel(a) }; }));
    fields = [
      { name: 'name', label: 'Customer name', type: 'text', value: r.name || '', required: true },
      { name: 'whatsapp', label: 'WhatsApp number', type: 'tel', value: r.whatsapp || '', placeholder: '98XXXXXXXX' },
      { name: 'service', label: 'Service', type: 'service', value: r.service || 'Netflix 4K', required: true },
      { name: 'plan', label: 'Plan', type: 'plan', value: r.plan || '1 Month' },
      { name: 'accountId', label: 'Account given (from Accounts)', type: 'select', options: acctOpts, value: r.accountId || '' },
      { name: 'profile', label: 'Profile given (e.g. Profile 2 / PIN)', type: 'text', value: r.profile || '' },
      { name: 'start', label: 'Start date', type: 'date', value: r.start || todayStr(), half: true },
      { name: 'end', label: 'End date', type: 'date', value: r.end || plusDays(todayStr(), 30), half: true },
      { name: 'amount', label: 'Amount paid (Rs)', type: 'number', value: r.amount != null ? r.amount : 350, half: true },
      { name: 'payment', label: 'Payment', type: 'select', options: PAYMENTS, value: r.payment || 'eSewa', half: true }
    ];
  } else if (kind === 'extend') {
    var rate0 = (parseFloat(r.amount) || 0) / planMonths(r.plan);
    fields = [
      { name: 'months', label: 'Extend by', type: 'select', options: [{ value: '1', label: '1 Month' }, { value: '2', label: '2 Months' }, { value: '3', label: '3 Months' }, { value: '6', label: '6 Months' }, { value: '12', label: '12 Months' }], value: '1' },
      { name: 'amount', label: 'Amount received (Rs)', type: 'number', value: Math.round(rate0) || '', half: true },
      { name: 'payment', label: 'Payment', type: 'select', options: PAYMENTS, value: r.payment || 'eSewa', half: true }
    ];
  } else if (kind === 'order') {
    var oAcctOpts = [{ value: '', label: '— Assign later —' }].concat(DB.accounts.map(function (a) { return { value: a.id, label: accountLabel(a) + slotTag(a) }; }));
    fields = [
      { name: 'date', label: 'Order date', type: 'date', value: r.date || todayStr(), half: true },
      { name: 'time', label: 'Time', type: 'text', value: r.time || '', placeholder: 'e.g. 14:30', half: true },
      { name: 'customerName', label: 'Customer name', type: 'text', value: r.customerName || '', required: true },
      { name: 'whatsapp', label: 'WhatsApp number', type: 'tel', value: r.whatsapp || '', placeholder: '98XXXXXXXX' },
      { name: 'product', label: 'Product', type: 'service', value: r.product || 'Netflix 4K', required: true },
      { name: 'plan', label: 'Plan', type: 'plan', value: r.plan || '1 Month' },
      { name: 'amount', label: 'Selling price (Rs)', type: 'number', value: r.amount != null ? r.amount : 350, half: true },
      { name: 'cost', label: 'Purchase cost (Rs, optional)', type: 'number', value: r.cost != null ? r.cost : '', half: true },
      { name: 'paidAmount', label: 'Amount paid so far (Rs)', type: 'number', value: r.paidAmount != null ? r.paidAmount : '', half: true },
      { name: 'paymentMethod', label: 'Payment method', type: 'select', options: PAYMENTS, value: r.paymentMethod || 'eSewa', half: true },
      { name: 'status', label: 'Order status', type: 'select', options: ['Pending', 'Processing', 'Completed', 'Cancelled'], value: r.status || 'Pending' },
      { name: 'accountId', label: 'Assigned main account (optional — can assign later)', type: 'select', options: oAcctOpts, value: r.accountId || '' },
      { name: 'profile', label: 'Assigned profile (optional)', type: 'text', value: r.profile || '', placeholder: 'e.g. Profile 2' },
      { name: 'notes', label: 'Admin notes (optional)', type: 'textarea', value: r.notes || '' }
    ];
  } else if (kind === 'orderpay') {
    fields = [
      { name: 'addAmount', label: 'Payment received now (Rs)', type: 'number', value: orderOutstanding(r) || '', required: true },
      { name: 'paymentMethod', label: 'Payment method', type: 'select', options: PAYMENTS, value: r.paymentMethod || 'eSewa' }
    ];
  } else if (kind === 'ordercomplete') {
    var cAcctOpts = [{ value: '', label: '— No account —' }].concat(DB.accounts.map(function (a) { return { value: a.id, label: accountLabel(a) + slotTag(a) }; }));
    fields = [
      { name: 'accountId', label: 'Main account', type: 'select', options: cAcctOpts, value: r.accountId || '' },
      { name: 'profile', label: 'Profile', type: 'text', value: r.profile || '', placeholder: 'e.g. Profile 2' },
      { name: 'start', label: 'Subscription start date', type: 'date', value: r.date || todayStr() }
    ];
  } else if (kind === 'sale') {
    fields = [
      { name: 'date', label: 'Date', type: 'date', value: r.date || todayStr() },
      { name: 'customer', label: 'Customer name', type: 'text', value: r.customer || '' },
      { name: 'product', label: 'Product', type: 'service', value: r.product || 'Netflix 4K', required: true },
      { name: 'plan', label: 'Plan', type: 'plan', value: r.plan || '1 Month' },
      { name: 'amount', label: 'Amount (Rs)', type: 'number', value: r.amount != null ? r.amount : 350, half: true },
      { name: 'payment', label: 'Payment', type: 'select', options: PAYMENTS, value: r.payment || 'eSewa', half: true }
    ];
  } else if (kind === 'spend') {
    var spAcctOpts = [{ value: '', label: '— Not linked to an account —' }].concat(DB.accounts.map(function (a) { return { value: a.id, label: accountLabel(a) }; }));
    fields = [
      { name: 'date', label: 'Date', type: 'date', value: r.date || todayStr() },
      { name: 'item', label: 'What did you buy?', type: 'text', value: r.item || '', required: true, placeholder: 'e.g. Netflix account renewal' },
      { name: 'product', label: 'Product (for profit report)', type: 'service', value: r.product || '' },
      { name: 'accountId', label: 'Related main account (optional)', type: 'select', options: spAcctOpts, value: r.accountId || (r.autoFrom || '') },
      { name: 'supplier', label: 'Supplier / paid to', type: 'text', value: r.supplier || '' },
      { name: 'amount', label: 'Amount (Rs)', type: 'number', value: r.amount != null ? r.amount : '', half: true },
      { name: 'category', label: 'Category', type: 'select', options: SPEND_CATS, value: r.category || 'Account Purchase', half: true },
      { name: 'payStatus', label: 'Payment status', type: 'select', options: ['Paid', 'Unpaid', 'Partial'], value: r.payStatus || 'Paid', half: true }
    ];
  }
  $('sheet-form').innerHTML = formHtml(fields);
  // price prefill when service changes (only if amount untouched by user in this session)
  var form = $('sheet-form');
  var svcInput = form.querySelector('[name="service"],[name="product"]');
  var amtInput = form.querySelector('[name="amount"]');
  if (svcInput && amtInput && (kind === 'customer' || kind === 'sale')) {
    svcInput.addEventListener('change', function () {
      var s = SERVICES.find(function (x) { return x.name === svcInput.value; });
      if (s && s.price > 0) amtInput.value = s.price;
    });
  }
  if ((kind === 'orderpay' || kind === 'ordercomplete') && r && r.id) {
    var noteO = document.createElement('div');
    noteO.className = 'acct-note';
    noteO.textContent = (r.ref || 'Order') + ' · ' + (r.customerName || '') + ' · ' + (r.product || '') + ' — Price ' + num(r.amount) + ' · Paid ' + num(r.paidAmount || 0) + ' · Due ' + num(orderOutstanding(r)) + ' · Status ' + (r.status || 'Pending');
    $('sheet-form').insertBefore(noteO, $('sheet-form').firstChild);
  }
  if (kind === 'extend') {
    var custE = getRec('customer', id);
    var noteE = document.createElement('div');
    noteE.className = 'acct-note';
    form.insertBefore(noteE, form.firstChild);
    var mSel = form.querySelector('[name="months"]');
    var aInp = form.querySelector('[name="amount"]');
    var rateE = (parseFloat(custE.amount) || 0) / planMonths(custE.plan);
    var refreshExt = function () {
      var m = parseInt(mSel.value, 10) || 1;
      noteE.textContent = '👤 ' + custE.name + ' · ' + custE.service + ' — ends ' + fmtDate(custE.end) + ' → new end: ' + fmtDate(addMonths(extendBase(custE), m));
      aInp.value = Math.round(rateE * m) || '';
    };
    mSel.addEventListener('change', refreshExt);
    refreshExt();
  }
  if (kind === 'customer') {
    var acctSel = form.querySelector('[name="accountId"]');
    if (acctSel && svcInput) {
      var note = document.createElement('div');
      note.className = 'acct-note';
      acctSel.parentNode.appendChild(note);
      var refreshNote = function () {
        var a = DB.accounts.find(function (x) { return x.id === acctSel.value; });
        if (!a) { note.textContent = ''; note.className = 'acct-note'; return; }
        var total = parseInt(a.slots, 10) || 0, used = profilesOf(a.id).length, free = Math.max(0, total - used);
        note.textContent = !total ? '' : (free > 0 ? '✅ ' + free + ' of ' + total + ' profiles free on this account' : '🔴 This account is FULLY PACKED — no free profile');
        note.className = 'acct-note' + (total && free === 0 ? ' warn' : '');
      };
      var refreshAccts = function () {
        var chosen = svcInput.value, cur = acctSel.value;
        var opts = [{ value: '', label: '— No account linked —' }];
        DB.accounts.forEach(function (a) { if (svcMatch(a.service, chosen)) opts.push({ value: a.id, label: a.service + ' — ' + a.login + slotTag(a) }); });
        if (cur && !opts.some(function (o) { return o.value === cur; })) { var ca = DB.accounts.find(function (a) { return a.id === cur; }); if (ca) opts.push({ value: ca.id, label: ca.service + ' — ' + ca.login + slotTag(ca) }); }
        acctSel.innerHTML = opts.map(function (o) { return '<option value="' + esc(o.value) + '"' + (o.value === cur ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('');
        refreshNote();
      };
      acctSel.addEventListener('change', refreshNote);
      svcInput.addEventListener('change', refreshAccts);
      refreshAccts();
    }
  }
  var delBtn = $('sheet-delete');
  if (delBtn) delBtn.addEventListener('click', function () { closeSheet(); deleteRecord(sheetKind, sheetId); });
  $('sheet-wrap').classList.remove('hidden');
}
function closeSheet() { $('sheet-wrap').classList.add('hidden'); sheetKind = null; sheetId = null; }
$('sheet-close').addEventListener('click', closeSheet);
$('sheet-wrap').addEventListener('click', function (e) { if (e.target === $('sheet-wrap')) closeSheet(); });

$('sheet-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var fd = new FormData($('sheet-form'));
  function g(n) { var v = fd.get(n); return v == null ? '' : String(v).trim(); }
  function gn(n) { var v = parseFloat(g(n)); return isNaN(v) ? 0 : v; }
  var kind = sheetKind, id = sheetId;
  var doneMsg = 'Saved ✓';
  if (kind === 'account') {
    var recA = { id: id || uid(), service: g('service'), login: g('login'), password: g('password'), profile: g('profile'), purchase: g('purchase'), expiry: g('expiry'), cost: gn('cost'), supplier: g('supplier'), slots: parseInt(g('slots'), 10) || 0, renewalCost: gn('renewalCost'), notes: g('notes') };
    if (id) {
      DB.accounts = DB.accounts.map(function (x) { return x.id === id ? recA : x; });
      var sp = DB.spends.find(function (s) { return s.autoFrom === id; });
      if (sp && recA.cost > 0) { sp.amount = recA.cost; sp.date = recA.purchase || sp.date; sp.supplier = recA.supplier; }
    } else {
      DB.accounts.push(recA);
      if (recA.cost > 0) DB.spends.push({ id: uid(), date: recA.purchase || todayStr(), item: recA.service + ' account', product: recA.service, supplier: recA.supplier, amount: recA.cost, category: 'Account Purchase', autoFrom: recA.id });
    }
  } else if (kind === 'email') {
    var recE = { id: id || uid(), type: g('type'), usedFor: g('usedFor'), email: g('email'), password: g('password'), note: g('note') };
    if (id) DB.emails = DB.emails.map(function (x) { return x.id === id ? recE : x; }); else DB.emails.push(recE);
  } else if (kind === 'customer') {
    var recC = { id: id || uid(), name: g('name'), whatsapp: g('whatsapp'), service: g('service'), plan: g('plan'), accountId: g('accountId'), profile: g('profile'), start: g('start'), end: g('end'), amount: gn('amount'), payment: g('payment') };
    if (id) {
      var oldC = getRec('customer', id);
      if (oldC && oldC.cancelled) { recC.cancelled = true; recC.cancelledOn = oldC.cancelledOn; }
      DB.customers = DB.customers.map(function (x) { return x.id === id ? recC : x; });
      var sl = DB.sales.find(function (s) { return s.autoFrom === id; });
      if (sl) { sl.amount = recC.amount; sl.date = recC.start || sl.date; sl.customer = recC.name; sl.product = recC.service; sl.plan = recC.plan; sl.payment = recC.payment; }
    } else {
      DB.customers.push(recC);
      if (recC.amount > 0) DB.sales.push({ id: uid(), date: recC.start || todayStr(), customer: recC.name, product: recC.service, plan: recC.plan, amount: recC.amount, payment: recC.payment, autoFrom: recC.id });
    }
  } else if (kind === 'extend') {
    var custX = getRec('customer', id);
    if (custX && custX.id) {
      var monthsX = parseInt(g('months'), 10) || 1;
      var newEndX = addMonths(extendBase(custX), monthsX);
      DB.customers = DB.customers.map(function (x) { if (x.id === id) { x.end = newEndX; } return x; });
      var amtX = gn('amount');
      if (amtX > 0) DB.sales.push({ id: uid(), date: todayStr(), customer: custX.name, product: custX.service, plan: monthsX + (monthsX === 1 ? ' Month' : ' Months') + ' renewal', amount: amtX, payment: g('payment'), autoFrom: id + ':ext:' + uid() });
      doneMsg = 'Extended to ' + fmtDate(newEndX) + ' ✓';
    }
  } else if (kind === 'order') {
    var oldO = id ? getRec('order', id) : {};
    var recO = { id: id || uid(), ref: oldO.ref || orderRef(), createdAt: oldO.createdAt || new Date().toISOString(), date: g('date') || todayStr(), time: g('time'), customerName: g('customerName'), whatsapp: g('whatsapp'), product: g('product'), plan: g('plan'), amount: gn('amount'), cost: gn('cost'), paidAmount: gn('paidAmount'), paymentMethod: g('paymentMethod'), status: g('status') || 'Pending', accountId: g('accountId'), profile: g('profile'), notes: g('notes'), customerId: oldO.customerId || '', saleId: oldO.saleId || '', expiry: oldO.expiry || '' };
    if (id) DB.orders = DB.orders.map(function (x) { return x.id === id ? recO : x; }); else DB.orders.push(recO);
    if (recO.status === 'Completed' && !recO.saleId) { completeOrder(recO, recO.date); doneMsg = 'Order completed ✓ — customer & sale recorded once'; }
  } else if (kind === 'orderpay') {
    var oP = getRec('order', id);
    if (oP && oP.id) {
      DB.orders = DB.orders.map(function (x) { if (x.id === id) { x.paidAmount = (parseFloat(x.paidAmount) || 0) + gn('addAmount'); x.paymentMethod = g('paymentMethod'); } return x; });
      var oP2 = getRec('order', id);
      doneMsg = 'Payment recorded ✓ — ' + orderPayStatus(oP2) + (orderOutstanding(oP2) > 0 ? ', ' + num(orderOutstanding(oP2)) + ' still due' : '');
    }
  } else if (kind === 'ordercomplete') {
    var oC = getRec('order', id);
    if (oC && oC.id) {
      DB.orders = DB.orders.map(function (x) { if (x.id === id) { x.accountId = g('accountId'); x.profile = g('profile'); } return x; });
      completeOrder(getRec('order', id), g('start'));
      doneMsg = 'Order completed ✓ — expiry ' + fmtDate(getRec('order', id).expiry);
    }
  } else if (kind === 'sale') {
    var recS = { id: id || uid(), date: g('date'), customer: g('customer'), product: g('product'), plan: g('plan'), amount: gn('amount'), payment: g('payment') };
    if (id) { var old = getRec('sale', id); if (old.autoFrom) recS.autoFrom = old.autoFrom; DB.sales = DB.sales.map(function (x) { return x.id === id ? recS : x; }); }
    else DB.sales.push(recS);
  } else if (kind === 'spend') {
    var recX = { id: id || uid(), date: g('date'), item: g('item'), product: g('product'), supplier: g('supplier'), amount: gn('amount'), category: g('category'), accountId: g('accountId'), payStatus: g('payStatus') };
    if (id) { var oldX = getRec('spend', id); if (oldX.autoFrom) recX.autoFrom = oldX.autoFrom; DB.spends = DB.spends.map(function (x) { return x.id === id ? recX : x; }); }
    else DB.spends.push(recX);
  }
  save(); closeSheet(); renderAll(); toast(doneMsg);
});

/* ---------- cloud sync (Supabase) ---------- */
function setSyncStatus(msg) {
  var el = $('sync-status'); if (el) el.textContent = msg;
  var signed = !!cloudUser;
  var bSync = $('btn-sync-now'), bIn = $('btn-signin-settings'), bOut = $('btn-signout');
  if (bSync) bSync.classList.toggle('hidden', !signed);
  if (bOut) bOut.classList.toggle('hidden', !signed);
  if (bIn) bIn.classList.toggle('hidden', signed);
}
function cloudPayload() { var c = JSON.parse(JSON.stringify(DB)); delete c.pinHash; return c; }
function applyCloudData(d) {
  var pin = DB.pinHash;
  var b = blankData(); b.pinHash = pin;
  ['accounts', 'emails', 'customers', 'sales', 'spends', 'orders'].forEach(function (k) { if (Array.isArray(d && d[k])) b[k] = d[k]; });
  DB = b;
  localStorage.setItem(LS_KEY, JSON.stringify(DB));
  renderAll();
}
function pushCloud() {
  pushTimer = null;
  if (!sb || !cloudUser) return;
  sb.from('digi_data').upsert({ user_id: cloudUser.id, data: cloudPayload(), updated_at: new Date().toISOString() })
    .then(function (res) { setSyncStatus(res.error ? 'Sync error — will retry on next change.' : 'Signed in: ' + (cloudUser.email || '') + ' · Synced ✓'); })
    .catch(function () { setSyncStatus('Offline — changes saved on this phone, will sync later.'); });
}
function schedulePush() {
  if (!sb || !cloudUser) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushCloud, 900);
}
function pullCloud() {
  if (!sb || !cloudUser) return Promise.resolve(false);
  lastPullAt = Date.now();
  return sb.from('digi_data').select('data').eq('user_id', cloudUser.id).maybeSingle()
    .then(function (res) {
      if (res.error) { setSyncStatus('Sync error — showing this phone\u2019s data.'); return false; }
      if (!res.data) { pushCloud(); return false; } /* first sign-in: seed cloud with this phone's data */
      applyCloudData(res.data.data);
      setSyncStatus('Signed in: ' + (cloudUser.email || '') + ' · Synced ✓');
      return true;
    })
    .catch(function () { setSyncStatus('Offline — showing this phone\u2019s data.'); return false; });
}
function afterUnlock() {
  refreshSyncUIOnly();
  if (!sb) return;
  sb.auth.getSession().then(function (r) {
    var s = r.data && r.data.session;
    if (s && s.user) { cloudUser = s.user; setSyncStatus('Signed in: ' + (s.user.email || '') + ' · Syncing…'); pullCloud(); }
    else { setSyncStatus('Not signed in. Sign in to back up your records to your cloud database and let Muse add records for you directly.'); $('auth').classList.remove('hidden'); }
  }).catch(function () {});
}
function refreshSyncUIOnly() { setSyncStatus(cloudUser ? 'Signed in: ' + (cloudUser.email || '') : 'Not signed in. Sign in to back up your records to your cloud database and let Muse add records for you directly.'); }
function doAuth(signup) {
  if (!sb) { $('auth-msg').textContent = 'Cloud is not configured yet.'; return; }
  var email = $('auth-email').value.trim(), pw = $('auth-pass').value;
  if (!email || pw.length < 6) { $('auth-msg').textContent = 'Enter your email and a password of 6+ characters.'; return; }
  $('auth-msg').textContent = signup ? 'Creating your account…' : 'Signing in…';
  var p = signup ? sb.auth.signUp({ email: email, password: pw }) : sb.auth.signInWithPassword({ email: email, password: pw });
  p.then(function (r) {
    if (r.error) { $('auth-msg').textContent = r.error.message; return; }
    var user = r.data && (r.data.user || (r.data.session && r.data.session.user));
    if (user && r.data.session) {
      cloudUser = user;
      $('auth').classList.add('hidden');
      toast('Cloud sync on ✓');
      if (signup) { pushCloud(); setSyncStatus('Signed in: ' + email + ' · Synced ✓'); } else pullCloud();
    } else {
      $('auth-msg').textContent = 'Account created — please check your email, tap the confirm link, then Sign In here.';
    }
  }).catch(function () { $('auth-msg').textContent = 'Network error — try again.'; });
}
$('btn-signin').addEventListener('click', function () { doAuth(false); });
$('btn-signup').addEventListener('click', function () { doAuth(true); });
$('btn-auth-skip').addEventListener('click', function () { $('auth').classList.add('hidden'); toast('Phone-only for now — sign in anytime from Settings ⚙️'); });
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && sb && cloudUser && !pushTimer && Date.now() - lastPullAt > 30000) pullCloud();
});

/* ---------- settings ---------- */
$('btn-sync-now').addEventListener('click', function () { pullCloud().then(function () { toast('Synced ✓'); }); });
$('btn-signin-settings').addEventListener('click', function () { $('auth').classList.remove('hidden'); });
$('btn-signout').addEventListener('click', function () {
  if (!sb) return;
  sb.auth.signOut().then(function () { cloudUser = null; setSyncStatus('Signed out — your records stay on this phone.'); toast('Signed out'); });
});
$('btn-changepin').addEventListener('click', function () {
  pinStage = 'chg-verify'; pinBuf = ''; pinFirst = '';
  pinMsg('Enter your CURRENT PIN');
  drawDots();
  $('lock').classList.remove('hidden');
});
$('btn-export').addEventListener('click', function () {
  var blob = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'digi-manager-backup-' + todayStr() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast('Backup downloaded ✓');
});
$('file-import').addEventListener('change', function (e) {
  var file = e.target.files[0]; if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var d = JSON.parse(reader.result);
      if (!d || typeof d !== 'object') throw new Error('bad');
      if (!confirm('Import this backup? It will REPLACE all current data on this phone.')) return;
      var b = blankData();
      b.pinHash = d.pinHash || DB.pinHash;
      ['accounts', 'emails', 'customers', 'sales', 'spends', 'orders'].forEach(function (k) { if (Array.isArray(d[k])) b[k] = d[k]; });
      DB = b; save(); renderAll(); toast('Backup imported ✓');
    } catch (err) { alert('That file is not a valid Digi Manager backup.'); }
    e.target.value = '';
  };
  reader.readAsText(file);
});
$('btn-erase').addEventListener('click', function () {
  if (!confirm('Erase ALL data and PIN from this phone?')) return;
  if (!confirm('Really erase everything? Export a backup first if unsure.')) return;
  localStorage.removeItem(LS_KEY);
  location.reload();
});

var ofEl = $('order-filter');
if (ofEl) ofEl.addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  orderFilter = b.getAttribute('data-p');
  ofEl.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
  renderOrders();
});
['report-from', 'report-to'].forEach(function (rid) {
  var inp = $(rid);
  if (inp) inp.addEventListener('change', function () {
    reportFrom = $('report-from').value || ''; reportTo = $('report-to').value || '';
    if (reportPeriod === 'custom') renderReports();
  });
});
var rpEl = $('report-period');
if (rpEl) rpEl.addEventListener('click', function () {
  var cw = $('report-custom-wrap'); if (cw) cw.classList.toggle('hidden', reportPeriod !== 'custom');
});

/* ---------- theme (device-local preference) ---------- */
function applyTheme() {
  var t = 'dark';
  try { t = localStorage.getItem('digiManagerTheme') || 'dark'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', t);
  var b = $('btn-theme'); if (b) b.textContent = t === 'light' ? '🌙 Switch to Dark Theme' : '☀️ Switch to Light Theme';
}
var themeBtn = $('btn-theme');
if (themeBtn) themeBtn.addEventListener('click', function () {
  var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('digiManagerTheme', cur); } catch (e) {}
  applyTheme(); toast(cur === 'light' ? 'Light theme on' : 'Dark theme on');
});
applyTheme();

/* ---------- boot ---------- */
initLock();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
