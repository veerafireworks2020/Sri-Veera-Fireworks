import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const BREVO_API_KEY = Deno.env.get('BREVO_API_KEY') ?? '';
const LOGO_URL      = 'https://www.sriveerafireworks.com/logo.jpeg';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function amountToWords(amount: number): string {
  const ones = [
    '','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
    'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
    'Seventeen','Eighteen','Nineteen',
  ];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

  function convert(n: number): string {
    if (n === 0) return '';
    if (n < 20) return ones[n] + ' ';
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '') + ' ';
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred ' + convert(n % 100);
    if (n < 100000) return convert(Math.floor(n / 1000)) + 'Thousand ' + convert(n % 1000);
    if (n < 10000000) return convert(Math.floor(n / 100000)) + 'Lakh ' + convert(n % 100000);
    return convert(Math.floor(n / 10000000)) + 'Crore ' + convert(n % 10000000);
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
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${d.getFullYear()}`;
}

function inr(n: number): string {
  return n.toLocaleString('en-IN');
}

function buildHTML(d: {
  receiptNo: string;
  paymentDate: string;
  customerName: string;
  customerId: string;
  phone: string;
  city: string;
  schemeYear: number;
  paymentMonth: number;
  paymentYear: number;
  amount: number;
  paymentMethod: string;
  transactionRef: string | null;
  totalSchemeAmount: number;
  totalPaid: number;
  amountYetToBePaid: number;
  tenureLeft: number;
}): string {
  const amountWords   = amountToWords(d.amount);
  const monthName     = MONTHS[d.paymentMonth - 1];
  const formattedDate = formatDate(d.paymentDate);

  const isOnline = !['Cash', 'Bank', 'Debit Card', 'Credit Card'].includes(d.paymentMethod);
  const isCash   = d.paymentMethod === 'Cash';
  const isBank   = d.paymentMethod === 'Bank';
  const isCard   = ['Debit Card', 'Credit Card'].includes(d.paymentMethod);

  const upiVal  = isOnline ? d.paymentMethod : '-';
  const cashVal = isCash   ? '&#10003;' : '-';
  const bankVal = isBank   ? (d.transactionRef || '&#10003;') : '-';
  const cardVal = isCard   ? '&#10003;' : '-';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Payment Receipt</title>
<style>
body{margin:0;padding:20px;background:#e8ecf0;font-family:Arial,Helvetica,sans-serif;}
.receipt{max-width:640px;margin:0 auto;background:#fff;border:2px solid #1a237e;border-radius:3px;overflow:hidden;}
.hdr{background:#1a237e;padding:12px 16px;display:flex;align-items:center;gap:14px;}
.hdr img{width:72px;height:72px;border-radius:4px;object-fit:contain;background:#fff;flex-shrink:0;}
.hdr-text{color:#fff;}
.hdr-name{font-size:20px;font-weight:bold;font-style:italic;letter-spacing:.5px;margin-bottom:4px;}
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
</style>
</head>
<body>
<div class="receipt">

  <div class="hdr">
    <img src="${LOGO_URL}" alt="Sri Veera Fireworks"/>
    <div class="hdr-text">
      <div class="hdr-name">SRI VEERA FIREWORKS, SIVAKASI</div>
      <div class="hdr-addr">
        1/204-6, NH-07, R.R NAGAR, VIRUDHUNAGAR DISTRICT (TN) 626204.<br/>
        LICENSE NUMBER: E/SS/TN/24/345 (E126330)<br/>
        GSTIN: 33GWUPS8883M1Z1
      </div>
    </div>
  </div>

  <div class="scheme-bar">
    <span>Gilli Diwali Chit Fund Scheme${d.schemeYear}- Payment Receipt</span>
  </div>

  <table class="info">
    <tr>
      <td class="lbl"><i>Receipt Number</i></td>
      <td class="val"><b>${d.receiptNo}</b></td>
      <td class="lbl2"><i>Date</i></td>
      <td class="val2"><b>${formattedDate}</b></td>
    </tr>
    <tr>
      <td class="lbl"><i>Customer Name</i></td>
      <td class="val"><b>${d.customerName}</b></td>
      <td class="lbl2"><i>Customer ID</i></td>
      <td class="val2"><b>${d.customerId}</b></td>
    </tr>
    <tr>
      <td class="lbl"><i>Contact No.</i></td>
      <td class="val"><b>${d.phone}</b></td>
      <td class="lbl2"><i>City</i></td>
      <td class="val2"><b>${d.city}</b></td>
    </tr>
    <tr>
      <td class="lbl"><i>For Payment of</i></td>
      <td class="val"><b>${d.schemeYear} Diwali Chit Fund Scheme</b></td>
      <td class="lbl2"><i>Paid for the Month of</i></td>
      <td class="val2"><b>${monthName} ${d.paymentYear}</b></td>
    </tr>
    <tr>
      <td class="lbl"><i>Payment Amount &#8377; (in words)</i></td>
      <td class="val"><b>${amountWords}</b></td>
      <td class="lbl2"><i>Scheme Amount</i></td>
      <td class="val2"><b>&#8377;${inr(d.amount)}</b></td>
    </tr>
  </table>

  <table class="mt">
    <tr class="sec">
      <td class="l" colspan="2">PAYMENT METHOD</td>
      <td colspan="2">TENURE</td>
    </tr>
    <tr>
      <td class="ml"><i>Online Pay Via&hellip;(GPay, PhonePe, Paytm, UPI, etc)</i></td>
      <td class="mv"><b>${upiVal}</b></td>
      <td class="tl"><i>Total Scheme Amount</i></td>
      <td class="tv"><b>&#8377; ${inr(d.totalSchemeAmount)}</b></td>
    </tr>
    <tr>
      <td class="ml"><i>Bank Transfer (Online)</i></td>
      <td class="mv"><b>${bankVal}</b></td>
      <td class="tl"><i>Amount Paid</i></td>
      <td class="tv"><b>&#8377; ${inr(d.totalPaid)}</b></td>
    </tr>
    <tr>
      <td class="ml"><i>Cash</i></td>
      <td class="mv"><b>${cashVal}</b></td>
      <td class="tl"><i>Amount yet to be paid</i></td>
      <td class="tv"><b>&#8377;${inr(d.amountYetToBePaid)}</b></td>
    </tr>
    <tr>
      <td class="ml"><i>Debit Card / Credit card</i></td>
      <td class="mv"><b>${cardVal}</b></td>
      <td class="tl"><i>Tenure left</i></td>
      <td class="tv"><b>${String(d.tenureLeft).padStart(2, '0')}</b></td>
    </tr>
  </table>

  <div class="bot">
    <div class="care">
      <p>
        <span class="ct">Gilli Customer Care Number</span><br/>
        +91 83000 577 11<br/>
        +91 83000 577 22<br/>
        +91 80000 577 33
      </p>
    </div>
    <div class="sig">
      <img src="${LOGO_URL}" alt="Seal"/>
      <span>Signature with Seal</span>
    </div>
  </div>

  <div class="foot">
    <span>For More Details visit: <a href="https://www.sriveerafireworks.com">www.sriveerafireworks.com</a></span>
  </div>

</div>
</body>
</html>`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
    });
  }

  try {
    const body = await req.json();
    const {
      customerEmail,
      customerName,
      customerId,
      phone          = '',
      city           = '',
      paymentMonth,
      paymentYear,
      amount,
      paymentMethod,
      transactionRef = null,
      paymentDate,
      totalPaid,
      paidMonths,
      totalMonths,
      monthlyAmount,
      bonusAmount    = 0,
      schemeYear,
      receiptNo,
    } = body;

    if (!customerEmail) {
      return new Response(JSON.stringify({ error: 'No customer email' }), { status: 400 });
    }

    const totalSchemeAmount   = monthlyAmount * totalMonths + bonusAmount;
    const amountYetToBePaid   = Math.max(0, totalSchemeAmount - totalPaid);
    const tenureLeft          = Math.max(0, totalMonths - paidMonths);

    const html = buildHTML({
      receiptNo,
      paymentDate,
      customerName,
      customerId,
      phone,
      city,
      schemeYear:   schemeYear || (paymentYear + 1),
      paymentMonth,
      paymentYear,
      amount,
      paymentMethod,
      transactionRef,
      totalSchemeAmount,
      totalPaid,
      amountYetToBePaid,
      tenureLeft,
    });

    const monthName = MONTHS[paymentMonth - 1];

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name:  'Sri Veera Fireworks – Gilli Scheme',
          email: 'noreply@sriveerafireworks.com',
        },
        to: [{ email: customerEmail, name: customerName }],
        subject: `Payment Receipt – ${monthName} ${paymentYear} | ${customerId} | Sri Veera Fireworks`,
        htmlContent: html,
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
