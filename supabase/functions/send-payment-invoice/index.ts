import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { PDFDocument, rgb, StandardFonts } from 'npm:pdf-lib@1.17.1';

const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY') ?? '';

// Logo embedded as base64 — no external URL dependency
const LOGO_B64 = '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';

const LOGO_DATA_URI = `data:image/jpeg;base64,${LOGO_B64}`;

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function amountToWords(amount: number): string {
  const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  function convert(n: number): string {
    if (n === 0) return '';
    if (n < 20) return ones[n] + ' ';
    if (n < 100) return tens[Math.floor(n/10)] + (n%10 ? ' '+ones[n%10] : '') + ' ';
    if (n < 1000) return ones[Math.floor(n/100)] + ' Hundred ' + convert(n%100);
    if (n < 100000) return convert(Math.floor(n/1000)) + 'Thousand ' + convert(n%1000);
    if (n < 10000000) return convert(Math.floor(n/100000)) + 'Lakh ' + convert(n%100000);
    return convert(Math.floor(n/10000000)) + 'Crore ' + convert(n%10000000);
  }
  const rupees = Math.floor(amount);
  const paise  = Math.round((amount - rupees) * 100);
  let words = 'Rupees ' + convert(rupees).trim();
  if (paise > 0) words += ' and ' + convert(paise).trim() + ' Paise';
  return words + ' Only';
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`;
}

function inr(n: number): string { return n.toLocaleString('en-IN'); }

// ── PDF GENERATION ─────────────────────────────────────────────────────────────
async function buildPDF(d: {
  receiptNo: string; paymentDate: string; customerName: string; customerId: string;
  phone: string; city: string; schemeYear: number; paymentMonth: number; paymentYear: number;
  amount: number; paymentMethod: string; transactionRef: string | null;
  totalSchemeAmount: number; totalPaid: number; amountYetToBePaid: number; tenureLeft: number;
}): Promise<Uint8Array> {
  const doc   = await PDFDocument.create();
  const page  = doc.addPage([595, 842]); // A4
  const { width, height } = page.getSize();

  const bold    = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const navy   = rgb(0.102, 0.137, 0.494); // #1a237e
  const orange = rgb(0.902, 0.361, 0);     // #e65c00
  const gold   = rgb(1, 0.843, 0);         // #FFD700
  const white  = rgb(1, 1, 1);
  const black  = rgb(0, 0, 0);
  const gray   = rgb(0.4, 0.4, 0.4);
  const lgray  = rgb(0.73, 0.73, 0.73);

  const ML = 40; const MR = 40;
  const W  = width - ML - MR;
  let y    = height - 20;

  // ── Header background ──
  page.drawRectangle({ x: ML, y: y - 76, width: W, height: 76, color: navy });

  // Logo
  try {
    const logoBytes = Uint8Array.from(atob(LOGO_B64), c => c.charCodeAt(0));
    const logoImg   = await doc.embedJpg(logoBytes);
    page.drawImage(logoImg, { x: ML + 6, y: y - 70, width: 60, height: 60 });
  } catch (_) { /* skip if embed fails */ }

  // Company name + details
  page.drawText('SRI VEERA FIREWORKS, SIVAKASI', { x: ML + 74, y: y - 20, size: 13, font: bold, color: white });
  page.drawText('1/204-6, NH-07, R.R NAGAR, VIRUDHUNAGAR DISTRICT (TN) 626204.', { x: ML + 74, y: y - 34, size: 7.5, font: regular, color: white });
  page.drawText('LICENSE NUMBER: E/SS/TN/24/345 (E126330)', { x: ML + 74, y: y - 45, size: 7.5, font: regular, color: white });
  page.drawText('GSTIN: 33GWUPS8883M1Z1', { x: ML + 74, y: y - 56, size: 7.5, font: regular, color: white });
  y -= 76;

  // ── Scheme title bar ──
  page.drawRectangle({ x: ML, y: y - 22, width: W, height: 22, color: orange });
  page.drawText(`Gilli Diwali Chit Fund Scheme${d.schemeYear}- Payment Receipt`, { x: ML + W/2 - 130, y: y - 15, size: 11, font: bold, color: white });
  y -= 22;

  // ── Text truncation helper ──
  const clip = (s: string, max: number) => s && s.length > max ? s.slice(0, max - 1) + '\u2026' : (s || '');

  // Extract city from full address (take last comma-separated segment, or truncate)
  const cityDisplay = (() => {
    const c = (d.city || '').trim();
    if (c.length <= 20) return c;
    const parts = c.split(',');
    const last = parts[parts.length - 1].trim();
    return last.length > 2 ? last : clip(c, 20);
  })();

  // ── Info rows helper ──
  const drawRow = (label: string, val: string, label2: string, val2: string, rowY: number) => {
    page.drawLine({ start:{x:ML,y:rowY}, end:{x:ML+W,y:rowY}, thickness:0.5, color:lgray, dashArray:[3,3] });
    page.drawText(clip(label, 26), { x: ML+4, y: rowY-13, size: 8.5, font: regular, color: navy });
    page.drawText(clip(val, 22),   { x: ML+W*0.32, y: rowY-13, size: 8.5, font: bold, color: navy });
    page.drawLine({ start:{x:ML+W*0.56,y:rowY}, end:{x:ML+W*0.56,y:rowY-20}, thickness:0.5, color:lgray });
    page.drawText(clip(label2, 22),{ x: ML+W*0.58, y: rowY-13, size: 8.5, font: regular, color: navy });
    page.drawText(clip(val2, 20),  { x: ML+W*0.78, y: rowY-13, size: 8.5, font: bold, color: navy });
    return rowY - 20;
  };

  const amountWords   = amountToWords(d.amount);
  const monthName     = MONTHS[d.paymentMonth - 1];
  const formattedDate = formatDate(d.paymentDate);

  y = drawRow('Receipt Number', d.receiptNo, 'Date', formattedDate, y);
  y = drawRow('Customer Name', clip(d.customerName, 22), 'Customer ID', d.customerId, y);
  y = drawRow('Contact No.', d.phone, 'City', cityDisplay, y);
  y = drawRow('For Payment of', `${d.schemeYear} Diwali Scheme`, 'Paid for Month of', `${monthName} ${d.paymentYear}`, y);
  y = drawRow('Amount (in words)', clip(amountWords, 22), 'Scheme Amount', `Rs.${inr(d.amount)}`, y);
  page.drawLine({ start:{x:ML,y}, end:{x:ML+W,y}, thickness:0.5, color:lgray, dashArray:[3,3] });

  // ── Section headers ──
  y -= 2;
  page.drawRectangle({ x: ML, y: y-20, width: W/2, height: 20, color: orange });
  page.drawRectangle({ x: ML+W/2, y: y-20, width: W/2, height: 20, color: orange });
  page.drawText('PAYMENT METHOD', { x: ML + W/4 - 40, y: y-14, size: 10, font: bold, color: white });
  page.drawText('TENURE',         { x: ML + W*0.75 - 20, y: y-14, size: 10, font: bold, color: white });
  y -= 20;

  const isOnline = !['Cash','Bank','Debit Card','Credit Card'].includes(d.paymentMethod);
  const methods = [
    ['Online Pay Via (GPay/PhonePe/UPI/etc)', isOnline ? d.paymentMethod : '-'],
    ['Bank Transfer (Online)', d.paymentMethod === 'Bank' ? (d.transactionRef || 'Yes') : '-'],
    ['Cash', d.paymentMethod === 'Cash' ? 'Yes' : '-'],
    ['Debit Card / Credit card', ['Debit Card','Credit Card'].includes(d.paymentMethod) ? 'Yes' : '-'],
  ];
  const tenure = [
    ['Total Scheme Amount', `Rs.${inr(d.totalSchemeAmount)}`],
    ['Amount Paid',         `Rs.${inr(d.totalPaid)}`],
    ['Amount yet to be paid', `Rs.${inr(d.amountYetToBePaid)}`],
    ['Tenure left',         String(d.tenureLeft).padStart(2,'0')],
  ];

  for (let i = 0; i < 4; i++) {
    page.drawLine({ start:{x:ML,y}, end:{x:ML+W,y}, thickness:0.5, color:lgray, dashArray:[3,3] });
    page.drawText(methods[i][0], { x: ML+4, y: y-13, size: 8, font: regular, color: navy });
    page.drawText(methods[i][1], { x: ML+W*0.38, y: y-13, size: 8, font: bold, color: navy });
    page.drawLine({ start:{x:ML+W*0.56,y}, end:{x:ML+W*0.56,y:y-20}, thickness:0.5, color:lgray });
    page.drawText(tenure[i][0],  { x: ML+W*0.58, y: y-13, size: 8, font: regular, color: navy });
    page.drawText(tenure[i][1],  { x: ML+W*0.82, y: y-13, size: 8, font: bold, color: navy });
    y -= 20;
  }
  page.drawLine({ start:{x:ML,y}, end:{x:ML+W,y}, thickness:0.5, color:lgray });

  // ── Customer care + Signature ──
  y -= 4;
  page.drawText('Gilli Customer Care Number', { x: ML+4, y: y-12, size: 9, font: bold, color: navy });
  page.drawText('+91 83000 577 11', { x: ML+4, y: y-24, size: 8, font: regular, color: navy });
  page.drawText('+91 83000 577 22', { x: ML+4, y: y-34, size: 8, font: regular, color: navy });
  page.drawText('+91 80000 577 33', { x: ML+4, y: y-44, size: 8, font: regular, color: navy });
  page.drawLine({ start:{x:ML+W/2,y:y+2}, end:{x:ML+W/2,y:y-56}, thickness:0.5, color:lgray });
  page.drawText('Signature with Seal', { x: ML+W*0.65, y: y-44, size: 9, font: regular, color: navy });

  // Try embed logo as seal
  try {
    const logoBytes = Uint8Array.from(atob(LOGO_B64), c => c.charCodeAt(0));
    const logoImg   = await doc.embedJpg(logoBytes);
    page.drawImage(logoImg, { x: ML+W*0.65, y: y-38, width: 44, height: 34 });
  } catch (_) {}

  y -= 60;
  page.drawLine({ start:{x:ML,y}, end:{x:ML+W,y}, thickness:0.5, color:lgray });

  // ── Footer bar ──
  page.drawRectangle({ x: ML, y: y-22, width: W, height: 22, color: gold });
  page.drawText('For More Details visit: www.sriveerafireworks.com', { x: ML+W/2-105, y: y-15, size: 10, font: bold, color: navy });

  return doc.save();
}

// ── HTML EMAIL ─────────────────────────────────────────────────────────────────
function buildHTML(d: {
  receiptNo: string; paymentDate: string; customerName: string; customerId: string;
  phone: string; city: string; schemeYear: number; paymentMonth: number; paymentYear: number;
  amount: number; paymentMethod: string; transactionRef: string | null;
  totalSchemeAmount: number; totalPaid: number; amountYetToBePaid: number; tenureLeft: number;
}): string {
  const amountWords   = amountToWords(d.amount);
  const monthName     = MONTHS[d.paymentMonth - 1];
  const formattedDate = formatDate(d.paymentDate);

  const isOnline = !['Cash','Bank','Debit Card','Credit Card'].includes(d.paymentMethod);
  const isCash   = d.paymentMethod === 'Cash';
  const isBank   = d.paymentMethod === 'Bank';
  const isCard   = ['Debit Card','Credit Card'].includes(d.paymentMethod);

  const upiVal  = isOnline ? d.paymentMethod : '-';
  const cashVal = isCash   ? '&#10003;' : '-';
  const bankVal = isBank   ? (d.transactionRef || '&#10003;') : '-';
  const cardVal = isCard   ? '&#10003;' : '-';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>Payment Receipt</title>
<style>
body{margin:0;padding:20px;background:#e8ecf0;font-family:Arial,Helvetica,sans-serif;}
.receipt{max-width:640px;margin:0 auto;background:#fff;border:2px solid #1a237e;border-radius:3px;overflow:hidden;}
.hdr{background:#1a237e;padding:12px 16px;display:flex;align-items:center;gap:14px;}
.hdr img{width:72px;height:72px;border-radius:4px;object-fit:contain;background:#fff;flex-shrink:0;}
.hdr-text{color:#fff;}
.hdr-name{font-size:20px;font-weight:bold;font-style:italic;margin-bottom:4px;}
.hdr-addr{font-size:11px;font-style:italic;line-height:1.6;}
.scheme-bar{background:#e65c00;text-align:center;padding:7px 16px;}
.scheme-bar span{color:#fff;font-weight:bold;font-style:italic;font-size:14.5px;}
table.info{width:100%;border-collapse:collapse;}
table.info td{padding:7px 12px;font-size:12.5px;border-bottom:1px dashed #bbb;color:#1a237e;}
table.info .lbl{font-style:italic;width:28%;}
table.info .val{font-weight:bold;width:24%;border-right:1px solid #ccc;}
table.info .lbl2{font-style:italic;width:22%;padding-left:14px;}
table.info .val2{font-weight:bold;}
table.mt{width:100%;border-collapse:collapse;}
table.mt .sec td{background:#e65c00;color:#fff;font-weight:bold;font-style:italic;font-size:13px;text-align:center;padding:6px 10px;border:none;}
table.mt .sec .l{border-right:2px solid #fff;}
table.mt td{padding:6px 12px;font-size:12px;border-bottom:1px dashed #bbb;color:#1a237e;}
table.mt .ml{font-style:italic;width:44%;border-right:1px dashed #bbb;}
table.mt .mv{font-weight:bold;width:8%;border-right:1px solid #ccc;}
table.mt .tl{font-style:italic;width:28%;padding-left:14px;}
table.mt .tv{font-weight:bold;}
.bot{display:flex;border-top:1px dashed #bbb;}
.care{flex:1;padding:10px 14px;border-right:1px dashed #bbb;}
.care p{margin:0;font-style:italic;color:#1a237e;font-size:12px;line-height:1.9;}
.care .ct{font-size:13px;font-weight:bold;}
.sig{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 14px;}
.sig img{width:72px;height:58px;object-fit:contain;}
.sig span{font-style:italic;color:#1a237e;font-size:12px;margin-top:4px;}
.foot{background:#FFD700;text-align:center;padding:7px 16px;}
.foot span{font-style:italic;font-weight:bold;font-size:13px;color:#1a237e;}
.foot a{color:#1a237e;text-decoration:none;font-weight:900;}
</style></head><body>
<div class="receipt">
  <div class="hdr">
    <img src="cid:logo" alt="Sri Veera Fireworks"/>
    <div class="hdr-text">
      <div class="hdr-name">SRI VEERA FIREWORKS, SIVAKASI</div>
      <div class="hdr-addr">1/204-6, NH-07, R.R NAGAR, VIRUDHUNAGAR DISTRICT (TN) 626204.<br/>LICENSE NUMBER: E/SS/TN/24/345 (E126330)<br/>GSTIN: 33GWUPS8883M1Z1</div>
    </div>
  </div>
  <div class="scheme-bar"><span>Gilli Diwali Chit Fund Scheme${d.schemeYear}- Payment Receipt</span></div>
  <table class="info">
    <tr><td class="lbl"><i>Receipt Number</i></td><td class="val"><b>${d.receiptNo}</b></td><td class="lbl2"><i>Date</i></td><td class="val2"><b>${formattedDate}</b></td></tr>
    <tr><td class="lbl"><i>Customer Name</i></td><td class="val"><b>${d.customerName}</b></td><td class="lbl2"><i>Customer ID</i></td><td class="val2"><b>${d.customerId}</b></td></tr>
    <tr><td class="lbl"><i>Contact No.</i></td><td class="val"><b>${d.phone}</b></td><td class="lbl2"><i>City</i></td><td class="val2"><b>${d.city}</b></td></tr>
    <tr><td class="lbl"><i>For Payment of</i></td><td class="val"><b>${d.schemeYear} Diwali Chit Fund Scheme</b></td><td class="lbl2"><i>Paid for the Month of</i></td><td class="val2"><b>${monthName} ${d.paymentYear}</b></td></tr>
    <tr><td class="lbl"><i>Payment Amount &#8377; (in words)</i></td><td class="val"><b>${amountWords}</b></td><td class="lbl2"><i>Scheme Amount</i></td><td class="val2"><b>&#8377;${inr(d.amount)}</b></td></tr>
  </table>
  <table class="mt">
    <tr class="sec"><td class="l" colspan="2">PAYMENT METHOD</td><td colspan="2">TENURE</td></tr>
    <tr><td class="ml"><i>Online Pay Via&hellip;(GPay, PhonePe, Paytm, UPI, etc)</i></td><td class="mv"><b>${upiVal}</b></td><td class="tl"><i>Total Scheme Amount</i></td><td class="tv"><b>&#8377; ${inr(d.totalSchemeAmount)}</b></td></tr>
    <tr><td class="ml"><i>Bank Transfer (Online)</i></td><td class="mv"><b>${bankVal}</b></td><td class="tl"><i>Amount Paid</i></td><td class="tv"><b>&#8377; ${inr(d.totalPaid)}</b></td></tr>
    <tr><td class="ml"><i>Cash</i></td><td class="mv"><b>${cashVal}</b></td><td class="tl"><i>Amount yet to be paid</i></td><td class="tv"><b>&#8377;${inr(d.amountYetToBePaid)}</b></td></tr>
    <tr><td class="ml"><i>Debit Card / Credit card</i></td><td class="mv"><b>${cardVal}</b></td><td class="tl"><i>Tenure left</i></td><td class="tv"><b>${String(d.tenureLeft).padStart(2,'0')}</b></td></tr>
  </table>
  <div class="bot">
    <div class="care"><p><span class="ct">Gilli Customer Care Number</span><br/>+91 83000 577 11<br/>+91 83000 577 22<br/>+91 80000 577 33</p></div>
    <div class="sig"><img src="cid:logo" alt="Seal"/><span>Signature with Seal</span></div>
  </div>
  <div class="foot"><span>For More Details visit: <a href="https://www.sriveerafireworks.com">www.sriveerafireworks.com</a></span></div>
</div>
</body></html>`;
}

