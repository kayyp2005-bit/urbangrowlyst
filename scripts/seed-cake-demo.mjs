// Seeds a self-contained demo workspace for a cake shop ("Sugar & Crumb Cake Studio").
// Run from the UrbanGrowlyst repo root:  node scripts/seed-cake-demo.mjs
// Safe to re-run: it removes the previous demo users/workspace first.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

function loadEnv() {
  const env = {}
  const raw = fs.readFileSync(path.join(root, '.env.local'), 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m) env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '')
  }
  return env
}

const env = loadEnv()
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const DEMO = {
  workspace: 'Sugar & Crumb Cake Studio',
  ownerEmail: 'owner@sugarandcrumb.demo',
  ownerPassword: 'CakeDemo2026!',
  currency: 'INR',
  replyTargetMinutes: 15,
  timeZone: 'Asia/Kolkata',
}
const STAFF = [
  { key: 'meera', email: DEMO.ownerEmail, name: 'Meera Kapoor', role: 'owner', password: DEMO.ownerPassword },
  { key: 'rohan', email: 'rohan@sugarandcrumb.demo', name: 'Rohan Deshmukh', role: 'agent', password: 'StaffDemo2026!' },
  { key: 'ananya', email: 'ananya@sugarandcrumb.demo', name: 'Ananya Iyer', role: 'agent', password: 'StaffDemo2026!' },
]

const NOW = new Date()
const min = 60_000
const ago = (minutes) => new Date(NOW.getTime() - minutes * min)
const at = (daysAgo, hour, minute = 0) => {
  const d = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), hour, minute, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d
}
const iso = (d) => new Date(d).toISOString()

function check(label, { error }) {
  if (error) throw new Error(`${label}: ${error.message}`)
}

async function resetDemo() {
  const emails = new Set(STAFF.map((s) => s.email.toLowerCase()))
  const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 })
  check('listUsers', { error })
  const demoUsers = data.users.filter((u) => emails.has((u.email || '').toLowerCase()))
  for (const u of demoUsers) {
    const { data: owned } = await db.from('accounts').select('id').eq('owner_user_id', u.id)
    for (const a of owned || []) {
      const { error: e } = await db.from('accounts').delete().eq('id', a.id)
      check('delete account', { error: e })
    }
  }
  for (const u of demoUsers) {
    const { error: e } = await db.auth.admin.deleteUser(u.id)
    if (e) console.warn(`deleteUser ${u.email}: ${e.message}`)
  }
  return demoUsers.length
}

async function createStaff(s) {
  const { data, error } = await db.auth.admin.createUser({
    email: s.email,
    password: s.password,
    email_confirm: true,
    user_metadata: { full_name: s.name },
  })
  check(`createUser ${s.email}`, { error })
  return data.user
}

async function ensureWorkspace() {
  const removed = await resetDemo()
  const users = {}
  for (const s of STAFF) users[s.key] = await createStaff(s)
  const ownerId = users.meera.id

  const { data: profiles, error: pe } = await db
    .from('profiles')
    .select('id, user_id, full_name, account_id, account_role')
    .in('user_id', Object.values(users).map((u) => u.id))
  check('profiles', { error: pe })

  const ownerProfile = profiles.find((p) => p.user_id === ownerId)
  const accountId = ownerProfile.account_id

  // Move staff profiles into the cake-shop workspace and clean up their personal workspaces.
  for (const s of STAFF.filter((x) => x.key !== 'meera')) {
    const u = users[s.key]
    const p = profiles.find((x) => x.user_id === u.id)
    if (p.account_id === accountId) continue
    const oldAccountId = p.account_id
    const { error: ue } = await db
      .from('profiles')
      .update({ account_id: accountId, account_role: s.role, full_name: s.name })
      .eq('user_id', u.id)
    check(`move profile ${s.key}`, { error: ue })
    const { error: ae } = await db.from('accounts').delete().eq('id', oldAccountId)
    check(`delete orphan account ${s.key}`, { error: ae })
  }

  const { error: accErr } = await db
    .from('accounts')
    .update({
      name: DEMO.workspace,
      default_currency: DEMO.currency,
      reply_target_minutes: DEMO.replyTargetMinutes,
    })
    .eq('id', accountId)
  check('rename account', { error: accErr })

  const { data: members, error: me } = await db
    .from('profiles')
    .select('id, user_id, full_name, email, account_role')
    .eq('account_id', accountId)
  check('members', { error: me })
  const membersByKey = {}
  for (const s of STAFF) {
    const m = members.find((x) => x.user_id === users[s.key].id)
    membersByKey[s.key] = { ...m, userKey: s.key }
  }
  // Re-seed presence: owner + Ananya online, Rohan away.
  const { error: presErr } = await db.from('member_presence').upsert([
    { user_id: users.meera.id, account_id: accountId, status: 'online', last_seen_at: iso(NOW) },
    { user_id: users.ananya.id, account_id: accountId, status: 'online', last_seen_at: iso(ago(0.3)) },
    { user_id: users.rohan.id, account_id: accountId, status: 'away', last_seen_at: iso(ago(3)) },
  ])
  check('presence', { error: presErr })

  return { removed, accountId, users, members: membersByKey, ownerId }
}

const TAGS = [
  ['Birthday Cake', '#ec4899'],
  ['Wedding Cake', '#8b5cf6'],
  ['Anniversary', '#f97316'],
  ['Corporate Order', '#0ea5e9'],
  ['Repeat Customer', '#22c55e'],
  ['Custom Theme', '#f59e0b'],
  ['Eggless', '#14b8a6'],
  ['Christmas', '#ef4444'],
  ['New Year', '#6366f1'],
  ['Cupcakes', '#d946ef'],
  ['New Lead', '#64748b'],
  ['Baby Shower', '#fb7185'],
]

const CUSTOM_FIELDS = ['Occasion', 'Flavour', 'Weight', 'Delivery Date', 'Eggless']

const TEMPLATES = [
  {
    name: 'order_confirmation',
    category: 'Utility',
    header_type: 'text',
    header_content: 'Order confirmed — Sugar & Crumb',
    body_text:
      'Hi {{1}}, your order *{{2}}* is confirmed for {{3}}. Total: ₹{{4}}. We will message you as soon as it is ready for pickup. Thank you for choosing Sugar & Crumb! 🎂',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Priya', 'Chocolate truffle cake', '24 Dec, 6 pm', '1,700'],
    status: 'APPROVED',
  },
  {
    name: 'advance_payment_reminder',
    category: 'Utility',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}, a gentle reminder for your cake order *{{2}}*. Please pay the ₹{{3}} advance by {{4}} to confirm your slot.',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Kunal', 'New Year chocolate truffle cake', '5,750', '22 Dec'],
    status: 'APPROVED',
  },
  {
    name: 'order_ready_for_pickup',
    category: 'Utility',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}, your *{{2}}* is ready for pickup! 🎂 We are open 10 am–9 pm today — just share your name at the counter.',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Pooja', 'Spider-Man theme cake'],
    status: 'APPROVED',
  },
  {
    name: 'christmas_plum_cake_offer',
    category: 'Marketing',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}! 🎄 Our traditional Christmas plum cakes are back — 1 kg ₹1,100, 2 kg ₹2,200. Order by 22 Dec for pickup before Christmas Eve. Reply YES and we will reserve yours!',
    footer_text: 'Reply STOP to opt out',
    sample_values: ['Priya'],
    status: 'APPROVED',
  },
  {
    name: 'new_year_celebration_cakes',
    category: 'Marketing',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}! Ringing in the New Year? 🥂 Pre-order our Belgian chocolate truffle or red velvet celebration cakes for 31 Dec. Reply CAKE for flavours and prices.',
    footer_text: 'Reply STOP to opt out',
    sample_values: ['Kunal'],
    status: 'APPROVED',
  },
  {
    name: 'corporate_gifting_boxes',
    category: 'Marketing',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}, our corporate gifting boxes include plum cake, walnut brownies and a custom-branded card. Bulk pricing starts at 25 boxes with delivery across Pune. Reply BOXES for the full menu.',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Riya'],
    status: 'APPROVED',
  },
  {
    name: 'wedding_cake_tasting_invite',
    category: 'Marketing',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}, wedding season is here! 💍 Book a cake tasting box with four flavours for ₹500 (adjusted against your final order). Reply TASTING to pick a slot.',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Siddharth'],
    status: 'APPROVED',
  },
  {
    name: 'christmas_eve_pickup_reminder',
    category: 'Utility',
    header_type: null,
    header_content: null,
    body_text:
      'Hi {{1}}, a quick reminder that your Christmas order *{{2}}* is ready for pickup today between 10 am and 8 pm. 🎄',
    footer_text: 'Sugar & Crumb Cake Studio',
    sample_values: ['Simran', '2 kg Christmas plum cake'],
    status: 'PENDING',
  },
]

async function seedMasters(ctx) {
  const { accountId, ownerId } = ctx

  const { data: tagsData, error: te } = await db
    .from('tags')
    .insert(TAGS.map(([name, color]) => ({ user_id: ownerId, account_id: accountId, name, color })))
    .select('id, name')
  check('tags', { error: te })
  ctx.tags = Object.fromEntries(tagsData.map((t) => [t.name, t.id]))

  const { data: fieldsData, error: fe } = await db
    .from('custom_fields')
    .insert(CUSTOM_FIELDS.map((field_name) => ({ user_id: ownerId, account_id: accountId, field_name, field_type: 'text' })))
    .select('id, field_name')
  check('custom_fields', { error: fe })
  ctx.fields = Object.fromEntries(fieldsData.map((f) => [f.field_name, f.id]))

  const { data: tplData, error: tple } = await db
    .from('message_templates')
    .insert(
      TEMPLATES.map((t, i) => ({
        user_id: ownerId,
        account_id: accountId,
        name: t.name,
        category: t.category,
        language: 'en_US',
        header_type: t.header_type,
        header_content: t.header_content,
        body_text: t.body_text,
        footer_text: t.footer_text,
        sample_values: t.sample_values,
        status: t.status,
        meta_template_id: t.status === 'APPROVED' ? `demo_tpl_${1001 + i}` : null,
        quality_score: t.status === 'APPROVED' ? 'GREEN' : null,
        last_submitted_at: t.status === 'APPROVED' ? iso(ago(60 * 24 * 20)) : iso(ago(60 * 16)),
        created_at: iso(ago(60 * 24 * 22)),
        updated_at: iso(ago(60 * 24 * 5)),
      }))
    )
    .select('id, name')
  check('templates', { error: tple })
  ctx.templates = Object.fromEntries(tplData.map((t) => [t.name, t.id]))

  const { data: pl, error: ple } = await db
    .from('pipelines')
    .insert({ user_id: ownerId, account_id: accountId, name: 'Custom Cake Orders', created_at: iso(ago(60 * 24 * 25)) })
    .select('id')
    .single()
  check('pipeline', { error: ple })
  ctx.pipelineId = pl.id

  const stages = [
    ['New Enquiry', 0, '#6366f1'],
    ['Quote Sent', 1, '#0ea5e9'],
    ['Design Done', 2, '#f59e0b'],
    ['In Progress', 3, '#8b5cf6'],
    ['Pickup Ready', 4, '#14b8a6'],
  ]
  const { data: stData, error: ste } = await db
    .from('pipeline_stages')
    .insert(
      stages.map(([name, position, color]) => ({
        pipeline_id: pl.id,
        name,
        position,
        color,
        created_at: iso(ago(60 * 24 * 25)),
      }))
    )
    .select('id, name')
  check('stages', { error: ste })
  ctx.stages = Object.fromEntries(stData.map((s) => [s.name, s.id]))
  console.log('seeded masters: tags, fields, templates, pipeline')
}

// ---------------------------------------------------------------------------
// Contacts + conversation threads
// ---------------------------------------------------------------------------
const PREFIXES = ['98', '99', '97', '96', '91', '94', '93', '88', '89', '70', '73', '76', '77', '81', '82', '83', '84', '86', '87']
function phoneFor(i) {
  const prefix = PREFIXES[i % PREFIXES.length]
  const suffix = String(10000000 + ((i * 7919 + 3571) % 90000000)).padStart(8, '0')
  return `+91${prefix}${suffix}`
}
function dateOnly(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
const inDays = (n) => {
  const d = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + n)
  return dateOnly(d)
}
const addHours = (d, h) => new Date(d.getTime() + h * 3600_000)

