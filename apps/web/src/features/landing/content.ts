/**
 * The landing page's words and examples, in one place. Every person, shop and amount here
 * is made up.
 */

/** The scattered messages and receipts in the opening, and the records each one becomes. */
export const EVIDENCE = [
  {
    kind: "M-Pesa message",
    body: "SKE3H8Q2LM Confirmed. Ksh2,450.00 paid to NAIVAS WESTGATE on 14/11/26 at 6:42 PM.",
    place: "left-[2%] top-[20%] -rotate-6",
    depth: 0.6,
  },
  {
    kind: "Receipt photo",
    body: "Java House, Kimathi St. Total KES 1,180.00",
    place: "right-[3%] top-[16%] rotate-3",
    depth: 1,
  },
  {
    kind: "Withholding certificate",
    body: "PDF, 1 page. Tax withheld KES 9,000.00",
    place: "left-[3%] bottom-[6%] rotate-2",
    depth: 0.8,
  },
  {
    kind: "Bank message",
    body: "Received KES 35,000.00 from WANJIKU DESIGNS LTD.",
    place: "right-[3%] bottom-[5%] -rotate-3",
    depth: 0.5,
  },
  {
    kind: "Payslip",
    body: "October. Net pay KES 84,300.00",
    place: "right-[24%] top-[9%] rotate-6",
    depth: 1.2,
  },
];

export const LEDGER = [
  {
    name: "Naivas Westgate",
    category: "Groceries",
    amount: "-2,450.00",
    state: "Confirmed",
  },
  {
    name: "Java House",
    category: "Client meeting",
    amount: "-1,180.00",
    state: "Needs a look",
  },
  {
    name: "Wanjiku Designs",
    category: "Client payment",
    amount: "+35,000.00",
    state: "Confirmed",
  },
  {
    name: "Withholding tax",
    category: "Tax withheld",
    amount: "9,000.00",
    state: "Confirmed",
  },
  {
    name: "October salary",
    category: "Salary",
    amount: "+84,300.00",
    state: "Confirmed",
  },
];

export const RIBBON = [
  "M-Pesa messages",
  "Receipt photos",
  "Bank statements",
  "Payslips",
  "Withholding certificates",
  "PDFs",
  "Telegram",
];

export const STEPS = [
  {
    number: "01",
    title: "Send",
    text: "Forward an M-Pesa message, take a photo of a receipt or drop in a PDF. On the web, or in a Telegram chat.",
    detail: ["Photo", "PDF", "Message"],
  },
  {
    number: "02",
    title: "Read",
    text: "It picks out the amount, the date and who it was with, and sorts the payment by what it was for, using what you chose before.",
    detail: ["Date", "Amount", "Paid to", "Code"],
  },
  {
    number: "03",
    title: "Check",
    text: "Anything it is not sure of waits under Needs a look. Say it is right, or fix it, with one tap. It never decides for you what is taxable.",
    detail: ["Confirm", "Correct"],
  },
  {
    number: "04",
    title: "Keep",
    text: "Every record keeps the message or receipt it came from. At filing time, your numbers come grouped the way the KRA iTax return asks for them.",
    detail: ["Records", "Originals", "KRA summary"],
  },
];

/** The message in the reading section, cut into the parts the app takes from it. */
export const MESSAGE: ({ text: string } | { text: string; field: string })[] = [
  { text: "SKE3H8Q2LM", field: "code" },
  { text: " Confirmed. " },
  { text: "Ksh2,450.00", field: "amount" },
  { text: " paid to " },
  { text: "NAIVAS WESTGATE", field: "paid-to" },
  { text: " on " },
  { text: "14/11/26", field: "date" },
  {
    text: " at 6:42 PM. New M-PESA balance is Ksh18,210.50. Transaction cost, ",
  },
  { text: "Ksh0.00", field: "fee" },
  { text: "." },
];

export const FIELDS = [
  { id: "amount", label: "Amount", value: "KES 2,450.00 out" },
  { id: "paid-to", label: "Paid to", value: "Naivas Westgate" },
  { id: "date", label: "Date", value: "14 November 2026" },
  { id: "code", label: "M-Pesa code", value: "SKE3H8Q2LM" },
  { id: "fee", label: "Fee", value: "KES 0.00" },
];

export const PROMISES = [
  {
    title: "Yours before anyone else's.",
    text: "Receipts and messages are encrypted before they are stored, so the company that stores them only ever holds scrambled bytes. Only you can open them.",
    tone: "ink",
  },
  {
    title: "Asked before any AI reads it.",
    text: "Most messages are read without AI. When AI would help, you are asked first, told which company it is and where, and you can change your mind on the Account page.",
    tone: "pumpkin",
  },
  {
    title: "Nothing changes without your tap.",
    text: "The assistant can suggest a change, but nothing happens until you tap to confirm it.",
    tone: "paper",
  },
  {
    title: "Leave with everything.",
    text: "Export your records, or delete them. Financial records are personal data under the Data Protection Act, 2019, and they belong to you.",
    tone: "flax",
  },
];

export const FIGURES = [
  {
    value: 6,
    label: "kinds of message and receipt it reads",
    note: "M-Pesa, statements, receipts, payslips, certificates and plain notes",
  },
  {
    value: 2,
    label: "places to send them",
    note: "The web app, and a Telegram chat",
  },
  {
    value: 256,
    label: "bit encryption on every file",
    note: "Before anything is stored",
  },
  {
    value: 24,
    label: "hours a suggestion waits",
    note: "Then it expires, unconfirmed",
  },
];

export const QUESTIONS = [
  {
    q: "What does it do?",
    a: "You forward your M-Pesa and bank messages, and send photos of receipts. Jalada AI writes each one down as a record: how much, when, who with, and what it was for. You can see where your money went each month, and when it is time to file with KRA, your numbers are ready.",
  },
  {
    q: "Who is it for?",
    a: "People in Kenya who keep their own money records: freelancers, salaried people with a side income, small traders, and anyone whose business and household money share one M-Pesa line.",
  },
  {
    q: "Does it file my tax return?",
    a: "No. It keeps your records and, at filing time, gives you a KRA summary: your numbers grouped the way the KRA iTax return asks for them. You, or whoever files for you, file the return.",
  },
  {
    q: "What if it reads something wrong?",
    a: "Anything it is not sure of waits under Needs a look instead of going into your records, and you say it is right or fix it. A photo too blurred to read is sent back to you to type in, never guessed.",
  },
  {
    q: "Can I use it from Telegram?",
    a: "Yes. Link your chat on the Account page, then forward messages and photos to the bot. Ask it a question by ending your message with a question mark.",
  },
  {
    q: "Can I take my records with me?",
    a: "Yes. Download everything, or delete your account and everything in it.",
  },
];