// ── SERVE ──────────────────────────────────────────────────────────────────────
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*' } });
  }

  try {
    const body = await req.json();
    const {
      customerEmail, customerName, customerId,
      phone = '', city = '',
      paymentMonth, paymentYear, amount, paymentMethod,
      transactionRef = null, paymentDate,
      totalPaid, paidMonths, totalMonths, monthlyAmount,
      bonusAmount = 0, schemeYear, receiptNo,
    } = body;

    if (!customerEmail) return new Response(JSON.stringify({ error: 'No email' }), { status: 400 });

    const totalSchemeAmount = monthlyAmount * totalMonths + bonusAmount;
    const amountYetToBePaid = Math.max(0, totalSchemeAmount - totalPaid);
    const tenureLeft        = Math.max(0, totalMonths - paidMonths);

    const receiptData = {
      receiptNo, paymentDate, customerName, customerId, phone, city,
      schemeYear: schemeYear || (paymentYear + 1),
      paymentMonth, paymentYear, amount, paymentMethod, transactionRef,
      totalSchemeAmount, totalPaid, amountYetToBePaid, tenureLeft,
    };

    const [html, pdfBytes] = await Promise.all([
      buildHTML(receiptData),
      buildPDF(receiptData),
    ]);

    const pdfB64     = btoa(String.fromCharCode(...pdfBytes));
    const monthName  = MONTHS[paymentMonth - 1];
    const pdfName    = `Receipt_${customerId}_${monthName}_${paymentYear}.pdf`;

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Sri Veera Fireworks - Gilli Scheme', email: 'noreply@sriveerafireworks.com' },
        to: [{ email: customerEmail, name: customerName }],
        subject: `Payment Receipt - ${monthName} ${paymentYear} | ${customerId} | Sri Veera Fireworks`,
        htmlContent: html,
        attachment: [
          { content: pdfB64, name: pdfName },
          { content: LOGO_B64, name: 'logo.jpg', contentId: 'logo' },
        ],
      }),
    });

    if (!brevoRes.ok) {
      const detail = await brevoRes.text();
      console.error('Brevo error:', detail);
      return new Response(JSON.stringify({ error: 'Email failed', detail }), { status: 500 });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    console.error('Edge function error:', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