const CONTACTS = {}
let contactSeq = 0
function addContact(key, name, meta) {
  CONTACTS[key] = {
    key,
    name,
    phone: phoneFor(contactSeq++),
    occasion: meta.occasion || '',
    flavour: meta.flavour || '',
    weight: meta.weight || '',
    deliveryDate: meta.deliveryDate || '',
    eggless: meta.eggless || 'No',
    tags: meta.tags || [],
    company: meta.company || '',
    email: meta.email || '',
    note: meta.note || '',
    createdAt: meta.createdAt || null,
  }
}

// Current 7-day contacts
addContact('priya', 'Priya Sharma', { occasion: 'Birthday', flavour: 'Chocolate truffle (photo cake)', weight: '1 kg', deliveryDate: inDays(1), eggless: 'No', tags: ['Birthday Cake', 'Custom Theme', 'Repeat Customer'], note: "Daughter's name is Aarohi (turning 6). Wants a unicorn border on the photo cake, pickup around 6 pm." })
addContact('siddharth', 'Siddharth Malhotra', { occasion: 'Engagement', flavour: 'Two-tier — vanilla & chocolate', weight: '3 kg', deliveryDate: inDays(8), eggless: 'Yes', tags: ['Wedding Cake', 'Custom Theme', 'Eggless'], note: 'Engagement on 28 Dec. Booked tasting for Sunday 5 pm — wants eggless options in the box.' })
addContact('kavya', 'Kavya Nair', { occasion: 'Baby Shower', flavour: 'Eggless red velvet', weight: '24 cupcakes', deliveryDate: inDays(2), eggless: 'Yes', tags: ['Baby Shower', 'Cupcakes', 'Eggless'], note: 'Pastel blue frosting, pickup 22 Dec at 11 am.' })
addContact('riya', 'Riya Desai', { occasion: 'Corporate Gifting', flavour: 'Christmas plum cake hampers', weight: '40 boxes', deliveryDate: inDays(3), eggless: 'Yes', tags: ['Corporate Order', 'Christmas'], company: 'TechNova Solutions', email: 'riya.desai@technova.example', note: 'All 40 boxes eggless with company branding on the tag. Deliver to Baner office on 23 Dec. Quote to be sent.' })
addContact('aditi', 'Aditi Rao', { occasion: 'Birthday', flavour: 'Eggless chocolate — unicorn theme', weight: '1.5 kg', deliveryDate: inDays(2), eggless: 'Yes', tags: ['Birthday Cake', 'Custom Theme', 'Eggless'], note: "Niece's birthday on 22nd. Wants a name topper added." })
addContact('farhan', 'Farhan Khan', { occasion: 'Birthday', flavour: 'Butterscotch', weight: '1 kg', deliveryDate: inDays(4), eggless: 'No', tags: ['Birthday Cake'] })
addContact('kunal', 'Kunal Shah', { occasion: 'New Year', flavour: 'Belgian chocolate truffle', weight: '5 kg', deliveryDate: inDays(11), eggless: 'No', tags: ['New Year', 'Custom Theme', 'Repeat Customer'], note: "Topper: 'Cheers 2027'. 50% advance to confirm." })
addContact('sneha', 'Sneha Patil', { occasion: 'Anniversary', flavour: 'Eggless chocolate truffle', weight: '1 kg', deliveryDate: inDays(6), eggless: 'Yes', tags: ['Anniversary', 'Eggless', 'Repeat Customer'], note: "Plaque message: 'Happy 10th Anniversary, Ma & Papa'. Pickup 26th, 11 am." })
addContact('tanvi', 'Tanvi Joshi', { occasion: 'Farewell Party', flavour: 'Chocolate & red velvet', weight: '30 cupcakes', deliveryDate: inDays(-1), eggless: 'Yes', tags: ['Cupcakes', 'Corporate Order'], company: 'Brightline Media', email: 'tanvi@brightline.example', note: "Edible toppers: 'We'll miss you, Ankit!'. Pickup 19 Dec, 3 pm." })
addContact('rohit', 'Rohit Kulkarni', { occasion: 'Anniversary', flavour: 'Heart-shaped red velvet with fresh flowers', weight: '2 kg', deliveryDate: inDays(4), eggless: 'No', tags: ['Anniversary', 'Custom Theme', 'Repeat Customer'], note: "Gold lettering: 'Happy Anniversary, Neha & Rohit'. Pickup 24th." })
addContact('pooja', 'Pooja Agarwal', { occasion: 'Birthday', flavour: 'Eggless chocolate — Spider-Man theme', weight: '2 kg', deliveryDate: inDays(0), eggless: 'Yes', tags: ['Birthday Cake', 'Custom Theme', 'Eggless'], note: "Son Vivaan turns 7. Pickup 20th at 11 am. Advance ₹2,000." })
addContact('manish', 'Manish Tiwari', { occasion: 'Wedding Reception', flavour: '3-tier — Belgian chocolate & red velvet', weight: '7 kg (150 guests)', deliveryDate: inDays(7), eggless: 'No', tags: ['Wedding Cake', 'Custom Theme'], note: "Couple: Neha & Arjun. Acrylic topper + venue delivery on 27th, 5 pm." })
addContact('divya', 'Divya Menon', { occasion: 'Birthday', flavour: 'Flourless gluten-free chocolate', weight: '1.5 kg', deliveryDate: inDays(1), eggless: 'Yes', tags: ['Birthday Cake', 'Eggless'], note: "Mom's 60th birthday. Strictly gluten-free; fresh berries on top. Pickup 21st, 11:30 am." })
addContact('harshad', 'Harshad Pawar', { occasion: 'Corporate Gifting', flavour: 'Christmas boxes — plum cake & brownies', weight: '25 boxes', deliveryDate: inDays(2), eggless: 'No', tags: ['Corporate Order', 'Christmas'], company: 'Sahyadri Tech', email: 'harshad@sahyadritech.example', note: 'Logo to be printed on all 25 cards. Delivery 22nd evening. GST invoice required.' })
addContact('simran', 'Simran Kaur', { occasion: 'Christmas', flavour: 'Traditional plum cake', weight: '2 kg', deliveryDate: inDays(4), eggless: 'No', tags: ['Christmas', 'Repeat Customer'], note: 'Classic plum cake with nuts and rum-soaked fruits. Pickup 24th.' })
addContact('nikhil', 'Nikhil Joshi', { occasion: 'Graduation', flavour: 'Chocolate with red velvet layer', weight: '2 kg', deliveryDate: inDays(-1), eggless: 'No', tags: ['Custom Theme'], note: "Fondant graduation cap, scroll and 'Congrats, Riya!'. Pickup 19th, 2–4 pm." })
addContact('meenal', 'Meenal Gupta', { occasion: 'Bridal Shower', flavour: 'Floral buttercream — vanilla', weight: '3 kg', deliveryDate: inDays(0), eggless: 'No', tags: ['Custom Theme'], note: 'Budget ₹5,000. Quoted ₹8,500 for 3 kg floral, offered 1.5 kg for ₹4,800. Checking with group.' })
addContact('lalita', 'Lalita Raman', { occasion: '50th Anniversary', flavour: 'Gold-themed chocolate with edible gold leaf', weight: '2.5 kg', deliveryDate: inDays(3), eggless: 'No', tags: ['Anniversary', 'Custom Theme'], note: 'Golden jubilee on 23rd. Quoted ₹12,000; offered 1.5 kg for ₹7,500. Discussing with brother.' })

// Previous 7-day contacts
addContact('ishaan', 'Ishaan Kulkarni', { occasion: 'Birthday', flavour: 'Chocolate truffle', weight: '2 kg', deliveryDate: inDays(-8), eggless: 'No', tags: ['Birthday Cake'] })
addContact('tara', 'Tara Bhatt', { occasion: 'Anniversary', flavour: 'Heart-shaped red velvet with fresh flowers', weight: '2.5 kg', deliveryDate: inDays(-5), eggless: 'No', tags: ['Anniversary', 'Repeat Customer'] })
addContact('dev', 'Dev Patel', { occasion: 'Corporate Gifting', flavour: 'Christmas hampers — plum cake & brownies', weight: '15 hampers', deliveryDate: inDays(-2), eggless: 'No', tags: ['Corporate Order', 'Christmas'], company: 'Nexus Fintech', email: 'dev@nexusfintech.example', note: '5 of 15 hampers eggless. Deliver to Baner office by 11 am.' })
addContact('naina', 'Naina Sethi', { occasion: 'Christmas', flavour: 'Plum cake hampers', weight: '4 hampers', deliveryDate: inDays(3), eggless: 'No', tags: ['Christmas', 'Repeat Customer'], note: '2 regular + 2 eggless with gift cards. Delivery to Kothrud.' })
addContact('karan', 'Karan Bedi', { occasion: 'New Year', flavour: 'Assorted cupcakes — chocolate & red velvet', weight: '100 cupcakes', deliveryDate: inDays(11), eggless: 'No', tags: ['New Year', 'Cupcakes', 'Corporate Order'], company: 'Orbit Studios', email: 'karan@orbitstudios.example', note: "Edible logo toppers 'Orbit Studios'. Pickup 31st, 2 pm." })
addContact('zoya', 'Zoya Sheikh', { occasion: 'Birthday', flavour: 'Two-tier unicorn theme', weight: '3 kg', deliveryDate: inDays(-6), eggless: 'No', tags: ['Birthday Cake', 'Custom Theme'], note: 'Quoted ₹9,000 for 3 kg two-tier; offered single-tier 2 kg at ₹6,200. Went with another baker.' })
addContact('pranav', 'Pranav Joshi', { occasion: 'Corporate Gifting', flavour: 'Christmas hampers', weight: '30 hampers', deliveryDate: inDays(-2), eggless: 'No', tags: ['Corporate Order', 'Christmas'], company: 'Vardhman Retail', email: 'pranav@vardhmanretail.example', note: 'Budget ₹10,000; quoted ₹15,000 for 30 hampers. Did not proceed.' })
addContact('aarav', 'Aarav Mehta', { occasion: 'Engagement', flavour: 'Two-tier — pistachio rose & Belgian chocolate', weight: '4 kg', deliveryDate: inDays(6), eggless: 'No', tags: ['Wedding Cake', 'Custom Theme'], note: "Topper: 'Aarav & Nisha'. Delivery 26th." })
addContact('myra', 'Myra Pillai', { occasion: 'Baby Shower', flavour: 'Pastel buttercream — vanilla', weight: '2 kg', deliveryDate: inDays(0), eggless: 'No', tags: ['Baby Shower', 'Custom Theme'], note: "'Oh Baby' in gold with pastel flowers. Pickup 20th, 11 am." })
addContact('raghav', 'Raghav Sinha', { occasion: 'Anniversary', flavour: 'Edible photo cake — chocolate', weight: '1.5 kg + 30 cupcakes', deliveryDate: inDays(-2), eggless: 'No', tags: ['Anniversary', 'Birthday Cake'], note: 'Quoted ₹6,500 with 30 cupcakes; budget ₹5,000. Not proceeding.' })
addContact('kavita', 'Kavita Raman', { occasion: 'Anniversary', flavour: 'Classic red velvet', weight: '1.5 kg', deliveryDate: inDays(-3), eggless: 'No', tags: ['Anniversary', 'Repeat Customer'], note: 'Sent a lovely thank-you note after her anniversary cake. Existing customer — no new order.' })
addContact('sameer', 'Sameer Bhatia', { occasion: 'Corporate Order', flavour: 'Assorted cupcakes & brownies', weight: '12 boxes', deliveryDate: inDays(-4), eggless: 'No', tags: ['Corporate Order'], company: 'Brightpath Labs', email: 'sameer@brightpathlabs.example', note: 'Requested a GST invoice copy for reimbursement. Sent by email.' })

