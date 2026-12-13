# Sri Veera Fireworks

E-commerce website for Sri Veera Fireworks — built with React 19, Vite, Tailwind CSS, Supabase, and Cloudflare.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Routing | React Router DOM 7 |
| Database | Supabase (PostgreSQL) |
| Image Storage | Cloudflare R2 |
| Hosting | Cloudflare Workers |
| PDF | html2canvas + jsPDF |
| Drag & Drop | @hello-pangea/dnd |

---

## Project Structure

```
src/
├── App.jsx                  # Root app with routing
├── pages/
│   ├── Home.jsx
│   ├── Products.jsx
│   ├── ProductDetail.jsx
│   ├── Cart.jsx
│   ├── Wishlist.jsx
│   ├── About.jsx
│   ├── Contact.jsx
│   ├── Safety.jsx
│   └── Admin.jsx            # All admin routes
├── components/
│   ├── Header.jsx
│   ├── Footer.jsx
│   ├── Fireworks.jsx
│   ├── TopBar.jsx
│   └── OrderToast.jsx
├── context/
│   └── ShopContext.jsx
├── lib/
│   ├── api.js
│   └── r2.js
└── utils/
    ├── useSEO.js
    ├── generateOrderPDF.js
    └── orderPdfTemplate.js
```

---

