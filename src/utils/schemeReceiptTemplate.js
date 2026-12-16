/**
 * Generates the HTML for the Gilli Diwali Chit Fund Scheme payment receipt.
 * Matches the PDF receipt format exactly.
 *
 * @param {object} data
 * @param {string} data.receiptNo         - e.g. "20260001"
 * @param {string} data.paymentDate       - ISO or "DD-MM-YYYY"
 * @param {string} data.customerName
 * @param {string} data.customerId        - e.g. "GCF-1112"
 * @param {string} data.phone
 * @param {string} data.city
 * @param {number} data.schemeYear        - e.g. 2027
 * @param {number} data.paymentMonth      - 1–12
 * @param {number} data.paymentYear       - e.g. 2026
 * @param {number} data.amount            - this payment amount
 * @param {string} data.paymentMethod     - "Cash" | "UPI" | "G-Pay" | "Bank" | "PhonePe" | "Paytm" | ...
 * @param {string|null} data.transactionRef
 * @param {number} data.totalSchemeAmount - monthlyAmount × totalMonths + bonus
 * @param {number} data.totalPaid         - cumulative paid so far (including this payment)
 * @param {number} data.amountYetToBePaid
 * @param {number} data.tenureLeft        - months remaining
 * @param {string} data.logoUrl           - absolute URL to the logo image
 */

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