// Scenario pool for older history
const SCENARIOS = [
  { occasion: 'Birthday', flavour: 'Belgian chocolate truffle', weight: '1.5 kg', item: 'chocolate truffle birthday cake', price: 2850, tags: ['Birthday Cake'], serves: '12–15' },
  { occasion: 'Anniversary', flavour: 'Red velvet with cream cheese', weight: '2 kg', item: 'red velvet anniversary cake', price: 3800, tags: ['Anniversary', 'Repeat Customer'], serves: '16–20' },
  { occasion: 'Birthday', flavour: 'Vanilla with fresh fruit', weight: '2 kg', item: 'fresh fruit birthday cake', price: 3200, tags: ['Birthday Cake'], serves: '16–20' },
  { occasion: 'Corporate Order', flavour: 'Assorted cupcakes', weight: '60 pcs', item: 'office party cupcake box', price: 7200, tags: ['Corporate Order', 'Cupcakes'], serves: '30–40' },
  { occasion: 'Christmas', flavour: 'Traditional plum cake', weight: '2 kg', item: 'Christmas plum cake', price: 2200, tags: ['Christmas'], serves: '16–20' },
  { occasion: 'Baby Shower', flavour: 'Pastel buttercream', weight: '2 kg', item: 'baby shower floral cake', price: 4200, tags: ['Baby Shower', 'Custom Theme'], serves: '16–20' },
  { occasion: 'Birthday', flavour: 'Eggless chocolate', weight: '1 kg', item: 'eggless chocolate birthday cake', price: 1950, tags: ['Birthday Cake', 'Eggless'], serves: '8–10' },
  { occasion: 'Anniversary', flavour: 'Butterscotch crunch', weight: '1.5 kg', item: 'butterscotch anniversary cake', price: 2700, tags: ['Anniversary'], serves: '12–15' },
  { occasion: 'Corporate Gifting', flavour: 'Christmas plum cake & brownies', weight: '20 boxes', item: 'corporate gifting boxes', price: 16000, tags: ['Corporate Order', 'Christmas'], serves: '20 boxes' },
  { occasion: 'Engagement', flavour: 'Two-tier pistachio rose', weight: '3 kg', item: 'two-tier engagement cake', price: 14500, tags: ['Wedding Cake', 'Custom Theme'], serves: '40–50' },
  { occasion: 'Birthday', flavour: 'Chocolate photo cake', weight: '1.5 kg', item: 'edible photo cake', price: 3300, tags: ['Birthday Cake', 'Custom Theme'], serves: '12–15' },
  { occasion: 'Anniversary', flavour: 'Eggless chocolate truffle', weight: '1 kg', item: 'eggless anniversary cake', price: 2100, tags: ['Anniversary', 'Eggless'], serves: '8–10' },
]

const BATCH_C = [
  ['ritu', 'Ritu Malhotra', 0, true], ['suresh', 'Suresh Iyer', 1, true], ['anjali', 'Anjali Verma', 2, true],
  ['kabir', 'Kabir Khanna', 3, true], ['diya', 'Diya Reddy', 4, true], ['mohit_s', 'Mohit Saxena', 5, true],
  ['shreya', 'Shreya Ghosh', 6, true], ['vineet', 'Vineet Kapoor', 7, true], ['payal', 'Payal Mehta', 8, false],
  ['aakash', 'Aakash Gupta', 9, true], ['nandini', 'Nandini Rao', 10, true], ['omkar', 'Omkar Jadhav', 11, false],
]
const BATCH_D = [
  ['parth', 'Parth Mehta', 0, true], ['juhi', 'Juhi Bakshi', 2, true], ['nikita', 'Nikita Sinha', 4, true],
  ['varun', 'Varun Nanda', 6, true], ['ishani', 'Ishani Das', 7, true], ['rohan_b', 'Rohan Bhat', 8, false],
  ['trisha', 'Trisha Sen', 10, true], ['alok', 'Alok Verma', 11, false],
]
const BATCH_E = [
  ['aarti', 'Aarti Sawant', 0], ['bhavesh', 'Bhavesh Jain', 1], ['chitra', 'Chitra Nair', 2], ['dinesh', 'Dinesh Rawat', 3],
  ['ekta', 'Ekta Shah', 4], ['gaurav', 'Gaurav Bansal', 5], ['heena', 'Heena Qureshi', 6], ['imran', 'Imran Ali', 7],
  ['jaya', 'Jaya Krishnan', 8], ['kunal_a', 'Kunal Arora', 9], ['lavanya', 'Lavanya Iyer', 10], ['mohit_r', 'Mohit Rana', 11],
]
for (const [key, name, si, won] of BATCH_C) {
  const sc = SCENARIOS[si]
  addContact(key, name, { ...sc, eggless: sc.tags.includes('Eggless') ? 'Yes' : 'No', deliveryDate: inDays(-10), createdAt: null, note: won ? '' : `Quoted ₹${sc.price.toLocaleString('en-IN')}; did not proceed.` })
}
for (const [key, name, si, won] of BATCH_D) {
  const sc = SCENARIOS[si]
  addContact(key, name, { ...sc, eggless: sc.tags.includes('Eggless') ? 'Yes' : 'No', deliveryDate: inDays(-30), note: won ? '' : `Quoted ₹${sc.price.toLocaleString('en-IN')}; went with another bakery.` })
}
for (const [key, name, si] of BATCH_E) {
  const sc = SCENARIOS[si]
  addContact(key, name, { ...sc, eggless: sc.tags.includes('Eggless') ? 'Yes' : 'No', deliveryDate: inDays(-33) })
}

// Deal-only contacts + extra leads (no conversations)
addContact('ayesha', 'Ayesha Shaikh', { occasion: 'Birthday', flavour: 'Two-tier chocolate & rose — 50th birthday', weight: '4 kg', deliveryDate: inDays(7), eggless: 'No', tags: ['Birthday Cake', 'Custom Theme'], createdAt: ago(60 * 24 * 5), note: 'Golden & blush theme for mother’s 50th. Final design approved.' })
addContact('yash', 'Yash Thakur', { occasion: 'Birthday', flavour: 'Dinosaur theme — chocolate', weight: '2 kg', deliveryDate: inDays(4), eggless: 'No', tags: ['Birthday Cake', 'Custom Theme'], createdAt: ago(60 * 24 * 12), note: 'Waiting on final go-ahead for fondant dinosaur toppers.' })
addContact('nidhi', 'Nidhi Bhatia', { occasion: 'Corporate Gifting', flavour: 'Christmas fruit cake hampers', weight: '6 boxes', deliveryDate: inDays(5), eggless: 'No', tags: ['Corporate Order', 'Christmas'], createdAt: ago(60 * 24 * 3), note: '6 hampers for her studio team.' })
addContact('rakesh', 'Rakesh Sharma', { occasion: 'Christmas', flavour: 'Traditional plum cake', weight: '2 kg', deliveryDate: inDays(0), eggless: 'No', tags: ['Christmas', 'Repeat Customer'], createdAt: ago(60 * 24 * 6), note: 'Ready for pickup today. Paid in full.' })
addContact('ira', 'Ira Sen', { occasion: 'Birthday', flavour: 'Red velvet', weight: '1 kg', deliveryDate: inDays(0), eggless: 'No', tags: ['Birthday Cake'], createdAt: ago(60 * 24 * 5), note: 'Ready for pickup today after 12 pm.' })
addContact('ritika', 'Ritika Shah', { occasion: 'Wedding Cake', flavour: 'Tasting box follow-up', weight: '1 kg', deliveryDate: inDays(10), eggless: 'Yes', tags: ['Wedding Cake', 'New Lead', 'Eggless'], createdAt: ago(60 * 24 * 2), note: 'Enquired about a 3-tier wedding cake for February. Tasting box to be scheduled.' })
addContact('aditya', 'Aditya Nair', { occasion: 'Corporate Gifting', flavour: 'New Year corporate hampers', weight: '15 boxes', deliveryDate: inDays(12), eggless: 'No', tags: ['Corporate Order', 'New Year', 'New Lead'], createdAt: ago(60 * 24 * 3), company: 'Lumina Analytics', email: 'aditya@lumina.example', note: 'Referred by Karan Bedi (Orbit Studios).' })
addContact('sana', 'Sana Qureshi', { occasion: 'Birthday', flavour: 'Photo cake — vanilla', weight: '1 kg', deliveryDate: inDays(6), eggless: 'No', tags: ['Birthday Cake', 'New Lead'], createdAt: ago(60 * 24 * 4), note: 'Walk-in enquiry; shared menu on WhatsApp.' })

// Extra current-period customers (short resolved chats + deal-only orders)
addContact('sonia', 'Sonia Kaur', { occasion: 'Birthday', flavour: 'Eggless vanilla with fresh strawberries', weight: '1.5 kg', deliveryDate: inDays(0), eggless: 'Yes', tags: ['Birthday Cake', 'Eggless'], note: 'Pickup Sunday (20th) at 6 pm. Advance paid.' })
addContact('vivek', 'Vivek Menon', { occasion: 'Anniversary', flavour: 'Belgian chocolate truffle with gold drip & red roses', weight: '2 kg', deliveryDate: inDays(5), eggless: 'No', tags: ['Anniversary', 'Custom Theme', 'Repeat Customer'], note: 'Gold drip + fresh red roses. Pickup 25th, 7 pm.' })
addContact('preeti', 'Preeti Saxena', { occasion: 'Birthday', flavour: 'Eggless red velvet with photo', weight: '2 kg', deliveryDate: inDays(1), eggless: 'Yes', tags: ['Birthday Cake', 'Eggless'], note: 'Needed eggless red velvet with edible photo; evening slot was full. Did not proceed.' })
addContact('om_p', 'Om Prakash', { occasion: 'Birthday', flavour: 'Eggless photo cake', weight: '1 kg', deliveryDate: inDays(0), eggless: 'Yes', tags: ['Birthday Cake', 'New Lead', 'Eggless'], note: 'Wanted a same-day eggless photo cake; no slot available.' })
addContact('nitin', 'Nitin Kulkarni', { occasion: 'Birthday', flavour: 'Butterscotch cream cake', weight: '2 kg', deliveryDate: inDays(-1), eggless: 'No', tags: ['Birthday Cake'], createdAt: ago(60 * 24 * 3), note: 'Walk-in order, paid in full.' })
addContact('rekha', 'Rekha Nambiar', { occasion: 'Anniversary', flavour: 'Chocolate truffle with strawberry topping', weight: '1.5 kg', deliveryDate: inDays(-1), eggless: 'No', tags: ['Anniversary'], createdAt: ago(60 * 24 * 4) })
addContact('gaurav_b', 'Gaurav Bhandari', { occasion: 'Birthday', flavour: 'Red velvet with cream cheese', weight: '3 kg', deliveryDate: inDays(-2), eggless: 'No', tags: ['Birthday Cake'], createdAt: ago(60 * 24 * 4), note: 'Budget was ₹2,500; went with a smaller bakery order.' })
addContact('devika', 'Devika Rao', { occasion: 'Corporate Gifting', flavour: 'Christmas gifting boxes — plum cake & cookies', weight: '12 boxes', deliveryDate: inDays(4), eggless: 'No', tags: ['Corporate Order', 'Christmas'], company: 'Pinnacle Legal', email: 'devika@pinnaclelegal.example', createdAt: ago(60 * 24 * 14), note: 'Quote sent 9 days ago; waiting on partner approval for 12 boxes.' })
addContact('meher', 'Meher Contractor', { occasion: 'Corporate Order', flavour: 'Christmas plum cakes & walnut brownies', weight: '10 boxes', deliveryDate: inDays(2), eggless: 'No', tags: ['Corporate Order', 'Christmas'], company: 'Contractor & Co.', email: 'meher@contractorco.example', createdAt: ago(60 * 24 * 8), note: 'Ready for pickup on 22nd. Paid in full.' })

// Step helpers: gapSec is measured from the previous message in the thread.
const c = (gapSec, text) => ({ who: 'customer', gapSec, text })
const h = (actor, gapSec, text, extra = {}) => ({ who: 'agent', actor, gapSec, text, ...extra })
const ai = (gapSec, text) => ({ who: 'ai', gapSec, text })
const bot = (gapSec, text) => ({ who: 'bot', gapSec, text })

const THREADS = []
function thread(spec) {
  THREADS.push(spec)
  return spec
}