## Environment Variables

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_R2_ACCOUNT_ID=
VITE_R2_ACCESS_KEY_ID=
VITE_R2_SECRET_ACCESS_KEY=
VITE_R2_BUCKET=
VITE_R2_PUBLIC_URL=
```

---

## Scripts

```bash
npm run dev      # Vite dev server (localhost:5173)
npm run build    # Production build → dist/
npm run lint     # Oxlint
npm run preview  # Local Wrangler preview
npm run deploy   # Build + deploy to Cloudflare Workers
```

---

## Function Reference

### `src/App.jsx`

| Function | Description |
|----------|-------------|
| `App()` | Root component. Wraps the app with `ShopProvider`, `Toaster`, `FireworksOverlay`, and `PricelistFAB`. Defines all public routes. |
| `ScrollToTop()` | Helper component that scrolls the window to the top on every route change. |
| `FireworksOverlay()` | Renders the `Fireworks` animation component on all non-admin routes. |
| `PricelistFAB()` | Floating action button that links to the pricelist PDF. Hidden on admin and products pages. |

---

### `src/pages/Home.jsx`

| Function | Description |
|----------|-------------|
| `Home()` | Homepage. Fetches hero banners from Supabase and groups products by category. Renders banner carousel, announcement, and category-wise product sections. |

---

### `src/pages/Products.jsx`

| Function | Description |
|----------|-------------|
| `Products()` | Product catalog page. Supports search, category filter, and price range filter. Reads filter params from URL query string. |
| `ProductCard({ product })` | Renders a single product card with image, name, price, discount badge, wishlist toggle, and quantity controls. |
| `FilterSidebar({ categories, selectedCats, onToggleCat, search, onSearch, priceRange, onPriceRange, maxPrice, totalCount, hasAnyFilter, onClearAll, onClose })` | Sidebar component for desktop and mobile with category checkboxes, price range slider, and search input. |

---

### `src/pages/ProductDetail.jsx`

| Function | Description |
|----------|-------------|
| `ProductDetail()` | Full product detail page. Shows image gallery carousel, pricing, discount, description, and add-to-cart. Fetches similar products from the same category. |
| `SimilarCard({ product })` | Compact product card used in the "Similar Products" horizontal carousel on the detail page. |

---

### `src/pages/Cart.jsx`

| Function | Description |
|----------|-------------|
| `Cart()` | Shopping cart page. Displays cart items with quantity controls, order summary, minimum order validation, customer details form, and WhatsApp checkout with PDF download. |

---

### `src/pages/Wishlist.jsx`

| Function | Description |
|----------|-------------|
| `Wishlist()` | Wishlist page. Shows all wishlisted products with option to add to cart or remove from wishlist. |

---

### `src/pages/About.jsx`

| Function | Description |
|----------|-------------|
| `About()` | Static about page. Displays company story, stats (years in business, products, customers), and feature highlights. |

---

### `src/pages/Contact.jsx`

| Function | Description |
|----------|-------------|
| `Contact()` | Contact page with contact details, embedded map, and a WhatsApp-integrated contact form. |

---

### `src/pages/Safety.jsx`

| Function | Description |
|----------|-------------|
| `Safety()` | Safety guidelines page. Displays Do's and Don'ts for safe firecracker handling. |

---

### `src/pages/Admin.jsx` — Admin Panel

| Function | Description |
|----------|-------------|
| `api(path, options)` | Supabase REST API wrapper. Attaches auth headers, parses JSON response, throws formatted errors. |
| `parseSupabaseError(rawText)` | Parses raw Supabase API error text into user-friendly messages. Maps common DB constraint errors to readable strings. |
| `fmt(n)` | Formats a number as Indian Rupee currency (`₹1,00,000`). |
| `fmtDate(d)` | Formats a date string as `DD Mon YYYY, HH:MM` in Indian locale. |
| `getCategoryIcon(name)` | Returns a Lucide icon component matching the category name (e.g. "sparklers" → Sparkles icon). |
| `CustomSelect({ value, options, onChange, placeholder, style, minWidth })` | Reusable custom styled dropdown used across all admin pages. |
| `AdminLayout()` | Main admin shell. Handles login guard, renders sidebar navigation, and wraps nested admin routes via `<Outlet>`. |
| `AdminLogin()` | Admin login form. Authenticates using hardcoded credentials stored in Supabase settings. Shows password toggle. |
| `AdminDashboard()` | Dashboard overview. Displays 6 KPI cards (total/yearly/monthly orders and revenue), clickable year tabs, and a monthly bar chart for the selected year. Defaults to current year. |
| `AdminOrders()` | Orders list page. Supports search by name/phone, year filter (defaults to current year), month filter. Each order shows items, total, WhatsApp reply link, PDF download, and status update. |
| `AdminCategories()` | Category management. Create/edit/delete categories with image upload to R2. Shows product count per category. |
| `AdminProducts()` | Product management. Full CRUD with multi-image upload to R2, drag-and-drop reorder, category filter, search, and toggle active/inactive. |
| `AdminHeroBanners()` | Hero banner management. Add/delete banners with image upload. Drag-and-drop to reorder. Changes persist to Supabase. |
| `AdminAnnouncement()` | Edit the site-wide scrolling announcement text. Saves to the `__settings__` row in Supabase. |
| `AdminSettings()` | Site settings form. Configure minimum order value (TN / other states), WhatsApp number, state labels, and pricelist PDF URL. |

---

### `src/context/ShopContext.jsx`

| Function | Description |
|----------|-------------|
| `ShopProvider({ children })` | Context provider. Fetches all products and site settings from Supabase on mount. Manages cart and wishlist state with localStorage persistence. |
| `useShop()` | Custom hook to consume shop context. Returns: `products`, `loading`, `cartItems`, `cartTotal`, `cartCount`, `cartQtys`, `addToCart`, `removeFromCart`, `setQty`, `clearCart`, `wishlistItems`, `wishlistCount`, `toggleWishlist`, `isWishlisted`, `siteSettings`. |

---

### `src/components/Header.jsx`

| Function | Description |
|----------|-------------|
| `Header()` | Sticky top navigation bar. Contains logo, desktop nav links, search bar, cart icon with count badge, wishlist icon, and mobile hamburger drawer. |

---

### `src/components/Footer.jsx`

| Function | Description |
|----------|-------------|
| `Footer()` | Site footer with company info, address, payment method icons, social links, and floating action buttons (WhatsApp, scroll-to-top). |

---

### `src/components/Fireworks.jsx`

| Function | Description |
|----------|-------------|
| `Fireworks()` | Full-page canvas overlay that renders a continuous animated fireworks display. Uses frame-rate-independent physics. Auto-launches bursts on a timer. |

---

### `src/components/TopBar.jsx`

| Function | Description |
|----------|-------------|
| `TopBar()` | Animated marquee bar shown below the header. Displays the site-wide announcement fetched from `siteSettings` and a static safety disclaimer. |

---

### `src/components/OrderToast.jsx`

| Function | Description |
|----------|-------------|
| `OrderToast({ show, onClose, customerName, type, message })` | Toast notification shown after order enquiry submission. Displays success message with customer name or an error message. |

---

### `src/lib/api.js`

| Function | Description |
|----------|-------------|
| `api(path, options)` | Public-facing Supabase REST wrapper used in shop pages. Attaches anon key headers, returns parsed JSON, throws on error. |
| `parseSupabaseError(text)` | Parses Supabase error responses into readable strings. |

---

### `src/lib/r2.js`

| Function | Description |
|----------|-------------|
| `uploadToR2(file)` | Uploads a `File` object to Cloudflare R2. Generates a unique filename, signs the request with AWS Signature v4, returns the public CDN URL. |
| `deleteFromR2(url)` | Deletes a file from R2 by its public URL. Extracts the object key, signs a DELETE request, returns `true` on success. |
| `sha256hex(data)` | Computes SHA-256 hash of a string or ArrayBuffer and returns the hex digest. Used in AWS Signature v4 signing. |
| `hmacBytes(keyBytes, message)` | Computes HMAC-SHA256 of a message using raw key bytes. Returns raw `Uint8Array`. |
| `getSigningKey(dateStamp)` | Derives the AWS Signature v4 signing key by chaining HMAC operations over secret, date, region, service, and `aws4_request`. |
| `buildPutAuth(key, contentType, fileBuffer)` | Builds the full `Authorization` header for a PUT request to R2. Returns `{ authorization, amzDate, payloadHash }`. |
| `buildDeleteAuth(key)` | Builds the full `Authorization` header for a DELETE request to R2. Returns `{ authorization, amzDate, emptyHash }`. |

---

### `src/utils/useSEO.js`

| Function | Description |
|----------|-------------|
| `useSEO({ title, description, url, noIndex })` | React hook that dynamically sets page `<title>`, meta description, Open Graph tags, canonical URL, and robots meta on each page mount. |

---

### `src/utils/generateOrderPDF.js`

| Function | Description |
|----------|-------------|
| `generateOrderPDF({ form, cartItems, cartTotal, estimateNo })` | Generates and auto-downloads a customer order PDF. Renders HTML pages via `html2canvas`, stitches them into a jsPDF document. |
| `downloadAdminOrderPDF(order, serialNo)` | Generates a PDF from a stored Supabase order record. Used in the admin orders page to re-download past orders. |
| `renderPage(html)` | Renders an HTML string to a hidden DOM node, captures it with `html2canvas`, and returns the canvas. |
| `buildPDF(data, fileName)` | Takes an array of canvas images (one per page) and writes them into a jsPDF document, then triggers download. |

---

### `src/utils/orderPdfTemplate.js`

| Function | Description |
|----------|-------------|
| `buildPageHTML(params)` | Generates the HTML markup for a single page of the order PDF. Params: `{ name, phone, state, address, pageItems, startIdx, pageNum, isLastPage, allTotal, allCount, estimateNo }`. |
| `buildPrintHTML(...)` | Legacy full-page print HTML generator. Same params as `buildPageHTML`. Used as fallback for browser print. |
| `ITEMS_PER_PAGE` | Constant — number of order items rendered per PDF page. Value: `20`. |

---

## Database Tables

| Table | Description |
|-------|-------------|
| `products` | Product catalog. Fields: `id`, `product_code`, `name`, `category`, `description`, `mrp`, `price`, `discount_percentage`, `order_unit`, `image_url`, `is_active`, `sort_order`. Special row with `product_code = __settings__` stores site config. |
| `orders` | Customer order enquiries. Fields: `id`, `customer_name`, `phone`, `address`, `state`, `items` (JSON), `total`, `status`, `created_at`. |
| `hero_banners` | Homepage banners. Fields: `id`, `title`, `image_url`, `target_url`, `sort_order`, `created_at`. |

---

## Deployment

```bash
npm run deploy
```

Builds with Vite and deploys to Cloudflare Workers. The site runs as a static SPA — all 404s redirect to `index.html`. Images are served from the R2 public CDN (`images.sriveerafireworks.com`).