function amountToWords(amount) {
  const ones = [
    '','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
    'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
    'Seventeen','Eighteen','Nineteen',
  ];
  const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

  function convert(n) {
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

function formatDate(dateStr) {
  if (!dateStr) return '';
  // already DD-MM-YYYY
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const dd   = String(d.getDate()).padStart(2, '0');
  const mm   = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function buildSchemeReceiptHTML(data) {
  const {
    receiptNo,
    paymentDate,
    customerName,
    customerId,
    phone,
    city,
    schemeYear,
    paymentMonth,
    paymentYear,
    amount,
    paymentMethod,
    transactionRef,
    totalSchemeAmount,
    totalPaid,
    amountYetToBePaid,
    tenureLeft,
    logoUrl,
  } = data;

  const amountWords   = amountToWords(amount);
  const monthName     = MONTHS[paymentMonth - 1];
  const formattedDate = formatDate(paymentDate);

  // Determine which payment method row gets the value
  const isOnline = !['Cash', 'Bank', 'Debit Card', 'Credit Card'].includes(paymentMethod);
  const isCash   = paymentMethod === 'Cash';
  const isBank   = paymentMethod === 'Bank';
  const isCard   = ['Debit Card', 'Credit Card'].includes(paymentMethod);

  const upiVal  = isOnline ? paymentMethod : '-';
  const cashVal = isCash   ? '&#10003;'   : '-';
  const bankVal = isBank   ? (transactionRef || '&#10003;') : '-';
  const cardVal = isCard   ? '&#10003;'   : '-';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Payment Receipt</title>
<style>
  body {
    margin: 0; padding: 20px;
    background: #e8ecf0;
    font-family: Arial, Helvetica, sans-serif;
  }
  .receipt {
    max-width: 640px;
    margin: 0 auto;
    background: #fff;
    border: 2px solid #1a237e;
    border-radius: 3px;
    overflow: hidden;
  }

  /* ── Header ── */
  .hdr {
    background: #1a237e;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .hdr-logo {
    width: 72px;
    height: 72px;
    border-radius: 4px;
    object-fit: contain;
    background: #fff;
    flex-shrink: 0;
  }
  .hdr-text { color: #fff; }
  .hdr-name {
    font-size: 20px;
    font-weight: bold;
    font-style: italic;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  .hdr-addr {
    font-size: 11px;
    font-style: italic;
    line-height: 1.6;
  }

  /* ── Scheme title bar ── */
  .scheme-bar {
    background: #e65c00;
    text-align: center;
    padding: 7px 16px;
  }
  .scheme-bar span {
    color: #fff;
    font-weight: bold;
    font-style: italic;
    font-size: 14.5px;
  }

  /* ── Info rows ── */
  .info-table {
    width: 100%;
    border-collapse: collapse;
  }
  .info-table td {
    padding: 7px 12px;
    font-size: 12.5px;
    border-bottom: 1px dashed #bbb;
    color: #1a237e;
  }
  .info-table .lbl  { font-style: italic; width: 28%; }
  .info-table .val  { font-weight: bold;  width: 24%; border-right: 1px solid #ccc; }
  .info-table .lbl2 { font-style: italic; width: 22%; padding-left: 14px; }
  .info-table .val2 { font-weight: bold; }

  /* ── Section header row ── */
  .sec-hdr td {
    background: #e65c00;
    color: #fff;
    font-weight: bold;
    font-style: italic;
    font-size: 13px;
    text-align: center;
    padding: 6px 10px;
    border: none;
  }
  .sec-hdr .left-sec { border-right: 2px solid #fff; }

  /* ── Method / tenure rows ── */
  .mt-table {
    width: 100%;
    border-collapse: collapse;
  }
  .mt-table td {
    padding: 6px 12px;
    font-size: 12px;
    border-bottom: 1px dashed #bbb;
    color: #1a237e;
  }
  .mt-table .ml {
    font-style: italic;
    width: 44%;
    border-right: 1px dashed #bbb;
  }
  .mt-table .mv {
    font-weight: bold;
    width: 8%;
    border-right: 1px solid #ccc;
  }
  .mt-table .tl {
    font-style: italic;
    width: 28%;
    padding-left: 14px;
  }
  .mt-table .tv { font-weight: bold; }

  /* ── Care + Signature ── */
  .bottom-split {
    display: flex;
    border-top: 1px dashed #bbb;
  }
  .care-box {
    flex: 1;
    padding: 10px 14px;
    border-right: 1px dashed #bbb;
  }
  .care-box p {
    margin: 0;
    font-style: italic;
    color: #1a237e;
    font-size: 12px;
    line-height: 1.9;
  }
  .care-title { font-size: 13px; font-weight: bold; }
  .sig-box {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 10px 14px;
  }
  .sig-box img {
    width: 76px;
    height: 60px;
    object-fit: contain;
  }
  .sig-label {
    font-style: italic;
    color: #1a237e;
    font-size: 12px;
    margin-top: 4px;
  }

  /* ── Footer bar ── */
  .footer-bar {
    background: #FFD700;
    text-align: center;
    padding: 7px 16px;
  }
  .footer-bar span {
    font-style: italic;
    font-weight: bold;
    font-size: 13px;
    color: #1a237e;
  }
  .footer-bar a { color: #1a237e; text-decoration: none; font-weight: 900; }
</style>
</head>
<body>
<div class="receipt">

  <!-- HEADER -->
  <div class="hdr">
    <img class="hdr-logo" src="${logoUrl}" alt="Sri Veera Fireworks"/>
    <div class="hdr-text">
      <div class="hdr-name">SRI VEERA FIREWORKS, SIVAKASI</div>
      <div class="hdr-addr">
        1/204-6, NH-07, R.R NAGAR, VIRUDHUNAGAR DISTRICT (TN) 626204.<br/>
        LICENSE NUMBER: E/SS/TN/24/345 (E126330)<br/>
        GSTIN: 33GWUPS8883M1Z1
      </div>
    </div>
  </div>

  <!-- SCHEME TITLE BAR -->
  <div class="scheme-bar">
    <span>Gilli Diwali Chit Fund Scheme${schemeYear}- Payment Receipt</span>
  </div>

  <!-- INFO TABLE -->
  <table class="info-table">
    <tr>
      <td class="lbl">Receipt Number</td>
      <td class="val">${receiptNo}</td>
      <td class="lbl2">Date</td>
      <td class="val2">${formattedDate}</td>
    </tr>
    <tr>
      <td class="lbl">Customer Name</td>
      <td class="val">${customerName}</td>
      <td class="lbl2">Customer ID</td>
      <td class="val2">${customerId}</td>
    </tr>
    <tr>
      <td class="lbl">Contact No.</td>
      <td class="val">${phone}</td>
      <td class="lbl2">City</td>
      <td class="val2">${city}</td>
    </tr>
    <tr>
      <td class="lbl">For Payment of</td>
      <td class="val">${schemeYear} Diwali Chit Fund Scheme</td>
      <td class="lbl2">Paid for the Month of</td>
      <td class="val2">${monthName} ${paymentYear}</td>
    </tr>
    <tr>
      <td class="lbl">Payment Amount &#8377; (in words)</td>
      <td class="val">${amountWords}</td>
      <td class="lbl2">Scheme Amount</td>
      <td class="val2">&#8377;${amount.toLocaleString('en-IN')}</td>
    </tr>
  </table>

  <!-- PAYMENT METHOD + TENURE SECTION HEADERS -->
  <table class="mt-table">
    <tr class="sec-hdr">
      <td class="left-sec" colspan="2">PAYMENT METHOD</td>
      <td colspan="2">TENURE</td>
    </tr>
    <tr>
      <td class="ml">Online Pay Via&hellip;(GPay, PhonePe, Paytm, UPI, etc)</td>
      <td class="mv">${upiVal}</td>
      <td class="tl">Total Scheme Amount</td>
      <td class="tv">&#8377; ${totalSchemeAmount.toLocaleString('en-IN')}</td>
    </tr>
    <tr>
      <td class="ml">Bank Transfer (Online)</td>
      <td class="mv">${bankVal}</td>
      <td class="tl">Amount Paid</td>
      <td class="tv">&#8377; ${totalPaid.toLocaleString('en-IN')}</td>
    </tr>
    <tr>
      <td class="ml">Cash</td>
      <td class="mv">${cashVal}</td>
      <td class="tl">Amount yet to be paid</td>
      <td class="tv">&#8377;${amountYetToBePaid.toLocaleString('en-IN')}</td>
    </tr>
    <tr>
      <td class="ml">Debit Card / Credit card</td>
      <td class="mv">${cardVal}</td>
      <td class="tl">Tenure left</td>
      <td class="tv">${String(tenureLeft).padStart(2, '0')}</td>
    </tr>
  </table>

  <!-- CUSTOMER CARE + SIGNATURE -->
  <div class="bottom-split">
    <div class="care-box">
      <p>
        <span class="care-title">Gilli Customer Care Number</span><br/>
        +91 83000 577 11<br/>
        +91 83000 577 22<br/>
        +91 80000 577 33
      </p>
    </div>
    <div class="sig-box">
      <img src="${logoUrl}" alt="Seal"/>
      <div class="sig-label">Signature with Seal</div>
    </div>
  </div>

  <!-- FOOTER BAR -->
  <div class="footer-bar">
    <span>For More Details visit: <a href="https://www.sriveerafireworks.com">www.sriveerafireworks.com</a></span>
  </div>

</div>
</body>
</html>`;
}