// ---- Current period: 8 open conversations (5 waiting in the reply queue) ----
thread({
  contactKey: 'priya', start: ago(38), status: 'open', agentKey: 'ananya', unread: 1,
  aiDisabled: true, handoffSummary: 'Customer wants a 1 kg chocolate photo cake with unicorn border for daughter Aarohi’s birthday tomorrow, pickup ~6 pm. Confirm slot and share quote.',
  steps: [
    c(0, 'Hi! Do you make photo cakes with a picture on top?'),
    ai(18, 'Hi! Yes, we make edible photo cakes in 1 kg (serves 8–10) for ₹1,450, with your photo printed on fondant. 🎂 Would you like vanilla, chocolate or red velvet?'),
    c(102, "Chocolate please. It's for my daughter Aarohi's 6th birthday tomorrow evening. Can I get it with a unicorn theme border?"),
    ai(20, "Lovely! A chocolate photo cake with a unicorn border is possible for tomorrow evening. I'll pass this to our cake team to confirm the slot and pickup time."),
    c(820, 'Perfect, thank you! Pickup around 6 pm.'),
  ],
})
thread({
  contactKey: 'siddharth', start: ago(28), status: 'open', agentKey: 'meera', unread: 1,
  steps: [
    c(0, "Hi, we're planning a two-tier engagement cake for 28 December. Do you offer cake tastings?"),
    h('meera', 150, 'Hi Siddharth! Yes, we do tasting boxes with 4 flavours for ₹500, adjusted against your final order. Congratulations on the engagement! 💍'),
    c(870, 'That sounds great. Can we come for a tasting this Sunday around 5 pm? Also need eggless options.'),
    h('meera', 96, "Sunday 5 pm works! I'll keep a box ready with eggless chocolate, red velvet, butterscotch and pistachio."),
    c(24, 'Perfect. Could you share the per-tier pricing for around 30 guests?'),
  ],
})
thread({
  contactKey: 'kavya', start: ago(14), status: 'open', agentKey: null, unread: 1,
  steps: [
    c(0, 'Hi! Do you have eggless red velvet cupcakes for a baby shower on Tuesday? Need 24.'),
    bot(8, 'Hi Kavya! Thanks for messaging Sugar & Crumb Cake Studio 🎂 Our team will get back to you shortly. Meanwhile, tell us your flavour, quantity and date.'),
    c(472, "It's for 22 December, pickup at 11 am. Can you also do pastel blue frosting?"),
  ],
})
thread({
  contactKey: 'riya', start: ago(20), status: 'open', agentKey: 'meera', unread: 1,
  steps: [
    c(0, 'Hi, this is Riya from TechNova Solutions. We need 40 Christmas hampers with plum cake for our team. Can you deliver to our Baner office on 23rd December?'),
    h('meera', 140, 'Hi Riya! Yes, we can do 40 plum cake hampers with a personalised note card. Delivery to Baner on 23rd is available.'),
    c(340, 'Great. Could you share a quote for 40 boxes with corporate branding on the tag?'),
    h('meera', 100, 'Sure — I’ll send a formal quote in 10 minutes. Do you need all eggless?'),
    c(440, 'Yes, all eggless please. Also can you add 6 walnut brownies to each hamper?'),
  ],
})
thread({
  contactKey: 'aditi', start: ago(7), status: 'open', agentKey: 'ananya', unread: 1,
  aiDisabled: true, handoffSummary: 'Customer wants the 1.5 kg unicorn theme cake for 22nd, eggless chocolate, with a name topper. Reply failed to send — follow up to confirm the slot.',
  lastMessageText: 'Lovely! Can we add a name topper and eggless chocolate inside?',
  lastMessageAt: ago(1),
  steps: [
    c(0, 'Hi! Is the unicorn theme cake available in 1.5 kg? My niece’s birthday is on 22nd.'),
    ai(15, "Hi Aditi! Yes, our unicorn theme cake is available in 1.5 kg (₹2,700). It's a customer favourite for birthdays! I'll have our cake team confirm the slot for 22nd."),
    c(330, 'Lovely! Can we add a name topper and eggless chocolate inside?'),
    h('ananya', 35, 'Hi Aditi! Yes, the unicorn cake is available in 1.5 kg (₹2,700). Would you like chocolate or vanilla inside?', { status: 'failed', errorCode: 131016, errorTitle: 'Service unavailable' }),
  ],
})
thread({
  contactKey: 'farhan', start: ago(52), status: 'open', agentKey: null, unread: 0,
  steps: [
    c(0, 'Hi, what are your pickup hours today?'),
    ai(16, 'Hi Farhan! Our pickup hours are 10 am–9 pm every day. If you have a cake booked for today, just share your order name at the counter. 🎂'),
  ],
})
thread({
  contactKey: 'kunal', start: ago(180), status: 'open', agentKey: 'meera', unread: 0,
  steps: [
    c(0, "Hi! For New Year's Eve we need a 5 kg chocolate truffle cake with 'Cheers 2027' on top. Can you do it?"),
    h('meera', 160, "Hi Kunal! Yes, we can make a 5 kg chocolate truffle cake with a 'Cheers 2027' topper for 31 Dec. It serves around 35–40 people."),
    c(220, 'Perfect. Please book it. Can I pay 50% advance?'),
    h('meera', 100, "Absolutely — 50% advance confirms the slot. I'll send the payment link and order summary now. 🥂"),
  ],
})
thread({
  contactKey: 'sneha', start: ago(195), status: 'open', agentKey: 'ananya', unread: 0,
  steps: [
    c(0, 'Hi, do you have eggless chocolate truffle cake for an anniversary on 26th? 1 kg.'),
    h('ananya', 110, 'Hi Sneha! Yes, our eggless chocolate truffle is one of our most-loved cakes. 1 kg is ₹1,250 and serves 8–10.'),
    c(130, "Lovely. Can you write 'Happy 10th Anniversary, Ma & Papa' on it?"),
    h('ananya', 125, "Of course! We'll add the message on a chocolate plaque. Would you like pickup on 26th morning?"),
  ],
})

// ---- Current period: 10 closed conversations ----
thread({
  contactKey: 'tanvi', start: at(5, 10, 10), closedAt: at(3, 11, 20), status: 'closed', agentKey: 'rohan',
  extraMessages: [{ who: 'agent', actor: 'rohan', at: ago(7 * 60), text: 'Hi Tanvi, just confirming the topper message for tomorrow’s farewell?', status: 'failed', errorCode: 131047, errorTitle: 'Re-engagement message' }],
  steps: [
    c(0, 'Hi! Need 30 cupcakes for a farewell party at our office on 19th. Can you do custom toppers?'),
    ai(19, 'Hi Tanvi! Yes, we make custom cupcakes with edible print toppers. Our team will help you with flavours and a quote shortly. 🧁'),
    c(26, "Lovely! We'd need half chocolate and half red velvet, with toppers that say 'We'll miss you, Ankit!'"),
    h('rohan', 90, 'Hi Tanvi! 15 chocolate + 15 red velvet cupcakes with custom message toppers comes to ₹4,500. Shall I block 19th afternoon?'),
    c(240, 'Yes please, pickup at 3 pm. Can I pay the advance now?'),
    h('rohan', 185, "Received! Your order is confirmed for 19 Dec, 3 pm. I'll share the payment link for the ₹1,000 advance."),
    c(120, 'Advance paid. Please make sure the toppers are eggless.'),
    h('rohan', 120, 'Noted — eggless toppers, 3 pm pickup on 19th. Thank you, Tanvi! 🧁'),
  ],
})
thread({
  contactKey: 'rohit', start: at(4, 11, 0), closedAt: at(2, 14, 10), status: 'closed', agentKey: 'ananya',
  steps: [
    c(0, 'Hi, can I order a heart-shaped red velvet cake for our anniversary on 24th? Around 2 kg.'),
    ai(17, 'Hi Rohit! Yes, our heart-shaped red velvet with cream cheese frosting and fresh flowers is a lovely anniversary pick. Our team will share the price and help you confirm shortly. ❤️'),
    c(33, "That sounds perfect. We'd love fresh flowers and 'Happy Anniversary' in gold lettering."),
    h('ananya', 65, 'Hi Rohit! A 2 kg heart-shaped red velvet with fresh seasonal flowers and gold lettering is ₹3,800. Pickup on 24th works between 10 am and 9 pm.'),
    c(180, "Please confirm my order. I'll pay the advance today."),
    h('ananya', 130, 'All set! I’ve reserved 24th for your anniversary cake. Sharing the payment link for the ₹1,000 advance now. 💛'),
    c(150, "Advance paid. Please write 'Happy Anniversary, Neha & Rohit'."),
    h('ananya', 95, "Noted — 'Happy Anniversary, Neha & Rohit' in gold. Thank you for choosing us! 🎂"),
  ],
})
thread({
  contactKey: 'pooja', start: at(4, 14, 20), closedAt: at(2, 16, 5), status: 'closed', agentKey: 'meera',
  steps: [
    c(0, 'Hi! My son turns 7 on 20th. He wants a Spiderman cake. Can you make a 2 kg chocolate cake with a web design and a figurine?'),
    ai(18, 'Hi Pooja! Yes, we love making superhero cakes — a 2 kg chocolate Spiderman cake with a hand-piped web design and edible figurine topper is possible. Our team will confirm pricing and pickup shortly! 🕷️'),
    c(35, 'Perfect! Can we do eggless chocolate?'),
    h('meera', 107, 'Hi Pooja! Yes, eggless chocolate is no problem. A 2 kg Spiderman theme cake with web design and figurine topper is ₹5,200. Pickup on 20th between 10 am and 12 pm?'),
    c(200, "Yes, 11 am please. Can you add 'Happy Birthday Vivaan!' on the cake board?"),
    h('meera', 125, "Done! 'Happy Birthday Vivaan!' on the board, eggless chocolate, pickup at 11 am on 20th. See you Sunday! 🎉"),
    c(140, 'Perfect, thank you! Please share the advance link.'),
    h('meera', 110, "Sharing it now — ₹2,000 advance will confirm the order. Can't wait to make Vivaan's day!"),
  ],
})
thread({
  contactKey: 'manish', start: at(6, 9, 40), closedAt: at(4, 16, 40), status: 'closed', agentKey: 'rohan',
  steps: [
    c(0, 'Hello, we need a 3-tier cake for a wedding reception on 27th December. Around 150 guests. Can you share options?'),
    h('rohan', 170, 'Congratulations! For 150 guests we recommend a 3-tier cake — two tiers of Belgian chocolate and one of red velvet with cream cheese, finished with fresh flowers. It starts at ₹28,000.'),
    c(600, "That sounds lovely. We'd also like a custom cake topper with the couple's names, Neha & Arjun."),
    h('rohan', 180, "We can add a custom acrylic topper with 'Neha & Arjun' for ₹1,500. Delivery to your venue in Pune on 27th is included."),
    c(600, 'Great, please book it. Can we pay ₹10,000 as advance?'),
    h('rohan', 140, "Yes, ₹10,000 advance confirms the date. I'll send the invoice and design reference today. Thank you for choosing us for Neha & Arjun's big day! 💐"),
  ],
})
thread({
  contactKey: 'divya', start: at(4, 17, 20), closedAt: at(3, 19, 0), status: 'closed', agentKey: 'ananya',
  steps: [
    c(0, 'Hi, do you make gluten-free cakes? Need one for my mom’s 60th birthday on 21st.'),
    ai(15, 'Hi Divya! Yes — our flourless chocolate cake is naturally gluten-free and rich. 1.5 kg is ₹2,400 and serves 12–15. Our team will help with toppings and pickup shortly. 🍫'),
    c(30, "That's great! Can you add fresh berries on top?"),
    h('ananya', 95, 'Hi Divya! Yes, fresh berry topping is included. A 1.5 kg flourless chocolate cake with berries is ₹2,400. Pickup on 21st after 11 am?'),
    c(180, 'Yes, 11:30 am please. Please confirm the order.'),
    h('ananya', 100, 'Confirmed! Flourless chocolate cake with fresh berries, pickup at 11:30 am on 21st. Wishing your mom a very happy 60th! 🎂'),
  ],
})
thread({
  contactKey: 'harshad', start: at(6, 15, 0), closedAt: at(5, 17, 15), status: 'closed', agentKey: 'meera',
  steps: [
    c(0, "Hi, I'm Harshad from Sahyadri Tech. We need 25 Christmas gifting boxes for clients — plum cake, cookies and a branded card. Can you do it by 22nd?"),
    ai(16, 'Hi Harshad! Yes, our corporate Christmas boxes include a 500 g plum cake, walnut brownies and a custom card. Our team will share bulk pricing and delivery details shortly. 🎁'),
    c(28, "That sounds good. We'd need our company logo printed on the card."),
    h('meera', 106, "Hi Harshad! We can print the Sahyadri Tech logo on each card at no extra cost. For 25 boxes it's ₹880 per box — ₹22,000 total, with delivery on 22nd evening included."),
    c(240, 'That works. Please go ahead and book 25 boxes.'),
    h('meera', 130, 'Booked! 25 Christmas gifting boxes for delivery on 22nd. Please share the logo file when ready. 🎄'),
    c(150, 'Sharing the logo and billing details now. GST invoice needed.'),
    h('meera', 105, 'Noted — GST invoice and logo print on all 25 cards. Thank you for choosing Sugar & Crumb!'),
  ],
})
thread({
  contactKey: 'simran', start: at(5, 9, 15), closedAt: at(5, 10, 30), status: 'closed', agentKey: 'ananya',
  steps: [
    c(0, 'Hi, do you have Christmas plum cake available for pickup on 24th? Need 2 kg.'),
    ai(16, 'Hi Simran! Yes, our traditional Christmas plum cake is ₹1,100 per kg and pickup on 24th is open till 9 pm. How many kg would you like? 🎄'),
    c(74, '2 kg please — the classic one with nuts and rum-soaked fruits. Can you reserve it?'),
    h('ananya', 60, 'Reserved! 2 kg classic Christmas plum cake for pickup on 24th. See you then, Simran! 🎄'),
  ],
})
thread({
  contactKey: 'nikhil', start: at(6, 15, 30), closedAt: at(4, 12, 30), status: 'closed', agentKey: 'rohan',
  steps: [
    c(0, "Hi! My sister is graduating on 19th. Can you make a 2 kg chocolate cake with a graduation cap and 'Congrats, Riya!'?"),
    ai(15, 'Hi Nikhil! Yes, a 2 kg chocolate cake with a fondant graduation cap, scroll and custom message is possible. Our team will confirm pricing and pickup shortly. 🎓'),
    c(20, "Awesome. We'd also love a red velvet layer inside if that's possible."),
    h('rohan', 135, "Hi Nikhil! A 2 kg chocolate cake with a red velvet layer, graduation cap, scroll and 'Congrats, Riya!' is ₹4,800. It serves 16–20 people."),
    c(240, 'Perfect, please book for pickup on 19th afternoon.'),
    h('rohan', 140, 'Booked! Pickup on 19th between 2 and 4 pm. Congratulations to Riya! 🎓'),
  ],
})
thread({
  contactKey: 'meenal', start: at(5, 12, 0), closedAt: at(5, 16, 20), status: 'closed', agentKey: 'ananya',
  steps: [
    c(0, "Hi, I need a bridal shower cake for 20th, around 3 kg, floral theme. What's the price?"),
    ai(18, 'Hi Meenal! Our 3 kg floral buttercream cakes start at ₹8,500 with fresh flowers. Our team can help you choose a size that fits your guest count and budget. 🌸'),
    c(27, "Oh, that's above our budget of ₹5,000. Do you have anything smaller?"),
    h('ananya', 85, 'Hi Meenal! We could do a 1.5 kg floral cake for ₹4,800, though it serves fewer guests. Would you like me to hold that option for 20th?'),
    c(180, 'Thanks, let me check with the group and get back.'),
    h('ananya', 110, "Of course! We'll keep 20th open till tomorrow evening. Just message us here. 😊"),
    c(150, 'Also, can the cake be eggless?'),
    h('ananya', 100, 'Yes, eggless vanilla or chocolate is available for the same price. Let us know what the group decides!'),
  ],
})
thread({
  contactKey: 'lalita', start: at(3, 10, 30), closedAt: at(1, 11, 45), status: 'closed', agentKey: 'rohan',
  steps: [
    c(0, "Hello, I'm planning a golden jubilee anniversary for my parents on 23rd. Need a 2.5 kg gold-themed cake for 25 guests."),
    h('rohan', 150, 'What a milestone! A 2.5 kg gold-themed cake with edible gold leaf and fresh white roses is ₹12,000. It serves 25–30 guests.'),
    c(300, "That's beautiful, but a bit over our budget. Can you do something around ₹8,000?"),
    h('rohan', 140, 'We could do a 1.5 kg version with gold accents for ₹7,500. It would serve around 12–15 guests.'),
    c(240, "Thank you, let me discuss with my brother. I'll confirm by tomorrow."),
    h('rohan', 120, "Not a problem at all. I'll hold the design reference for you till tomorrow evening."),
  ],
})

