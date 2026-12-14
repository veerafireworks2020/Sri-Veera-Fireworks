import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, CheckCircle2, MessageCircle, ShoppingBag, Gift, Loader2, Star } from 'lucide-react'
import { useShop } from '../context/ShopContext'
import Footer from '../components/Footer'
import Header from '../components/Header'
import OrderToast from '../components/OrderToast'
import { generateOrderPDF } from '../utils/generateOrderPDF'
import useSEO from '../utils/useSEO'
import '../App.css'
import paymentImg from '../assets/payment.jpeg'
import gpayImg from '../assets/gpay.jpeg'

function parseImages(imgUrl) {
  if (!imgUrl) return []
  try { const a = JSON.parse(imgUrl); return Array.isArray(a) ? a : [imgUrl] }
  catch { return [imgUrl] }
}

function fmtPrice(v) {
  return '₹' + parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })
}

export default function Cart() {
  useSEO({
    title: 'Your Cart – Sri Veera Fireworks',
    description: 'Review your fireworks order and send a WhatsApp enquiry to Sri Veera Fireworks.',
    url: '/cart',
    noIndex: true,
  })

  const { cartItems, cartTotal, cartCount, setQty, removeFromCart, clearCart, siteSettings } = useShop()
  const labelTN    = siteSettings.state_label_tn
  const labelOther = siteSettings.state_label_other
  const [form, setForm]       = useState({ name: '', phone: '', address: '', isTN: true })
  const [formErr, setFormErr] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [errorToast, setErrorToast] = useState({ show: false, message: '' })

  // Scheme coupon state
  const [showCouponBox, setShowCouponBox] = useState(false)
  const [couponPhone, setCouponPhone]     = useState('')
  const [couponCode, setCouponCode]       = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponErr, setCouponErr]         = useState('')
  const [couponApplied, setCouponApplied] = useState(null)
  // { couponId, couponCode, customerId, customerName, availableCredit, redeemAmount }

  const setF = (k, v) => { setForm(f => ({ ...f, [k]: v })); setFormErr(e => ({ ...e, [k]: false })) }

  const minOrder = form.isTN
    ? parseFloat(siteSettings.min_order_tn || 3000)
    : parseFloat(siteSettings.min_order_other || 5000)

  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
  const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

  const validateCoupon = async () => {
    const phone = couponPhone.trim()
    const code  = couponCode.trim().toUpperCase()
    if (!phone) { setCouponErr('Enter your registered phone number.'); return }
    if (!code)  { setCouponErr('Enter your coupon code.'); return }

    setCouponLoading(true)
    setCouponErr('')
    try {
      // 1. Fetch coupon
      const cRes = await fetch(
        `${SUPABASE_URL}/rest/v1/scheme_coupons?coupon_code=eq.${encodeURIComponent(code)}&select=id,coupon_code,customer_id,is_active`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
      )
      const coupons = await cRes.json()
      if (!coupons?.length) { setCouponErr('Invalid coupon code.'); return }
      const coupon = coupons[0]
      if (!coupon.is_active) { setCouponErr('This coupon has been deactivated. Contact the store.'); return }

      // 2. Verify email matches customer
      const custRes = await fetch(
        `${SUPABASE_URL}/rest/v1/scheme_customers?id=eq.${coupon.customer_id}&select=id,name,phone`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
      )
      const custs = await custRes.json()
      const customer = custs?.[0]
      if (!customer) { setCouponErr('Customer not found.'); return }
      if ((customer.phone || '').trim() !== phone) {
        setCouponErr('Phone number does not match this coupon. Please check and try again.')
        return
      }

      // 3. One-time use check — any pending or confirmed redemption means already used
      const redRes = await fetch(
        `${SUPABASE_URL}/rest/v1/scheme_redemptions?coupon_id=eq.${coupon.id}&status=in.(pending,confirmed)&select=id`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
      )
      const existingReds = await redRes.json()
      if (existingReds?.length > 0) {
        setCouponErr('This coupon has already been redeemed. Contact the store for help.')
        return
      }

      // 4. Fetch scheme details + confirmed payments credit in parallel
      const [schemeRes, pmtRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/savings_schemes?customer_id=eq.${coupon.customer_id}&select=id,bonus_amount,duration_months&limit=1`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }),
        fetch(`${SUPABASE_URL}/rest/v1/scheme_payments?customer_id=eq.${coupon.customer_id}&status=eq.confirmed&select=amount`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }),
      ])
      const [schemes, pmts] = await Promise.all([schemeRes.json(), pmtRes.json()])
      const schemeId = schemes?.[0]?.id || null
      const paidMonths = (pmts || []).length
      const durationMonths = schemes?.[0]?.duration_months || 0
      const bonusEligible = durationMonths > 0 && paidMonths >= durationMonths
      const bonusAmount = bonusEligible ? parseFloat(schemes?.[0]?.bonus_amount || 0) : 0
      const availableCredit = (pmts || []).reduce((s, p) => s + parseFloat(p.amount || 0), 0) + bonusAmount

      if (availableCredit <= 0) { setCouponErr('No savings credit available on this coupon.'); return }

      // 5. Cart must be >= available credit to redeem
      if (cartTotal < availableCredit) {
        setCouponErr(`Your cart total must be at least ₹${availableCredit.toLocaleString('en-IN')} to use this coupon. Add more items and try again.`)
        return
      }

      // 6. Auto-apply: use min(credit, orderTotal)
      const redeemAmount = Math.min(availableCredit, cartTotal)

      setCouponApplied({
        couponId: coupon.id,
        couponCode: code,
        customerId: coupon.customer_id,
        schemeId,
        customerName: customer.name,
        availableCredit,
        redeemAmount,
      })
      setShowCouponBox(false)
    } catch {
      setCouponErr('Could not validate coupon. Try again.')
    } finally {
      setCouponLoading(false)
    }
  }

  const removeCoupon = () => {
    setCouponApplied(null)
    setCouponPhone('')
    setCouponCode('')
    setCouponErr('')
    setShowCouponBox(false)
  }

  const redeemAmount = couponApplied?.redeemAmount || 0
  const finalTotal   = Math.max(0, cartTotal - redeemAmount)

  const handleEnquiry = async (e) => {
    e.preventDefault()
    const errs = {
      name:    !form.name.trim(),
      phone:   !form.phone.trim() || !/^\d{10}$/.test(form.phone.trim()),
      address: !form.address.trim(),
    }
    if (errs.name || errs.phone || errs.address) { setFormErr(errs); return }
    if (cartTotal < minOrder) {
      setErrorToast({ show: true, message: `Minimum order is ₹${minOrder.toLocaleString('en-IN')} for ${form.isTN ? labelTN : labelOther}.` })
      return
    }

    const lines = cartItems.map(i =>
      `• ${i.product.name} × ${i.qty} = INR ${(i.product.price * i.qty).toLocaleString('en-IN')}`
    ).join('\n')

    const schemeLines = couponApplied && redeemAmount > 0
      ? [
          ``,
          `🎟 *Savings Scheme Member* — ${couponApplied.customerName} (${couponApplied.couponCode})`,
          `*Order Total:* INR ${cartTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          `*Scheme Credit:* −INR ${redeemAmount.toLocaleString('en-IN')}`,
          `*Amount to Pay: INR ${finalTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}*`,
        ]
      : [``, `*Total: INR ${cartTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}*`]

    const msg = [
      '*ORDER ENQUIRY — Sri Veera Fireworks*',
      '',
      `*Name:* ${form.name}`,
      `*Phone:* ${form.phone}`,
      `*State:* ${form.isTN ? labelTN : labelOther}`,
      `*Address:* ${form.address}`,
      '',
      '*Items:*',
      lines,
      ...schemeLines,
      '',
      `💳 *Payment Status: Pending*`,
      '_Sent from sriveerafireworks.com_',
    ].join('\n')

    // Save order
    let orderNo = null
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          customer_name: form.name,
          phone: form.phone,
          address: `[${form.isTN ? labelTN : labelOther}] ${form.address}`,
          items: JSON.stringify(cartItems.map(i => ({
            product_code: i.product.product_code,
            name: i.product.name,
            quantity: i.qty,
            price: parseFloat(i.product.price || 0),
            mrp: parseFloat(i.product.mrp || i.product.price || 0),
            discount_percentage: parseFloat(i.product.discount_percentage || 0),
            unit: i.product.order_unit || '',
          }))),
          total: cartTotal,
          status: 'Payment Pending',
        }),
      })
      const saved = await res.json()
      orderNo = Array.isArray(saved) ? saved[0]?.id : saved?.id
    } catch {}

    // Record scheme redemption (one-time)
    if (couponApplied && redeemAmount > 0) {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/scheme_redemptions`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            coupon_id:         couponApplied.couponId,
            scheme_id:         couponApplied.schemeId,
            customer_id:       couponApplied.customerId,
            redemption_amount: redeemAmount,
            order_reference:   orderNo ? String(orderNo) : null,
            status:            'confirmed',
          }),
        })
      } catch {}
    }

    // Generate and download PDF
    await generateOrderPDF({ form, cartItems, cartTotal, estimateNo: orderNo })

    const wa = siteSettings.whatsapp || '918300057711'
    setTimeout(() => {
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank')
    }, 600)

    clearCart()
    setSubmitted(true)
    setShowToast(true)
  }

  return (
    <div className="theme-color4 light ltr" style={{ minHeight: '100vh', background: 'rgb(255,251,235)' }}>
      <Header />

      <div className="max-w-[1100px] mx-auto px-4 py-10">

        {submitted ? (
          <div className="bg-white rounded-2xl shadow-sm p-16 text-center">
            <div className="flex justify-center mb-4"><CheckCircle2 size={64} color="#22c55e" /></div>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-3">Enquiry Sent!</h2>
            <p className="text-gray-500 mb-6">Your enquiry has been sent via WhatsApp. Our team will contact you shortly.</p>
            <Link to="/" className="inline-block bg-[#e87316] text-white rounded-lg px-8 py-3 font-semibold hover:bg-[#cf6512] transition-colors no-underline">
              Continue Shopping
            </Link>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-16 text-center">
            <div className="flex justify-center mb-4"><ShoppingBag size={64} color="#d1d5db" /></div>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-3">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add some crackers to get started!</p>
            <Link to="/" className="inline-block bg-[#e87316] text-white rounded-lg px-8 py-3 font-semibold hover:bg-[#cf6512] transition-colors no-underline">
              Shop Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Cart Items */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <h1 className="text-2xl font-extrabold text-gray-900">Your Cart <span className="text-[#e87316]">({cartCount} items)</span></h1>

              {/* Scheme Member Promo Banner */}
              {!couponApplied && (
                <div style={{
                  background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%)',
                  border: '1.5px solid #fcd34d',
                  borderRadius: 14,
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Star size={22} color="#f59e0b" fill="#f59e0b" />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#92400e' }}>சீட்டு திட்டம் Member?</div>
                      <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: 1 }}>Use your savings coupon to redeem credit on this order</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCouponBox(v => !v)}
                    style={{ background: '#f59e0b', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 16px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', flexShrink: 0 }}
                  >
                    {showCouponBox ? 'Hide' : 'Apply Coupon'}
                  </button>
                </div>
              )}

              {/* Coupon Input Box */}
              {showCouponBox && !couponApplied && (
                <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #fcd34d', padding: '18px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: 2 }}>Enter your scheme details</div>
                  <input
                    className="cart-input"
                    type="tel"
                    placeholder="Registered Phone Number *"
                    value={couponPhone}
                    onChange={e => { setCouponPhone(e.target.value); setCouponErr('') }}
                    maxLength={10}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="cart-input flex-1"
                      type="text"
                      placeholder="Coupon Code (e.g. SVF27-A8K92) *"
                      value={couponCode}
                      onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponErr('') }}
                      style={{ letterSpacing: 1, textTransform: 'uppercase' }}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), validateCoupon())}
                    />
                    <button
                      type="button"
                      onClick={validateCoupon}
                      disabled={couponLoading}
                      style={{ background: '#e87316', color: '#fff', border: 'none', borderRadius: 10, padding: '0 18px', fontWeight: 700, fontSize: 14, cursor: couponLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
                    >
                      {couponLoading ? <Loader2 size={15} className="animate-spin" /> : 'Verify'}
                    </button>
                  </div>
                  {couponErr && <div style={{ fontSize: '0.78rem', color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '7px 12px' }}>{couponErr}</div>}
                </div>
              )}

              {/* Coupon Applied Tag */}
              {couponApplied && (
                <div style={{
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                  border: '1.5px solid #86efac',
                  borderRadius: 14,
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Gift size={22} color="#16a34a" />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#15803d' }}>Scheme Credit Applied!</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.82rem', background: '#bbf7d0', color: '#166534', padding: '2px 8px', borderRadius: 6, letterSpacing: 1 }}>{couponApplied.couponCode}</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: 2 }}>
                        {couponApplied.customerName} · Credit: {fmtPrice(couponApplied.availableCredit)} · Applying: <b>{fmtPrice(redeemAmount)}</b>
                      </div>
                    </div>
                  </div>
                  <button type="button" onClick={removeCoupon} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Cart Items */}
              {cartItems.map(({ product: p, qty }) => {
                const imgs = parseImages(p.image_url)
                return (
                  <div key={p.id} className="bg-white rounded-2xl shadow-sm p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={imgs[0] || '/images/noimage.jpg'}
                        alt={p.name}
                        className="rounded-xl object-cover flex-shrink-0"
                        style={{ width: 80, height: 80 }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-gray-800 text-sm leading-tight">{p.name}</div>
                        {p.description && <div className="text-xs text-gray-400 mt-0.5">{p.description}</div>}
                        {p.order_unit && <div className="text-xs text-gray-400">{p.order_unit}</div>}
                        <div className="text-[#e87316] font-bold mt-1 text-sm">{fmtPrice(p.price)}</div>
                      </div>
                      <button className="text-gray-400 hover:text-red-500 flex-shrink-0" onClick={() => removeFromCart(p.id)}>
                        <X size={18} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f5f5f5', borderRadius: 8, padding: 4, gap: 0 }}>
                        <button onClick={() => setQty(p.id, qty - 1)} style={{ background: '#ff7011', color: '#fff', border: 'none', borderRadius: 6, width: 34, height: 34, fontSize: 20, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>−</button>
                        <span style={{ minWidth: 40, textAlign: 'center', fontWeight: 700, fontSize: 15 }}>{qty}</span>
                        <button onClick={() => setQty(p.id, qty + 1)} style={{ background: '#ff7011', color: '#fff', border: 'none', borderRadius: 6, width: 34, height: 34, fontSize: 20, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>+</button>
                      </div>
                      <div className="text-base font-extrabold text-gray-800">{fmtPrice(p.price * qty)}</div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Order Summary + Form */}
            <div className="flex flex-col gap-4">
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-extrabold text-gray-900 mb-4">Order Summary</h2>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Subtotal ({cartCount} items)</span>
                  <span>{fmtPrice(cartTotal)}</span>
                </div>
                {couponApplied && redeemAmount > 0 && (
                  <div className="flex justify-between text-sm mb-2 font-semibold" style={{ color: '#16a34a' }}>
                    <span>🎟 Scheme Credit ({couponApplied.couponCode})</span>
                    <span>−{fmtPrice(redeemAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-gray-600 mb-4">
                  <span>Freight</span>
                  <span className="text-orange-500 font-medium">Extra</span>
                </div>
                <div className="border-t border-gray-100 pt-4 flex justify-between font-extrabold text-gray-900 text-base">
                  <span>Total</span>
                  <span className="text-[#e87316]">{fmtPrice(finalTotal)}</span>
                </div>
                <div className="mt-3 text-xs text-gray-400 bg-orange-50 rounded-lg px-3 py-2">
                  Min. order: ₹{minOrder.toLocaleString('en-IN')} ({form.isTN ? labelTN : labelOther})
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-extrabold text-gray-900 mb-4">Your Details</h2>
                <form onSubmit={handleEnquiry} className="flex flex-col gap-3">
                  <div className="cart-state-toggle">
                    <button type="button" className={form.isTN ? 'active' : ''} onClick={() => setF('isTN', true)}>{labelTN}</button>
                    <button type="button" className={!form.isTN ? 'active' : ''} onClick={() => setF('isTN', false)}>{labelOther}</button>
                  </div>
                  <input className={`cart-input ${formErr.name ? 'input-err' : ''}`} type="text" placeholder="Your Name *"
                    value={form.name} onChange={e => setF('name', e.target.value)} />
                  <input className={`cart-input ${formErr.phone ? 'input-err' : ''}`} type="tel" placeholder="10-digit Phone *"
                    value={form.phone} onChange={e => setF('phone', e.target.value)} maxLength={10} />
                  <textarea className={`cart-input ${formErr.address ? 'input-err' : ''}`} placeholder="Full Address *" rows={3}
                    value={form.address} onChange={e => setF('address', e.target.value)} />
                  <button type="submit" className="btn-wha flex items-center justify-center gap-2">
                    <MessageCircle size={18} /> Send WhatsApp Enquiry
                  </button>
                </form>
              </div>

              {/* Payment options */}
              <div className="bg-white rounded-2xl shadow-sm p-4 text-center">
                <p className="text-xs text-gray-400 font-semibold mb-2 uppercase tracking-wide">Accepted Payments</p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <img src={paymentImg} alt="Payment Options" style={{ maxWidth: 200, width: '100%', objectFit: 'contain' }} />
                  <img src={gpayImg} alt="GPay" style={{ maxWidth: 300, width: '100%', objectFit: 'contain', borderRadius: 8 }} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />

      <OrderToast show={showToast} onClose={() => setShowToast(false)} customerName={form.name} />
      <OrderToast type="error" show={errorToast.show} message={errorToast.message} onClose={() => setErrorToast({ show: false, message: '' })} />
    </div>
  )
}