// ---- Extra current-period closed conversations ----
thread({
  contactKey: 'sonia', start: at(2, 11, 0), closedAt: at(2, 12, 10), status: 'closed', agentKey: 'ananya',
  steps: [
    c(0, 'Hi! Can I get an eggless vanilla cake with fresh strawberries for a birthday on Sunday? 1.5 kg.'),
    h('ananya', 130, 'Hi Sonia! Yes — a 1.5 kg eggless vanilla cake with fresh strawberries is ₹2,400. We can have it ready by 6 pm on Sunday. 🎂'),
    c(140, 'Perfect, please book it. Pickup on Sunday at 6 pm.'),
    h('ananya', 115, 'Booked! Eggless vanilla cake with fresh strawberries, pickup on Sunday at 6 pm. Thank you for choosing Sugar & Crumb!'),
  ],
})
thread({
  contactKey: 'vivek', start: at(1, 16, 0), closedAt: at(1, 16, 45), status: 'closed', agentKey: 'meera',
  steps: [
    c(0, 'Hi, I need a 2 kg Belgian chocolate truffle cake with gold drip and fresh red roses for our anniversary on 25th.'),
    ai(17, 'Hi Vivek! That sounds like a beautiful anniversary cake. Our team will check availability for the 25th and share the price shortly. 🎂'),
    c(40, 'Sounds great — please confirm.'),
    h('meera', 120, 'Hi Vivek! A 2 kg Belgian chocolate truffle with gold drip and fresh red roses is ₹6,800, with pickup on 25th after 5 pm. Shall I confirm?'),
    c(90, 'Yes please, 7 pm pickup. Booking it.'),
    h('meera', 105, 'Booked for 25th at 7 pm! Thank you for celebrating your anniversary with Sugar & Crumb. 💛'),
  ],
})
thread({
  contactKey: 'preeti', start: at(3, 17, 10), closedAt: at(3, 19, 30), status: 'closed', agentKey: 'rohan',
  steps: [
    c(0, 'Hi, do you have an eggless red velvet cake with an edible photo for tomorrow evening? 2 kg.'),
    ai(16, 'Hi Preeti! Yes, we make eggless red velvet photo cakes — 2 kg serves 16–20. Our team will check tomorrow’s slot and confirm shortly. 🎂'),
    c(45, 'Sure, thanks!'),
    h('rohan', 190, "Hi Preeti! I'm sorry, our eggless red velvet slots for tomorrow evening are fully booked. We could do a 1.5 kg eggless chocolate photo cake for tomorrow, or the red velvet by tomorrow afternoon."),
    c(140, "Oh, the timing doesn't work for us. We'll look elsewhere this time, thanks."),
    h('rohan', 130, "No problem at all — thank you for thinking of Sugar & Crumb. We'd love to bake for your next celebration!"),
  ],
})
thread({
  contactKey: 'om_p', start: at(2, 19, 0), closedAt: at(2, 19, 40), status: 'closed', agentKey: 'rohan',
  steps: [
    c(0, "Hi, can I get an eggless photo cake, 1 kg, today? It's my wife's birthday."),
    ai(17, 'Hi Om! Thanks for reaching out — our team will check today’s availability and get back to you shortly. 🎂'),
    c(40, 'Sure, please let me know soon.'),
    h('rohan', 160, "Hi Om, I'm really sorry — we're fully booked for today and can't take a same-day photo cake. We could do tomorrow afternoon if that helps."),
    c(110, 'No, tomorrow is too late. Thanks anyway.'),
    h('rohan', 105, 'Understood — wish your wife a very happy birthday from all of us. Hope to bake for you next time! 🎂'),
  ],
})

// ---- Generated conversations for the previous period and older history ----
function mulberry(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const prettyDate = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]}`
}
const inr = (n) => Number(n).toLocaleString('en-IN')
const nextMorning = (start, h = 10, m = 30) => {
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1, h, m, 0, 0)
  return d
}

function genThread({ contactKey, start, closedAt, outcome, price, agentKey, firstBy = 'ai', gapLo = 240, gapHi = 540, seed = 1 }) {
  const ct = CONTACTS[contactKey]
  const rand = mulberry(seed * 7919 + contactKey.length * 31)
  const gap = (lo, hi) => Math.round(lo + rand() * (hi - lo))
  const first = ct.name.split(' ')[0]
  const flavour = ct.flavour.toLowerCase()
  const occasion = ct.occasion.toLowerCase()
  const eggless = ct.eggless === 'Yes'
  const steps = []
  steps.push(c(0, `Hi! I'd like to order ${flavour} (${ct.weight}) for ${occasion} on ${prettyDate(ct.deliveryDate)}. Could you share the price and availability?`))
  if (firstBy === 'ai') {
    steps.push(ai(17, `Hi ${first}! Thanks for messaging Sugar & Crumb Cake Studio 🎂 We'd love to bake for your ${occasion}. Our cake team will confirm availability and pricing shortly.`))
  } else {
    steps.push(h(agentKey, gap(gapLo, gapHi), `Hi ${first}! Thanks for messaging Sugar & Crumb Cake Studio. Yes, we can help with your ${occasion} order — let me check availability and share the price.`))
  }
  steps.push(c(gap(25, 55), eggless ? 'Lovely. Could you make it eggless?' : 'Lovely. Is evening pickup possible?'))
  steps.push(
    h(
      agentKey,
      gap(gapLo, gapHi),
      `Yes, of course! ${eggless ? 'Eggless is available for the same price. ' : 'Evening pickup works. '}${flavour.charAt(0).toUpperCase() + flavour.slice(1)} (${ct.weight}) is ₹${inr(price)}. Shall I confirm your order?`
    )
  )
  if (outcome === 'won' || outcome === 'open') {
    steps.push(c(gap(60, 150), 'Yes please, go ahead and confirm the order.'))
    steps.push(
      h(agentKey, gap(gapLo, gapHi), `Confirmed! Your ${flavour} (${ct.weight}) is booked for ${prettyDate(ct.deliveryDate)}. Thank you for choosing Sugar & Crumb! 🎂`)
    )
    if (outcome === 'open') {
      steps.push(c(gap(70, 160), 'Wonderful, thank you so much!'))
      steps.push(h(agentKey, gap(60, 150), 'Our pleasure! See you on pickup day. 😊'))
    }
  } else if (outcome === 'no_deal') {
    steps.push(c(gap(60, 150), "Thank you, that's helpful. I'll get back to you."))
    steps.push(h(agentKey, gap(gapLo, gapHi), `Of course, take your time. We'll keep ${prettyDate(ct.deliveryDate)} open for now — just message us here whenever you're ready. 😊`))
  } else if (outcome === 'lost') {
    steps.push(c(gap(60, 150), 'That sounds lovely, but it is over our budget. Let me check with the family and get back.'))
    steps.push(h(agentKey, gap(gapLo, gapHi), 'No problem at all — we could also look at a smaller size that fits your budget. I will hold the date for now.'))
    steps.push(c(gap(90, 200), 'Thanks for understanding. We found another option this time.'))
    steps.push(h(agentKey, gap(gapLo - 60, gapLo + 90), 'Thank you for letting us know — we would love to bake for your next celebration! 😊'))
  }
  return { contactKey, start, closedAt, status: closedAt ? 'closed' : 'open', agentKey, unread: 0, steps }
}

// The 12 named previous-period customers (all inside the previous 7-day window).
const NAMED_PREV = [
  ['ishaan', 'won', 4200, at(12, 11, 0), at(11, 12, 10), 'rohan', 'ai'],
  ['tara', 'won', 4750, at(11, 15, 30), at(10, 16, 20), 'ananya', 'human'],
  ['dev', 'won', 13200, at(10, 10, 15), at(9, 15, 40), 'meera', 'human'],
  ['naina', 'won', 3520, at(11, 10, 0), at(10, 11, 15), 'meera', 'ai'],
  ['karan', 'won', 9000, at(12, 16, 0), at(11, 17, 30), 'meera', 'human'],
  ['zoya', 'lost', 6200, at(12, 10, 0), at(11, 13, 20), 'ananya', 'ai'],
  ['pranav', 'lost', 15000, at(11, 12, 10), at(10, 14, 30), 'rohan', 'human'],
  ['aarav', 'won', 14000, at(9, 11, 20), at(8, 12, 15), 'meera', 'ai'],
  ['myra', 'won', 4800, at(9, 15, 0), at(8, 17, 45), 'ananya', 'ai'],
  ['raghav', 'lost', 6500, at(10, 14, 0), at(9, 16, 30), 'rohan', 'human'],
  ['kavita', 'no_deal', 0, at(10, 12, 0), at(9, 13, 15), 'ananya', 'human'],
  ['sameer', 'no_deal', 0, at(9, 11, 0), at(8, 13, 0), 'meera', 'ai'],
]
const AGENT_ROTATION = ['meera', 'rohan', 'ananya']
const GEN_DEALS = []
let genSeed = 0
for (const [key, outcome, price, start, closedAt, agentKey, firstBy] of NAMED_PREV) {
  THREADS.push(genThread({ contactKey: key, start, closedAt, outcome, price, agentKey, firstBy, seed: ++genSeed }))
  if (outcome === 'won' || outcome === 'lost') {
    GEN_DEALS.push({ contactKey: key, convKey: key, title: `${CONTACTS[key].occasion} order — ${CONTACTS[key].name}`, value: price, status: outcome, createdAt: start, updatedAt: closedAt, closedAt, assignedTo: agentKey, stageName: outcome === 'won' ? 'Pickup Ready' : 'New Enquiry' })
  }
}

// Older batches: C = before the previous week (inside 30d current), D + E = previous 30d window.
const BATCH_PLAN = [
  { batch: BATCH_C, days: [18, 17, 16, 15, 18, 17, 16, 15, 18, 17, 16, 15], lostEvery: 0, gap: [300, 600] },
  { batch: BATCH_D, days: [35, 34, 33, 32, 35, 34, 33, 32], lostEvery: 0, gap: [330, 660] },
  { batch: BATCH_E, days: [56, 54, 52, 50, 48, 46, 44, 42, 40, 38, 37, 36], lostEvery: 3, gap: [330, 660] },
]
for (const plan of BATCH_PLAN) {
  plan.batch.forEach(([key, , si, wonFlag], i) => {
    const ct = CONTACTS[key]
    const sc = SCENARIOS[si]
    const start = at(plan.days[i % plan.days.length], 10 + ((i * 3) % 9), (i * 13) % 50)
    const lost = plan.lostEvery > 0 ? (i + 1) % plan.lostEvery === 0 : !wonFlag
    const outcome = lost ? 'lost' : 'won'
    const closedAt = nextMorning(start)
    const agentKey = AGENT_ROTATION[i % 3]
    const firstBy = i % 3 === 1 ? 'human' : 'ai'
    THREADS.push(genThread({ contactKey: key, start, closedAt, outcome, price: sc.price, agentKey, firstBy, gapLo: plan.gap[0], gapHi: plan.gap[1], seed: ++genSeed }))
    GEN_DEALS.push({ contactKey: key, convKey: key, title: `${ct.occasion} order — ${ct.name}`, value: sc.price, status: outcome, createdAt: start, updatedAt: closedAt, closedAt, assignedTo: agentKey, stageName: outcome === 'won' ? 'Pickup Ready' : 'New Enquiry' })
  })
}

// ---------------------------------------------------------------------------
// Deals (open pipeline + resolved in the current window)
// ---------------------------------------------------------------------------
const DEAL_SPECS = [
  // --- Open pipeline ---
  { contactKey: 'priya', convKey: 'priya', stageName: 'New Enquiry', title: 'Chocolate photo cake 1 kg — unicorn theme', value: 1700, status: 'open', createdAt: ago(38), updatedAt: ago(22), assignedTo: 'ananya', expectedCloseDate: inDays(1) },
  { contactKey: 'farhan', convKey: 'farhan', stageName: 'New Enquiry', title: 'Butterscotch birthday cake 1 kg', value: 1200, status: 'open', createdAt: ago(52), updatedAt: ago(51), assignedTo: null, expectedCloseDate: inDays(4) },
  { contactKey: 'kavya', convKey: 'kavya', stageName: 'New Enquiry', title: '24 eggless red velvet cupcakes — baby shower', value: 1800, status: 'open', createdAt: ago(14), updatedAt: ago(6), assignedTo: null, expectedCloseDate: inDays(2) },
  { contactKey: 'sana', stageName: 'New Enquiry', title: 'Photo cake 1 kg — vanilla', value: 1450, status: 'open', createdAt: ago(60 * 24 * 4), updatedAt: ago(60 * 24 * 4), assignedTo: 'meera', expectedCloseDate: inDays(6) },
  { contactKey: 'riya', convKey: 'riya', stageName: 'Quote Sent', title: '40 Christmas hampers + brownies — TechNova', value: 41200, status: 'open', createdAt: ago(20), updatedAt: ago(3), assignedTo: 'meera', expectedCloseDate: inDays(3) },
  { contactKey: 'lalita', convKey: 'lalita', stageName: 'Quote Sent', title: 'Gold-themed anniversary cake 1.5 kg', value: 7500, status: 'open', createdAt: at(3, 10, 30), updatedAt: at(1, 11, 45), assignedTo: 'rohan', expectedCloseDate: inDays(3) },
  { contactKey: 'aditi', convKey: 'aditi', stageName: 'Quote Sent', title: 'Eggless unicorn theme cake 1.5 kg', value: 2700, status: 'open', createdAt: ago(7), updatedAt: ago(1), assignedTo: 'ananya', expectedCloseDate: inDays(2) },
  { contactKey: 'devika', stageName: 'Quote Sent', title: '12 Christmas gifting boxes — Pinnacle Legal', value: 10560, status: 'open', createdAt: ago(60 * 24 * 14), updatedAt: ago(60 * 24 * 9), assignedTo: 'meera', expectedCloseDate: inDays(4) },
  { contactKey: 'nidhi', stageName: 'Quote Sent', title: '6 Christmas fruit cake hampers', value: 6600, status: 'open', createdAt: ago(60 * 24 * 3), updatedAt: ago(60 * 24 * 2), assignedTo: 'meera', expectedCloseDate: inDays(5) },
  { contactKey: 'sneha', convKey: 'sneha', stageName: 'Design Done', title: 'Eggless chocolate truffle cake 1 kg', value: 1250, status: 'open', createdAt: ago(195), updatedAt: ago(190), assignedTo: 'ananya', expectedCloseDate: inDays(6) },
  { contactKey: 'siddharth', convKey: 'siddharth', stageName: 'Design Done', title: 'Two-tier engagement cake 3 kg', value: 16000, status: 'open', createdAt: ago(28), updatedAt: ago(9), assignedTo: 'meera', expectedCloseDate: inDays(8) },
  { contactKey: 'kunal', convKey: 'kunal', stageName: 'In Progress', title: 'New Year Belgian chocolate truffle cake 5 kg', value: 5750, status: 'open', createdAt: ago(180), updatedAt: ago(176), assignedTo: 'meera', expectedCloseDate: inDays(11) },
  { contactKey: 'ayesha', stageName: 'In Progress', title: 'Two-tier chocolate & rose 50th birthday cake 4 kg', value: 12000, status: 'open', createdAt: ago(60 * 24 * 5), updatedAt: ago(60 * 24 * 4), assignedTo: 'meera', expectedCloseDate: inDays(7) },
  { contactKey: 'yash', stageName: 'In Progress', title: 'Dinosaur theme birthday cake 2 kg', value: 4800, status: 'open', createdAt: ago(60 * 24 * 12), updatedAt: ago(60 * 24 * 9), assignedTo: 'ananya', expectedCloseDate: inDays(4) },
  { contactKey: 'rakesh', stageName: 'Pickup Ready', title: 'Christmas plum cake 2 kg', value: 2200, status: 'open', createdAt: ago(60 * 24 * 6), updatedAt: ago(60 * 24 * 2), assignedTo: 'meera', expectedCloseDate: inDays(0) },
  { contactKey: 'ira', stageName: 'Pickup Ready', title: 'Red velvet birthday cake 1 kg', value: 1100, status: 'open', createdAt: ago(60 * 24 * 5), updatedAt: ago(60 * 24 * 1), assignedTo: 'ananya', expectedCloseDate: inDays(0) },
  { contactKey: 'meher', stageName: 'Pickup Ready', title: 'Christmas plum cakes & brownies — 10 boxes', value: 8400, status: 'open', createdAt: ago(60 * 24 * 8), updatedAt: ago(60 * 24 * 2), assignedTo: 'meera', expectedCloseDate: inDays(2) },
  // --- Won in the current window ---
  { contactKey: 'tanvi', convKey: 'tanvi', title: '30 custom cupcakes — farewell party', value: 4500, status: 'won', createdAt: at(5, 10, 10), updatedAt: at(3, 11, 20), closedAt: at(3, 11, 20), assignedTo: 'rohan' },
  { contactKey: 'rohit', convKey: 'rohit', title: 'Heart-shaped red velvet cake 2 kg', value: 3800, status: 'won', createdAt: at(4, 11, 0), updatedAt: at(2, 14, 10), closedAt: at(2, 14, 10), assignedTo: 'ananya' },
  { contactKey: 'pooja', convKey: 'pooja', title: 'Eggless Spiderman theme cake 2 kg', value: 5200, status: 'won', createdAt: at(4, 14, 20), updatedAt: at(2, 16, 5), closedAt: at(2, 16, 5), assignedTo: 'meera' },
  { contactKey: 'manish', convKey: 'manish', title: '3-tier wedding reception cake — 150 guests', value: 29500, status: 'won', createdAt: at(6, 9, 40), updatedAt: at(4, 16, 40), closedAt: at(4, 16, 40), assignedTo: 'rohan' },
  { contactKey: 'divya', convKey: 'divya', title: 'Flourless gluten-free chocolate cake 1.5 kg', value: 2400, status: 'won', createdAt: at(4, 17, 20), updatedAt: at(3, 19, 0), closedAt: at(3, 19, 0), assignedTo: 'ananya' },
  { contactKey: 'harshad', convKey: 'harshad', title: '25 corporate Christmas gifting boxes', value: 22000, status: 'won', createdAt: at(6, 15, 0), updatedAt: at(5, 17, 15), closedAt: at(5, 17, 15), assignedTo: 'meera' },
  { contactKey: 'simran', convKey: 'simran', title: 'Christmas plum cake 2 kg', value: 2200, status: 'won', createdAt: at(5, 9, 15), updatedAt: at(5, 10, 30), closedAt: at(5, 10, 30), assignedTo: 'ananya' },
  { contactKey: 'nikhil', convKey: 'nikhil', title: 'Graduation theme cake 2 kg', value: 4800, status: 'won', createdAt: at(6, 15, 30), updatedAt: at(4, 12, 30), closedAt: at(4, 12, 30), assignedTo: 'rohan' },
  { contactKey: 'sonia', convKey: 'sonia', title: 'Eggless vanilla cake with strawberries 1.5 kg', value: 2400, status: 'won', createdAt: at(2, 11, 0), updatedAt: at(2, 12, 10), closedAt: at(2, 12, 10), assignedTo: 'ananya' },
  { contactKey: 'vivek', convKey: 'vivek', title: 'Gold drip truffle anniversary cake 2 kg', value: 6800, status: 'won', createdAt: at(1, 16, 0), updatedAt: at(1, 16, 45), closedAt: at(1, 16, 45), assignedTo: 'meera' },
  { contactKey: 'nitin', title: 'Butterscotch birthday cake 2 kg (walk-in)', value: 3600, status: 'won', createdAt: at(3, 12, 0), updatedAt: at(1, 18, 0), closedAt: at(1, 18, 0), assignedTo: 'meera' },
  { contactKey: 'rekha', title: 'Chocolate truffle anniversary cake 1.5 kg', value: 2800, status: 'won', createdAt: at(4, 11, 0), updatedAt: at(2, 12, 0), closedAt: at(2, 12, 0), assignedTo: 'ananya' },
  // --- Lost in the current window ---
  { contactKey: 'meenal', convKey: 'meenal', title: 'Floral bridal shower cake', value: 4800, status: 'lost', createdAt: at(5, 12, 0), updatedAt: at(5, 16, 20), closedAt: at(5, 16, 20), assignedTo: 'ananya' },
  { contactKey: 'preeti', convKey: 'preeti', title: 'Eggless red velvet photo cake 2 kg', value: 3600, status: 'lost', createdAt: at(3, 17, 10), updatedAt: at(3, 19, 30), closedAt: at(3, 19, 30), assignedTo: 'rohan' },
  { contactKey: 'om_p', convKey: 'om_p', title: 'Same-day eggless photo cake 1 kg', value: 1650, status: 'lost', createdAt: at(2, 19, 0), updatedAt: at(2, 19, 40), closedAt: at(2, 19, 40), assignedTo: 'rohan' },
  { contactKey: 'gaurav_b', title: 'Red velvet birthday cake 3 kg', value: 4200, status: 'lost', createdAt: at(4, 10, 0), updatedAt: at(2, 15, 0), closedAt: at(2, 15, 0), assignedTo: 'rohan' },
]

// ---------------------------------------------------------------------------
// Broadcasts (current window + previous window)
// ---------------------------------------------------------------------------
const BROADCASTS = [
  {
    name: 'Christmas plum cake early-bird offer',
    template: 'christmas_plum_cake_offer',
    at: at(3, 11, 0),
    pct: { replied: 0.2, read: 0.44, delivered: 0.27, failed: 0.06 },
    seed: 11,
  },
  {
    name: 'New Year celebration cakes — pre-order now',
    template: 'new_year_celebration_cakes',
    at: at(9, 11, 0),
    pct: { replied: 0.14, read: 0.33, delivered: 0.37, failed: 0.09 },
    seed: 23,
  },
]

// ---------------------------------------------------------------------------
// Automations + flows
// ---------------------------------------------------------------------------
const AUTOMATION_SPECS = [
  {
    name: 'New enquiry welcome',
    description: 'Tags every first-time WhatsApp enquiry as “New Lead” and sends a warm welcome with our menu.',
    trigger_type: 'first_inbound_message',
    trigger_config: {},
    createdDaysAgo: 24,
    steps: [
      { step_type: 'add_tag', step_config: { tag_id: '@New Lead' } },
      { step_type: 'send_message', step_config: { text: 'Hi! Thanks for messaging Sugar & Crumb Cake Studio 🎂 Here is our menu: https://sugarandcrumb.example/menu. Tell us the occasion, flavour, weight and date and our cake team will help you order.' } },
    ],
  },
  {
    name: 'Christmas menu keywords',
    description: 'Adds the “Christmas” tag when customers ask about plum cake or Christmas hampers.',
    trigger_type: 'keyword_match',
    trigger_config: { keywords: ['christmas', 'plum cake', 'plum', 'hamper'], match_type: 'contains' },
    createdDaysAgo: 20,
    steps: [{ step_type: 'add_tag', step_config: { tag_id: '@Christmas' } }],
  },
  {
    name: 'Repeat customer thank-you',
    description: 'When the “Repeat Customer” tag is added, sends the order confirmation template, waits a day and assigns an agent round-robin.',
    trigger_type: 'tag_added',
    trigger_config: { tag_id: '@Repeat Customer' },
    createdDaysAgo: 18,
    steps: [
      { step_type: 'send_template', step_config: { template_name: 'order_confirmation', language: 'en_US', variables: { '1': '{{contact.name}}', '2': '{{deal.title}}', '3': '{{deal.expected_close_date}}', '4': '{{deal.value}}' } } },
      { step_type: 'wait', step_config: { amount: 1, unit: 'days' } },
      { step_type: 'assign_conversation', step_config: { mode: 'round_robin' } },
    ],
  },
]
const FLOW_SPECS = [
  {
    name: 'Cake order intake',
    description: 'Greets new enquiries, collects occasion, flavour and pickup date, then hands over to the cake team.',
    status: 'active',
    trigger_type: 'first_inbound_message',
    trigger_config: {},
    entry_node_id: 'start',
    createdDaysAgo: 22,
    nodes: [
      { node_key: 'start', node_type: 'start', config: { next_node_key: 'ask_occasion' } },
      {
        node_key: 'ask_occasion',
        node_type: 'send_buttons',
        config: {
          text: 'Welcome to Sugar & Crumb! 🎂 What is the cake for?',
          footer_text: 'Sugar & Crumb Cake Studio',
          buttons: [
            { reply_id: 'birthday', title: 'Birthday', next_node_key: 'ask_date' },
            { reply_id: 'anniversary', title: 'Anniversary', next_node_key: 'ask_date' },
            { reply_id: 'other', title: 'Something else', next_node_key: 'ask_date' },
          ],
        },
      },
      {
        node_key: 'ask_date',
        node_type: 'collect_input',
        config: { prompt_text: 'Lovely! What date and time do you need it?', var_key: 'delivery_date', next_node_key: 'handoff' },
      },
      { node_key: 'handoff', node_type: 'handoff', config: { note: 'New cake enquiry captured — confirm slot and quote.' } },
    ],
  },
  {
    name: 'Store hours & location',
    description: 'Answers common questions about pickup hours, address and delivery.',
    status: 'active',
    trigger_type: 'keyword',
    trigger_config: { keywords: ['hours', 'timing', 'open', 'location', 'address', 'delivery'], match_type: 'contains' },
    entry_node_id: 'start',
    createdDaysAgo: 21,
    nodes: [
      { node_key: 'start', node_type: 'start', config: { next_node_key: 'reply' } },
      {
        node_key: 'reply',
        node_type: 'send_message',
        config: { text: 'We are open 10 am–9 pm every day 🎂 Our studio is at FC Road, Pune, and we deliver across Pune city.', next_node_key: 'end' },
      },
      { node_key: 'end', node_type: 'end', config: {} },
    ],
  },
]

// ---------------------------------------------------------------------------
// Seeding functions
// ---------------------------------------------------------------------------
let waSeq = 0
const wamid = () => `wamid.demo.${String(++waSeq).padStart(6, '0')}`
const startOfLocalDay = (daysAgo = 0, hour = 0, minute = 0) =>
  new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - daysAgo, hour, minute, 0, 0)
const DAY_MS = 24 * 60 * 60_000
const V_START_7 = startOfLocalDay(6)
const V_PREV_START_7 = startOfLocalDay(13)
const V_PREV_END_7 = new Date(NOW.getTime() - 7 * DAY_MS)

function sliceStatuses(n, pct) {
  const replied = Math.round(n * pct.replied)
  const read = Math.round(n * pct.read)
  const delivered = Math.round(n * pct.delivered)
  const failed = Math.round(n * pct.failed)
  const sent = Math.max(0, n - replied - read - delivered - failed)
  const overflow = replied + read + delivered + failed + sent - n
  const del = Math.max(0, delivered - overflow)
  return [
    ...Array(replied).fill('replied'),
    ...Array(read).fill('read'),
    ...Array(del).fill('delivered'),
    ...Array(Math.max(0, n - replied - read - del - failed)).fill('sent'),
    ...Array(failed).fill('failed'),
  ].slice(0, n)
}

async function seedContacts(ctx) {
  const { accountId, ownerId } = ctx
  const threadStart = new Map()
  for (const t of THREADS) {
    const s = new Date(t.start)
    const prev = threadStart.get(t.contactKey)
    if (!prev || s < prev) threadStart.set(t.contactKey, s)
  }
  const list = Object.values(CONTACTS)
  ctx.contactCreatedAt = {}
  const rows = list.map((ct) => {
    const createdAt = ct.createdAt
      ? new Date(ct.createdAt)
      : threadStart.has(ct.key)
        ? new Date(threadStart.get(ct.key).getTime() - 25_000)
        : ago(60 * 24 * 20)
    ctx.contactCreatedAt[ct.key] = createdAt
    return {
      user_id: ownerId,
      account_id: accountId,
      phone: ct.phone,
      name: ct.name,
      email: ct.email || null,
      company: ct.company || null,
      created_at: iso(createdAt),
      updated_at: iso(createdAt),
    }
  })
  const { data, error } = await db.from('contacts').insert(rows).select('id, phone')
  check('contacts', { error })
  const byPhone = Object.fromEntries(data.map((r) => [r.phone, r.id]))
  ctx.contactIds = {}
  for (const ct of list) ctx.contactIds[ct.key] = byPhone[ct.phone]

  const tagRows = []
  const valueRows = []
  const noteRows = []
  for (const ct of list) {
    const contactId = ctx.contactIds[ct.key]
    const createdAt = ctx.contactCreatedAt[ct.key]
    for (const tagName of ct.tags) {
      tagRows.push({ contact_id: contactId, tag_id: ctx.tags[tagName], created_at: iso(new Date(createdAt.getTime() + 5_000)) })
    }
    const values = {
      Occasion: ct.occasion,
      Flavour: ct.flavour,
      Weight: ct.weight,
      'Delivery Date': ct.deliveryDate ? `${prettyDate(ct.deliveryDate)} ${ct.deliveryDate.slice(0, 4)}` : '',
      Eggless: ct.eggless,
    }
    for (const [name, value] of Object.entries(values)) {
      if (value) valueRows.push({ contact_id: contactId, custom_field_id: ctx.fields[name], value: String(value) })
    }
    if (ct.note) {
      noteRows.push({
        contact_id: contactId,
        user_id: ownerId,
        account_id: accountId,
        note_text: ct.note,
        created_at: iso(new Date(createdAt.getTime() + 10 * 60_000)),
      })
    }
  }
  check('contact_tags', await db.from('contact_tags').insert(tagRows))
  check('contact_custom_values', await db.from('contact_custom_values').insert(valueRows))
  check('contact_notes', await db.from('contact_notes').insert(noteRows))
  console.log(`seeded ${rows.length} contacts, ${tagRows.length} tag links, ${noteRows.length} notes`)
}

async function seedThreads(ctx) {
  const { accountId, ownerId } = ctx
  ctx.convIds = {}
  let msgCount = 0
  for (const spec of THREADS) {
    const contactId = ctx.contactIds[spec.contactKey]
    const agent = spec.agentKey ? ctx.members[spec.agentKey] : null
    const aiCount = spec.steps.filter((s) => s.who === 'ai').length
    const start = new Date(spec.start)
    const { data: conv, error } = await db
      .from('conversations')
      .insert({
        user_id: ownerId,
        account_id: accountId,
        contact_id: contactId,
        status: spec.status,
        assigned_agent_id: agent ? agent.user_id : null,
        last_message_text: null,
        last_message_at: iso(start),
        unread_count: 0,
        created_at: iso(start),
        updated_at: iso(start),
        ai_autoreply_disabled: spec.aiDisabled === true,
        ai_handoff_summary: spec.handoffSummary ?? null,
        ai_reply_count: aiCount,
        closed_at: spec.status === 'closed' ? iso(spec.closedAt) : null,
      })
      .select('id')
      .single()
    check(`conversation ${spec.contactKey}`, { error })
    ctx.convIds[spec.contactKey] = conv.id

    let cursor = start.getTime()
    const msgs = []
    for (const st of spec.steps) {
      cursor += (st.gapSec || 0) * 1000
      msgs.push({ ...st, createdAt: new Date(cursor) })
    }
    for (const ex of spec.extraMessages || []) msgs.push({ ...ex, createdAt: new Date(ex.at) })
    msgs.sort((a, b) => a.createdAt - b.createdAt)

    const rows = msgs.map((m) => {
      const senderType = m.who === 'customer' ? 'customer' : m.who === 'agent' ? 'agent' : 'bot'
      const status = m.status || (m.who === 'customer' ? 'delivered' : spec.status === 'closed' ? 'read' : 'delivered')
      return {
        conversation_id: conv.id,
        sender_type: senderType,
        sender_id: m.who === 'agent' ? ctx.members[m.actor].user_id : null,
        content_type: 'text',
        content_text: m.text,
        status,
        created_at: iso(m.createdAt),
        ai_generated: m.who === 'ai',
        error_code: m.errorCode ?? null,
        error_title: m.errorTitle ?? null,
        message_id: m.who === 'customer' ? null : wamid(),
        template_name: null,
      }
    })
    check(`messages ${spec.contactKey}`, await db.from('messages').insert(rows))
    msgCount += rows.length

    const good = msgs.filter((m) => (m.status || 'ok') !== 'failed')
    const last = good[good.length - 1]
    check(
      `conversation preview ${spec.contactKey}`,
      await db
        .from('conversations')
        .update({ last_message_text: last.text, last_message_at: iso(last.createdAt), unread_count: spec.unread ?? 0 })
        .eq('id', conv.id)
    )
  }
  ctx.messageCount = msgCount
  console.log(`seeded ${THREADS.length} conversations, ${msgCount} messages`)
}

async function seedDeals(ctx) {
  const { accountId, ownerId } = ctx
  const rows = [...DEAL_SPECS, ...GEN_DEALS].map((d) => ({
    user_id: ownerId,
    account_id: accountId,
    pipeline_id: ctx.pipelineId,
    stage_id: ctx.stages[d.stageName || (d.status === 'won' ? 'Pickup Ready' : 'New Enquiry')],
    contact_id: ctx.contactIds[d.contactKey],
    conversation_id: d.convKey ? ctx.convIds[d.convKey] : null,
    title: d.title,
    value: d.value,
    currency: DEMO.currency,
    notes: null,
    expected_close_date: d.expectedCloseDate || null,
    status: d.status,
    created_at: iso(d.createdAt),
    updated_at: iso(d.updatedAt),
    closed_at: d.status === 'open' ? null : iso(d.closedAt),
    assigned_to: d.assignedTo ? ctx.members[d.assignedTo].id : null,
  }))
  check('deals', await db.from('deals').insert(rows))
  console.log(`seeded ${rows.length} deals`)
}

async function seedBroadcasts(ctx) {
  const { accountId, ownerId } = ctx
  const list = Object.values(CONTACTS)
  for (const b of BROADCASTS) {
    const { data: row, error } = await db
      .from('broadcasts')
      .insert({
        user_id: ownerId,
        account_id: accountId,
        name: b.name,
        template_name: b.template,
        template_language: 'en_US',
        template_variables: {},
        audience_filter: { type: 'all' },
        scheduled_at: iso(b.at),
        status: 'sent',
        total_recipients: 0,
        created_at: iso(b.at),
        updated_at: iso(b.at),
      })
      .select('id')
      .single()
    check(`broadcast ${b.name}`, { error })

    const eligible = list
      .filter((ct) => ctx.contactCreatedAt[ct.key].getTime() < b.at.getTime())
      .sort((a, z) => ctx.contactCreatedAt[a.key] - ctx.contactCreatedAt[z.key])
    const statuses = sliceStatuses(eligible.length, b.pct)
    const rand = mulberry(b.seed)
    for (let i = statuses.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[statuses[i], statuses[j]] = [statuses[j], statuses[i]]
    }
    const rows = eligible.map((ct, i) => {
      const status = statuses[i]
      const base = b.at.getTime() + Math.floor(rand() * 240) * 1000
      return {
        broadcast_id: row.id,
        contact_id: ctx.contactIds[ct.key],
        status,
        created_at: iso(b.at),
        sent_at: status === 'failed' ? null : iso(base),
        delivered_at: ['delivered', 'read', 'replied'].includes(status) ? iso(base + (3 + Math.floor(rand() * 15)) * 1000) : null,
        read_at: ['read', 'replied'].includes(status) ? iso(base + (1 + Math.floor(rand() * 90)) * 60_000) : null,
        replied_at: status === 'replied' ? iso(base + (3 + Math.floor(rand() * 120)) * 60_000) : null,
        error_message: status === 'failed' ? 'Recipient unreachable (demo data)' : null,
        whatsapp_message_id: status === 'failed' ? null : wamid(),
        template_params: null,
      }
    })
    check(`broadcast recipients ${b.name}`, await db.from('broadcast_recipients').insert(rows))
    // total_recipients is not maintained by the aggregate trigger, so set it explicitly.
    const { data: totals, error: te } = await db
      .from('broadcasts')
      .update({ total_recipients: rows.length })
      .eq('id', row.id)
      .select('total_recipients, sent_count, delivered_count, read_count, replied_count, failed_count')
      .single()
    check(`broadcast totals ${b.name}`, { error: te })
    console.log(`broadcast "${b.name}" (${eligible.length} eligible): ${JSON.stringify(totals)}`)
  }
}

async function seedAutomations(ctx) {
  const { accountId, ownerId } = ctx
  const resolve = (cfg) => {
    const out = { ...cfg }
    if (typeof out.tag_id === 'string' && out.tag_id.startsWith('@')) out.tag_id = ctx.tags[out.tag_id.slice(1)]
    return out
  }
  ctx.automationIds = {}
  for (const a of AUTOMATION_SPECS) {
    const created = ago(60 * 24 * a.createdDaysAgo)
    const { data: row, error } = await db
      .from('automations')
      .insert({
        user_id: ownerId,
        account_id: accountId,
        name: a.name,
        description: a.description,
        trigger_type: a.trigger_type,
        trigger_config: resolve(a.trigger_config),
        is_active: true,
        execution_count: 0,
        created_at: iso(created),
        updated_at: iso(created),
      })
      .select('id')
      .single()
    check(`automation ${a.name}`, { error })
    ctx.automationIds[a.name] = row.id
    const steps = a.steps.map((s, i) => ({
      automation_id: row.id,
      step_type: s.step_type,
      step_config: resolve(s.step_config),
      position: i + 1,
      created_at: iso(created),
    }))
    check(`automation steps ${a.name}`, await db.from('automation_steps').insert(steps))
  }
  const [welcomeId, keywordId, tagId] = AUTOMATION_SPECS.map((a) => ctx.automationIds[a.name])

  const logs = []
  const log = (automationId, contactKey, triggerEvent, stepsExecuted, at) => {
    logs.push({
      automation_id: automationId,
      user_id: ownerId,
      account_id: accountId,
      contact_id: ctx.contactIds[contactKey],
      trigger_event: triggerEvent,
      steps_executed: stepsExecuted,
      status: 'success',
      error_message: null,
      created_at: iso(at),
    })
  }
  const welcomeSteps = [
    { position: 1, type: 'add_tag', status: 'success' },
    { position: 2, type: 'send_message', status: 'success' },
  ]
  const current = THREADS.filter((t) => new Date(t.start) >= V_START_7)
  for (const t of current) log(welcomeId, t.contactKey, 'first_inbound_message', welcomeSteps, new Date(new Date(t.start).getTime() + 6_000))
  const span = NOW.getTime() - V_START_7.getTime()
  const keywordKeys = ['riya', 'harshad', 'simran', 'naina', 'dev', 'nidhi', 'meher', 'aditi', 'kunal']
  keywordKeys.forEach((key, i) => {
    const atTime = new Date(V_START_7.getTime() + ((i + 0.6) / (keywordKeys.length + 0.5)) * span)
    log(keywordId, key, 'keyword_match', [{ position: 1, type: 'add_tag', status: 'success' }], atTime)
  })
  const tagKeys = ['priya', 'kunal', 'sneha', 'rohit', 'simran', 'vivek']
  tagKeys.forEach((key, i) => {
    const atTime = new Date(V_START_7.getTime() + ((i + 0.35) / (tagKeys.length - 0.2)) * span)
    log(tagId, key, 'tag_added', [{ position: 1, type: 'send_template', status: 'success' }, { position: 2, type: 'wait', status: 'success' }, { position: 3, type: 'assign_conversation', status: 'success' }], atTime)
  })
  // Previous-period history
  const prev = THREADS.filter((t) => {
    const s = new Date(t.start)
    return s >= V_PREV_START_7 && s < V_PREV_END_7
  })
  for (const t of prev) log(welcomeId, t.contactKey, 'first_inbound_message', welcomeSteps, new Date(new Date(t.start).getTime() + 6_000))

  check('automation_logs', await db.from('automation_logs').insert(logs))
  for (const id of [welcomeId, keywordId, tagId]) {
    const mine = logs.filter((l) => l.automation_id === id)
    const lastAt = mine.reduce((max, l) => (l.created_at > max ? l.created_at : max), mine[0].created_at)
    check(`automation stats`, await db.from('automations').update({ execution_count: mine.length, last_executed_at: lastAt }).eq('id', id))
  }
  console.log(`seeded ${AUTOMATION_SPECS.length} automations, ${logs.length} automation logs`)
}

async function seedFlows(ctx) {
  const { accountId, ownerId } = ctx
  const flowIds = []
  for (const f of FLOW_SPECS) {
    const created = ago(60 * 24 * f.createdDaysAgo)
    const { data: row, error } = await db
      .from('flows')
      .insert({
        user_id: ownerId,
        account_id: accountId,
        name: f.name,
        description: f.description,
        status: f.status,
        trigger_type: f.trigger_type,
        trigger_config: f.trigger_config,
        entry_node_id: f.entry_node_id,
        fallback_policy: {},
        execution_count: 0,
        created_at: iso(created),
        updated_at: iso(created),
      })
      .select('id')
      .single()
    check(`flow ${f.name}`, { error })
    flowIds.push(row.id)
    const nodes = f.nodes.map((n) => ({
      flow_id: row.id,
      node_key: n.node_key,
      node_type: n.node_type,
      config: n.config,
      created_at: iso(created),
    }))
    check(`flow nodes ${f.name}`, await db.from('flow_nodes').insert(nodes))
  }
  const [intakeId, hoursId] = flowIds
  const runs = []
  const addRun = (flowId, spec, status, startOffsetMs, durationMs, nodeKey, reason) => {
    const startMs = new Date(spec.start).getTime() + startOffsetMs
    runs.push({
      flow_id: flowId,
      user_id: ownerId,
      account_id: accountId,
      contact_id: ctx.contactIds[spec.contactKey],
      conversation_id: ctx.convIds[spec.contactKey],
      status,
      current_node_key: nodeKey,
      vars: {},
      reprompt_count: 0,
      started_at: iso(startMs),
      last_advanced_at: iso(startMs + durationMs),
      ended_at: iso(startMs + durationMs),
      end_reason: reason,
    })
  }
  const current = THREADS.filter((t) => new Date(t.start) >= V_START_7 && ctx.convIds[t.contactKey])
  current.forEach((t, i) => {
    if (i < 10) addRun(intakeId, t, 'handed_off', 20_000, 9 * 60_000 + (i % 5) * 45_000, 'handoff', 'handoff_node')
    else if (i < 17) addRun(hoursId, t, 'completed', 35_000, 14_000 + (i % 4) * 2_000, 'end', 'reached_end')
    else if (i < 19) addRun(intakeId, t, 'paused_by_agent', 25_000, 3 * 60_000, 'ask_occasion', 'agent_replied')
  })
  const prev = THREADS.filter((t) => {
    const s = new Date(t.start)
    return s >= V_PREV_START_7 && s < V_PREV_END_7
  })
  prev.forEach((t, i) => {
    if (i < 7) addRun(intakeId, t, 'handed_off', 30_000, 11 * 60_000 + (i % 4) * 30_000, 'handoff', 'handoff_node')
    else addRun(hoursId, t, 'completed', 25_000, 12_000, 'end', 'reached_end')
  })
  check('flow_runs', await db.from('flow_runs').insert(runs))
  for (const id of flowIds) {
    const mine = runs.filter((r) => r.flow_id === id)
    const lastAt = mine.reduce((max, r) => (r.started_at > max ? r.started_at : max), mine[0].started_at)
    check('flow stats', await db.from('flows').update({ execution_count: mine.length, last_executed_at: lastAt }).eq('id', id))
  }
  console.log(`seeded ${FLOW_SPECS.length} flows, ${runs.length} flow runs (failed: ${runs.filter((r) => r.status === 'failed').length})`)
}

async function verifyDashboard() {
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { error: signInError } = await anon.auth.signInWithPassword({ email: DEMO.ownerEmail, password: DEMO.ownerPassword })
  if (signInError) throw new Error(`verify sign-in: ${signInError.message}`)
  for (const days of [7, 30]) {
    const { data, error } = await anon.rpc('dashboard_overview', { p_days: days, p_tz: DEMO.timeZone })
    if (error) throw new Error(`verify rpc ${days}: ${error.message}`)
    const k = data.kpis
    const r = data.replies
    console.log(`\n=== dashboard_overview (${days} days) ===`)
    console.log('attention:', JSON.stringify({ waiting: data.attention.waiting, oldest: data.attention.oldestWaitingSince, overTarget: data.attention.waitingOverTarget, unassigned: data.attention.unassigned, windowsClosing: data.attention.windowsClosing, failed: data.attention.failed }))
    console.log('queue:', data.attention.queue.map((q) => `${q.contactName} (${Math.round((Date.now() - new Date(q.waitingSince).getTime()) / 60000)}m, assigned=${q.assignedAgentId ? 'yes' : 'no'}, handedOff=${q.handedOff})`).join(' | '))
    console.log('failedMessages:', data.attention.failedMessages.map((f) => `${f.contactName}: ${f.errorCode} ${f.errorTitle}`).join(' | '))
    console.log('kpis:', JSON.stringify({ newConv: [k.newConversations, k.newConversationsPrevious], resolved: [k.resolved, k.resolvedPrevious], dealsWon: [k.dealsWon, k.dealsWonPrevious], wonValue: k.dealsWonValue, bcastDelivered: [k.broadcastDelivered, k.broadcastDeliveredPrevious], bcastRead: [k.broadcastRead, k.broadcastReadPrevious] }))
    console.log('replies:', JSON.stringify({ medianHuman: r.medianHuman, medianHumanPrevious: r.medianHumanPrevious, ai: r.ai }))
    console.log('team:', r.team.map((m) => `${m.name} [${m.role}/${m.presence}] open=${m.open} replies=${m.replies} median=${m.medianMinutes == null ? '—' : Math.round(m.medianMinutes * 100) / 100}`).join(' | '))
    console.log('pipeline stats:', JSON.stringify(data.pipeline.stats))
    console.log('stages:', data.pipeline.stages.map((s) => `${s.name}: ${s.dealCount} / ₹${s.totalValue}`).join(' | '))
    console.log('campaigns:', JSON.stringify({ latest: data.campaigns.latestBroadcast, autoRuns: data.campaigns.automationRuns, autoFailed: data.campaigns.automationFailed, flowFailed: data.campaigns.flowFailed, tplApproved: data.campaigns.templatesApproved, tplRejected: data.campaigns.templatesRejected }))
    console.log('setup:', JSON.stringify(data.setup))
  }
}

async function main() {
  const ctx = await ensureWorkspace()
  console.log(`reset removed ${ctx.removed} prior demo user(s); workspace account ${ctx.accountId}`)
  await seedMasters(ctx)
  await seedContacts(ctx)
  await seedThreads(ctx)
  await seedDeals(ctx)
  await seedBroadcasts(ctx)
  await seedAutomations(ctx)
  await seedFlows(ctx)
  console.log('\nDemo login:', DEMO.ownerEmail, '/', DEMO.ownerPassword)
  console.log('Staff login: rohan@sugarandcrumb.demo / StaffDemo2026! (also ananya@sugarandcrumb.demo)')
  await verifyDashboard()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
