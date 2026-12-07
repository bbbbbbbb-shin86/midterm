/* TOTO - Solid basta si Toto!  |  Shared script for all pages */

// ====== EDITABLE SETTINGS ======
const DELIVERY_FEE = 49;
const MAX_QTY = 20;

// ====== TOKENS ======
const peso = n => "₱" + Number(n).toFixed(2);
const $ = id => document.getElementById(id);
const PHONE_RE = /^(09\d{9}|\+639\d{9})$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_LABEL = { vendor: "Vendor", vendee: "Vendee", rider: "Rider" };
const PAYMENT_LABELS = { cod: "Cash on Delivery", gcash: "GCash", maya: "Maya", debit: "Debit Card", credit: "Credit Card" };
const PAYMENT_DETAILS = {
  cod: "Pay with cash when your order arrives",
  gcash: "Send payment to 09751234567 before delivery",
  maya: "Send payment to 09751234567 before delivery",
  card: "Securely enter your card details at checkout"
};

// ====== STORAGE ======
function loadCart(){ try{ return JSON.parse(localStorage.getItem("totoCart")) || {}; } catch(e){ return {}; } }
function saveCart(cart){ try{ localStorage.setItem("totoCart", JSON.stringify(cart)); } catch(e){} }
function loadUsers(){ try{ return JSON.parse(localStorage.getItem("totoUsers")) || []; } catch(e){ return []; } }
function saveUsers(users){ try{ localStorage.setItem("totoUsers", JSON.stringify(users)); } catch(e){} }
function loadProducts(){
  try{
    const stored = JSON.parse(localStorage.getItem("totoProducts"));
    if (stored && stored.length) return stored;
  } catch(e) {}
  return [
    { id: "sinigang", name: "Sinigang na Baboy", price: 200, img: "sinigang.jpg", desc: "Enjoy the comforting taste of traditional Filipino sour soup with tender pork and fresh vegetables.", available: true },
    { id: "halohalo", name: "Halo-Halo", price: 100, img: "halohalo.jpg", desc: "Beat the heat with this refreshing Filipino dessert filled with sweet ingredients and delicious toppings.", available: true },
    { id: "sisig", name: "Pork Sisig with Egg", price: 130, img: "sisig.jpg", desc: "Enjoy flavorful, savory pork sisig served hot and topped with a perfectly cooked egg.", available: true }
  ];
}
function saveProducts(products){ try{ localStorage.setItem("totoProducts", JSON.stringify(products)); } catch(e) {} }
function loadOrders(){ try{ return JSON.parse(localStorage.getItem("totoOrders")) || []; } catch(e){ return []; } }
function saveOrders(orders){ try{ localStorage.setItem("totoOrders", JSON.stringify(orders)); } catch(e) {} }

// ====== AUTH ======
function getUser(){
  try{ const u = JSON.parse(localStorage.getItem("totoUser")); return u && u.signedIn ? u : null; } catch(e){ return null; }
}
function setUser(u){ try{ localStorage.setItem("totoUser", JSON.stringify(u)); } catch(e) {} }
function clearUser(){ try{ localStorage.removeItem("totoUser"); } catch(e) {} }

function initAuth(){
  updateAuthNav();
  const logout = $("navLogout");
  if (logout) logout.addEventListener("click", e => {
    e.preventDefault();
    clearUser();
    updateAuthNav();
    if (/dashboard\.html|signin\.html|signup\.html/.test(location.pathname)) location.href = "index.html";
    else location.reload();
  });
  const dashLogout = $("dashLogout");
  if (dashLogout) dashLogout.addEventListener("click", e => {
    e.preventDefault();
    clearUser();
    updateAuthNav();
    location.href = "index.html";
  });
}

function updateAuthNav(){
  const signed = !!getUser();
  const user = getUser();
  document.querySelectorAll(".signed-in-only").forEach(el => el.style.display = signed ? "" : "none");
  document.querySelectorAll(".auth-only").forEach(el => el.style.display = signed ? "none" : "");
  // Menu button visible only for logged-in Vendee accounts
  document.querySelectorAll(".vendee-only").forEach(el => {
    el.style.display = (signed && user && user.role === "vendee") ? "" : "none";
  });
  const nameEl = $("navUserName");
  if (nameEl) nameEl.textContent = signed ? "Hi, " + (getUser().name || getUser().email.split("@")[0]) : "";
  const heroSignIn = $("heroSignIn");
  if (heroSignIn){
    if (signed){
      heroSignIn.className = "btn ghost";
      heroSignIn.href = "dashboard.html";
      heroSignIn.textContent = "Your Dashboard";
    } else {
      heroSignIn.className = "btn";
      heroSignIn.href = "signin.html";
      heroSignIn.textContent = "Sign In";
    }
  }
  updateBadge();
}

// ====== NAV + BADGE ======
const toggle = $("navToggle"), nav = $("mainNav");
if (toggle && nav){
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
    toggle.textContent = open ? "✕" : "☰";
  });
}
function updateBadge(){
  const badge = $("cartBadge");
  if (!badge) return;
  badge.textContent = Object.values(loadCart()).reduce((a, b) => a + b, 0);
}

// ====== PRODUCTS (menu rendering) ======
function renderProducts(){
  const grid = $("productGrid");
  if (!grid) return;
  const products = loadProducts();
  grid.innerHTML = "";
  products.forEach(p => {
    if (!p.available) return;
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = p.id;
    card.dataset.name = p.name;
    card.dataset.price = p.price;
    card.dataset.img = p.img;
    card.innerHTML =
      `<img src="${p.img}" alt="${p.name}">
       <div class="body">
         <h3>${p.name}</h3>
         <p>${p.desc}</p>
         <span class="price">${peso(p.price)}</span>
         <button type="button" class="btn add-btn">Add to Cart</button>
       </div>`;
    grid.appendChild(card);
  });
}

// ====== MENU PAGE: CART, SEARCH, CHECKOUT ======
if ($("productGrid")){
  renderProducts();
  const products = {};
  document.querySelectorAll(".card[data-id]").forEach(card => {
    products[card.dataset.id] = { name: card.dataset.name, price: Number(card.dataset.price), img: card.dataset.img };
  });
  let cart = loadCart();
  for (const id in cart) if (!products[id]) delete cart[id];

  const totals = () => {
    let sub = 0;
    for (const id in cart) sub += products[id].price * cart[id];
    const fee = sub > 0 ? DELIVERY_FEE : 0;
    return { sub, fee, total: sub + fee };
  };

  function renderCart(){
    const box = $("cartItems");
    box.innerHTML = "";
    const ids = Object.keys(cart);
    if ($("cartEmpty")) $("cartEmpty").classList.toggle("hidden", ids.length > 0);
    ids.forEach(id => {
      const p = products[id];
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML =
        `<div class="thumb-wrap" style="display:flex;align-items:center;gap:.85rem">
           <img class="thumb" src="${p.img}" alt="${p.name}">
           <div><strong>${p.name}</strong><br>${peso(p.price)} each</div>
         </div>
         <div class="qty">
           <button type="button" data-act="dec" data-id="${id}" aria-label="Decrease quantity of ${p.name}">−</button>
           <span aria-live="polite">${cart[id]}</span>
           <button type="button" data-act="inc" data-id="${id}" aria-label="Increase quantity of ${p.name}">+</button>
         </div>
         <div><strong>${peso(p.price * cart[id])}</strong>
           <button type="button" class="link-btn" data-act="rm" data-id="${id}">Remove</button></div>`;
      box.appendChild(row);
    });
    const t = totals();
    if ($("subtotal")) $("subtotal").textContent = peso(t.sub);
    if ($("delivery")) $("delivery").textContent = peso(t.fee);
    if ($("total")) $("total").textContent = peso(t.total);
    saveCart(cart);
    updateBadge();
    if ($("checkoutSection") && !$("checkoutSection").classList.contains("hidden")) renderSummary();
  }
  function addToCart(id){
    cart[id] = Math.min((cart[id] || 0) + 1, MAX_QTY);
    renderCart();
    const note = $("cartNote");
    if (note) note.textContent = "Added to cart!";
  }
  $("cartItems").addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const id = b.dataset.id;
    if (b.dataset.act === "inc") cart[id] = Math.min(cart[id] + 1, MAX_QTY);
    if (b.dataset.act === "dec") cart[id] = Math.max(cart[id] - 1, 1);
    if (b.dataset.act === "rm") delete cart[id];
    renderCart();
    if (!Object.keys(cart).length && $("checkoutSection")) $("checkoutSection").classList.add("hidden");
  });
  document.querySelectorAll(".add-btn").forEach(btn =>
    btn.addEventListener("click", () => {
      addToCart(btn.closest(".card").dataset.id);
    }));

  $("searchInput").addEventListener("input", () => {
    const q = $("searchInput").value.trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll(".card[data-id]").forEach(card => {
      const match = card.dataset.name.toLowerCase().includes(q);
      card.classList.toggle("hidden", !match);
      if (match) shown++;
    });
    if ($("noResults")) $("noResults").classList.toggle("hidden", shown > 0);
  });

  function renderSummary(){
    const t = totals();
    let html = "";
    for (const id in cart)
      html += `<div class="row"><span>${cart[id]} × ${products[id].name}</span><span>${peso(products[id].price * cart[id])}</span></div>`;
    const pm = getPaymentValue();
    const payment = pm ? PAYMENT_LABELS[pm] : "";
    html += `<div class="row"><span>Subtotal</span><span>${peso(t.sub)}</span></div>
             <div class="row"><span>Delivery fee</span><span>${peso(t.fee)}</span></div>
             ${payment ? `<div class="row"><span>Payment method</span><span>${payment}</span></div>` : ""}
             <div class="row total"><span>Order total</span><span>${peso(t.total)}</span></div>`;
    if ($("orderSummary")) $("orderSummary").innerHTML = html;
  }
  if ($("checkoutBtn")){
    $("checkoutBtn").addEventListener("click", () => {
      if (!Object.keys(cart).length){
        const note = $("cartNote");
        if (note) note.textContent = "Your cart is empty. Please add a food item first.";
        return;
      }
      if ($("cartNote")) $("cartNote").textContent = "";
      if ($("confirmation")) $("confirmation").classList.add("hidden");
      if ($("checkoutSection")) $("checkoutSection").classList.remove("hidden");
      renderSummary();
      if ($("checkoutSection")) $("checkoutSection").scrollIntoView({ behavior: "smooth" });
    });
  }

  const setFieldError = (input, errEl, message) => {
    errEl.textContent = message;
    input.classList.toggle("bad", message !== "");
    return message === "";
  };

  const getPaymentValue = () => { const r = document.querySelector('input[name="coPayment"]:checked'); return r ? r.value : ""; };
  const f = { name: $("coName"), phone: $("coPhone"), address: $("coAddress") };
  const e = { name: $("coNameErr"), phone: $("coPhoneErr"), address: $("coAddressErr"), payment: $("coPaymentErr") };
  const confirmBox = $("coPaymentConfirm");
  const confirmErr = $("coPaymentConfirmErr");
  const detailsBox = $("gcashMayaDetails");
  const accountInput = $("coPaymentAccount");
  const accountErr = $("coPaymentAccountErr");
  const otpSection = $("otpSection");
  const otpInput = $("coOtp");
  const otpErr = $("coOtpErr");
  const otpStatus = $("otpStatus");
  const sendOtpBtn = $("sendOtpBtn");
  const verifyOtpBtn = $("verifyOtpBtn");
  const isGcashMaya = () => { const v = getPaymentValue(); return v === "gcash" || v === "maya"; };
  let generatedOtp = "";
  let otpVerified = false;
  const updateDetailsVisibility = () => {
    if (detailsBox) detailsBox.classList.toggle("hidden", !isGcashMaya());
    if (!isGcashMaya()) { if (otpSection) otpSection.classList.add("hidden"); otpVerified = false; generatedOtp = ""; }
  };
  if (sendOtpBtn) sendOtpBtn.addEventListener("click", () => {
    const v = accountInput ? accountInput.value.trim() : "";
    if (v.length < 10) { if (accountErr) accountErr.textContent = "Enter a valid account number."; return; }
    if (accountErr) accountErr.textContent = "";
    generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    otpVerified = false;
    if (otpSection) otpSection.classList.remove("hidden");
    if (otpStatus) { otpStatus.textContent = "OTP sent. Your code is: " + generatedOtp; otpStatus.classList.remove("hidden"); }
    if (otpInput) otpInput.value = "";
    if (otpErr) otpErr.textContent = "";
  });
  if (verifyOtpBtn) verifyOtpBtn.addEventListener("click", () => {
    const entered = otpInput ? otpInput.value.trim() : "";
    if (entered === generatedOtp && generatedOtp !== "") {
      otpVerified = true;
      if (otpErr) otpErr.textContent = "";
      if (otpStatus) { otpStatus.textContent = "OTP verified successfully."; otpStatus.classList.remove("hidden"); }
    } else {
      otpVerified = false;
      if (otpErr) otpErr.textContent = "Invalid OTP. Please try again.";
    }
  });
  const checks = {
    name: () => setFieldError(f.name, e.name, f.name.value.trim().length < 2 ? "Please enter your full name." : ""),
    phone: () => setFieldError(f.phone, e.phone,
      f.phone.value.trim() === "" ? "Phone number is required." :
      !PHONE_RE.test(f.phone.value.replace(/[\s-]/g, "")) ? "Enter a valid PH mobile number, e.g. 09171234567." : ""),
    address: () => setFieldError(f.address, e.address, f.address.value.trim().length < 10 ? "Please enter your complete delivery address (house no., street, barangay, city)." : ""),
    payment: () => {
      const v = getPaymentValue();
      const el = document.querySelector('input[name="coPayment"]:checked') || document.querySelector('input[name="coPayment"]');
      return setFieldError(el, e.payment, !v ? "Please select a payment method." : "");
    },
    paymentConfirm: () => {
      const val = getPaymentValue();
      const needsConfirm = val === "gcash" || val === "maya";
      if (!needsConfirm) { if (confirmErr) confirmErr.textContent = ""; return true; }
      const accountOk = accountInput && accountInput.value.trim().length >= 10;
      if (!accountOk) { if (accountErr) accountErr.textContent = "Enter a valid account number."; }
      else if (accountErr) accountErr.textContent = "";
      const ok = !!(confirmBox && confirmBox.checked) && accountOk && otpVerified;
      if (confirmErr) confirmErr.textContent = ok ? "" : "Please confirm your payment details and complete OTP verification before proceeding.";
      return ok;
    }
  };
  if ($("checkoutForm")){
    $("checkoutForm").addEventListener("submit", ev => {
      ev.preventDefault();
      const ok = [checks.name(), checks.phone(), checks.address(), checks.payment(), checks.paymentConfirm()].every(Boolean);
      if (!ok || !Object.keys(cart).length) return;
      const t = totals();
      const user = getUser();
      const id = "TOT-" + Date.now().toString(36).toUpperCase().slice(0, 6);
      const when = new Date().toLocaleString("en-PH", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
      const order = {
        id, customerEmail: user ? user.email : "", customerName: f.name.value.trim(),
        customerPhone: f.phone.value.replace(/[\s-]/g, ""), customerAddress: f.address.value.trim(),
        customerNotes: $("coNotes").value.trim() || "None", items: [], subtotal: t.sub, fee: t.fee, total: t.total,
        paymentMethod: getPaymentValue(), paymentAccount: isGcashMaya() ? (accountInput ? accountInput.value.trim() : "") : "",
        paymentAccountName: isGcashMaya() ? (accountNameInput ? accountNameInput.value.trim() : "") : "",
        status: "pending", createdAt: Date.now()
      };
      for (const pid in cart) order.items.push({ id: pid, name: products[pid].name, qty: cart[pid], price: products[pid].price, total: products[pid].price * cart[pid] });
      const orders = loadOrders();
      orders.push(order);
      saveOrders(orders);
      cart = {};
      renderCart();
      if ($("checkoutForm")) $("checkoutForm").reset();
      renderReceipt(order);
      if ($("confirmation")){
        $("confirmation").classList.remove("hidden");
        $("checkoutSection").classList.add("hidden");
        $("confirmation").scrollIntoView({ behavior: "smooth" });
      }
    });
    Object.keys(f).forEach(k => f[k] && f[k].addEventListener("blur", checks[k]));
    document.querySelectorAll('input[name="coPayment"]').forEach(r => r.addEventListener("change", () => { otpVerified = false; generatedOtp = ""; if (otpStatus) otpStatus.classList.add("hidden"); if (otpSection) otpSection.classList.add("hidden"); if (otpInput) otpInput.value = ""; updateDetailsVisibility(); renderSummary(); checks.paymentConfirm(); }));
    if (confirmBox) confirmBox.addEventListener("change", checks.paymentConfirm);
    if (accountInput) accountInput.addEventListener("blur", checks.paymentConfirm);
    if (accountNameInput) accountNameInput.addEventListener("blur", checks.paymentConfirm);
    updateDetailsVisibility();
  }

  function renderReceipt(order){
    const box = $("confirmation");
    const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const when = new Date(order.createdAt).toLocaleString("en-PH", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    let items = "";
    for (const it of order.items) items += `<tr><td>${esc(it.name)}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${peso(it.price)}</td><td style="text-align:right">${peso(it.total)}</td></tr>`;
    box.innerHTML =
      `<div class="receipt">
        <div class="receipt-head">
          <div class="receipt-brand"><img src="logo.png" alt="Toto logo"><div><strong>Toto</strong><small>Solid basta si Toto!</small></div></div>
          <div class="receipt-meta">
            <p><strong>Order #:</strong> ${esc(order.id)}</p>
            <p><strong>Date:</strong> ${when}</p>
            <p><strong>Payment Method:</strong> ${PAYMENT_LABELS[order.paymentMethod]}</p>
          </div>
        </div>
        <div class="receipt-to">
          <strong>Deliver to:</strong>
          <p>${esc(order.customerName)}</p>
          <p>${esc(order.customerPhone)}</p>
          <p>${esc(order.customerAddress)}</p>
        </div>
        <table>
          <thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead>
          <tbody>${items}</tbody>
        </table>
        <div class="receipt-totals">
          <div class="row"><span>Subtotal</span><span>${peso(order.subtotal)}</span></div>
          <div class="row"><span>Delivery fee</span><span>${peso(order.fee)}</span></div>
          <div class="row total"><span>Order total</span><span>${peso(order.total)}</span></div>
        </div>
        <div class="receipt-foot">Thank you for ordering with Toto! Solid basta si Toto!</div>
      </div>
      <div class="cta" style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:1.5rem">
        <button type="button" class="btn" onclick="window.print()">Print Receipt</button>
        <a class="btn secondary" href="menu.html">Order Again</a>
      </div>`;
  }
  renderCart();
}

// ====== CONTACT PAGE ======
if ($("contactForm")){
  const n = $("cName"), m = $("cEmail"), p = $("cPhone"), g = $("cMessage");
  const checks = [
    () => setFieldError(n, $("cNameErr"), n.value.trim().length < 2 ? "Full name is required." : ""),
    () => setFieldError(m, $("cEmailErr"), m.value.trim() === "" ? "Email address is required." :
      !EMAIL_RE.test(m.value.trim()) ? "Enter a valid email, e.g. juan@email.com." : ""),
    () => setFieldError(p, $("cPhoneErr"), p.value.trim() === "" ? "Phone number is required." :
      !PHONE_RE.test(p.value.replace(/[\s-]/g, "")) ? "Enter a valid PH mobile number, e.g. 09171234567." : ""),
    () => setFieldError(g, $("cMessageErr"), g.value.trim().length < 10 ? "Please write a message of at least 10 characters." : "")
  ];
  [n, m, p, g].forEach((el, i) => el.addEventListener("blur", checks[i]));
  $("contactForm").addEventListener("submit", ev => {
    ev.preventDefault();
    const ok = checks.map(c => c()).every(Boolean);
    $("contactSuccess").classList.toggle("hidden", !ok);
    if (ok){
      $("contactSuccess").textContent = "Salamat, " + n.value.trim() + "! Your message passed validation.";
      $("contactForm").reset();
    }
  });
}

// ====== SIGN IN PAGE ======
if ($("signinForm")){
  const roleBtns = document.querySelectorAll(".role-btn");
  const roleInput = $("role");
  const riderNote = $("riderNote");
  roleBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      roleBtns.forEach(b => { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      roleInput.value = btn.dataset.role;
      if (riderNote) riderNote.classList.toggle("hidden", btn.dataset.role !== "rider");
    });
  });

  const siEmail = $("siEmail"), siPassword = $("siPassword");
  const siEmailErr = $("siEmailErr"), siPasswordErr = $("siPasswordErr"), siFormErr = $("siFormErr");
  const setFieldError = (input, errEl, message) => {
    errEl.textContent = message;
    input.classList.toggle("bad", message !== "");
    return message === "";
  };

  $("signinForm").addEventListener("submit", ev => {
    ev.preventDefault();
    let ok = true;
    ok = setFieldError(siEmail, siEmailErr, siEmail.value.trim() === "" ? "Email address is required." : !EMAIL_RE.test(siEmail.value.trim()) ? "Enter a valid email address." : "") && ok;
    ok = setFieldError(siPassword, siPasswordErr, siPassword.value.trim() === "" ? "Password is required." : "") && ok;
    siFormErr.textContent = "";
    if (!ok) return;

    const role = roleInput.value;
    const users = loadUsers();
    const found = users.find(u => u.email === siEmail.value.trim() && u.password === siPassword.value);
    if (!found) {
      siFormErr.textContent = "Invalid email or password.";
      return;
    }
    if (found.role !== role) {
      siFormErr.textContent = "Account type does not match. Please select the correct account type.";
      return;
    }
    const user = { email: found.email, name: found.name, role: found.role, signedIn: true, at: Date.now() };
    setUser(user);
    siFormErr.className = "error ok";
    siFormErr.textContent = "Welcome back! Redirecting to your dashboard...";
    setTimeout(() => { location.href = "dashboard.html"; }, 600);
  });
}

// ====== SIGN UP PAGE ======
if ($("signupForm")){
  const roleBtns = document.querySelectorAll(".role-btn");
  const roleInput = $("suRole");
  roleBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      roleBtns.forEach(b => { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      roleInput.value = btn.dataset.role;
    });
  });

  const suName = $("suName"), suEmail = $("suEmail"), suPhone = $("suPhone");
  const suPassword = $("suPassword"), suConfirm = $("suConfirmPassword");
  const suNameErr = $("suNameErr"), suEmailErr = $("suEmailErr"), suPhoneErr = $("suPhoneErr");
  const suPasswordErr = $("suPasswordErr"), suConfirmErr = $("suConfirmPasswordErr");
  const suFormErr = $("suFormErr");
  const setFieldError = (input, errEl, message) => {
    errEl.textContent = message;
    input.classList.toggle("bad", message !== "");
    return message === "";
  };
  const strengthFill = $("strengthFill");
  const strengthText = $("strengthText");
  const REQS = { length: /.{8,}/, upper: /[A-Z]/, lower: /[a-z]/, digit: /\d/, special: /[^A-Za-z0-9]/ };
  function evaluatePassword(value){
    let met = 0;
    for (const key in REQS) if (REQS[key].test(value)) met++;
    let level = "Weak", color = "#d9534f";
    if (met >= 4) { level = "Strong"; color = "#2e7d32"; }
    else if (met >= 3) { level = "Fair"; color = "#F2B01E"; }
    return { met, level, color, total: Object.keys(REQS).length };
  }
  if (suPassword){
    suPassword.addEventListener("input", () => {
      const { met, level, color, total } = evaluatePassword(suPassword.value);
      if (strengthFill){ strengthFill.style.width = (met / total * 100) + "%"; strengthFill.style.background = color; }
      if (strengthText){ strengthText.textContent = level; strengthText.style.color = color; }
      for (const key in REQS){
        const el = document.querySelector("[data-req='" + key + "']");
        if (el) el.classList.toggle("met", REQS[key].test(suPassword.value));
      }
    });
  }

  $("signupForm").addEventListener("submit", ev => {
    ev.preventDefault();
    let ok = true;
    ok = setFieldError(suName, suNameErr, suName.value.trim().length < 2 ? "Full name is required." : "") && ok;
    ok = setFieldError(suEmail, suEmailErr, suEmail.value.trim() === "" ? "Email address is required." :
      !EMAIL_RE.test(suEmail.value.trim()) ? "Enter a valid email address." : "") && ok;
    ok = setFieldError(suPhone, suPhoneErr, suPhone.value.trim() === "" ? "Phone number is required." :
      !PHONE_RE.test(suPhone.value.replace(/[\s-]/g, "")) ? "Enter a valid PH mobile number, e.g. 09751234567." : "") && ok;
    ok = setFieldError(suPassword, suPasswordErr, suPassword.value.trim() === "" ? "Password is required." :
      suPassword.value.length < 8 ? "Password must be at least 8 characters." : "") && ok;
    ok = setFieldError(suConfirm, suConfirmErr, suConfirm.value !== suPassword.value ? "Passwords do not match." : "") && ok;
    const { met } = evaluatePassword(suPassword.value);
    if (met < 3){
      suFormErr.textContent = "Please create a stronger password (at least 3 of the 4 requirements).";
      return;
    }
    suFormErr.textContent = "";
    if (!ok) return;

    const email = suEmail.value.trim();
    const users = loadUsers();
    if (users.some(u => u.email === email)){
      suFormErr.textContent = "An account with this email already exists. Please sign in instead.";
      return;
    }
    const newUser = { name: suName.value.trim(), email, phone: suPhone.value.replace(/[\s-]/g, ""), role: roleInput.value, password: suPassword.value, createdAt: Date.now() };
    users.push(newUser);
    saveUsers(users);
    suFormErr.className = "error ok";
    suFormErr.textContent = "Account created! Please sign in to continue.";
    setTimeout(() => { location.href = "signin.html"; }, 800);
  });
}

// ====== DASHBOARD PAGE ======
if ($("dashName")){
  const user = getUser();
  if (!user) location.href = "signin.html";
  $("dashName").textContent = user.name;
  const roleBadge = $("dashRole");
  if (roleBadge){ roleBadge.textContent = ROLE_LABEL[user.role] || user.role; roleBadge.className = "role-badge " + user.role; }
  renderDashboard();
  initDashboardTabs();
}

function initDashboardTabs(){
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll("[id^='tab-']").forEach(p => p.classList.add("hidden"));
      $("tab-" + btn.dataset.tab).classList.remove("hidden");
      if (btn.dataset.tab === "orders") renderOrdersTable();
      if (btn.dataset.tab === "overview") renderOverview();
    });
  });
}

function renderDashboard(){
  renderOverview();
  const tab = document.querySelector(".tab.active");
  if (tab && tab.dataset.tab === "orders") renderOrdersTable();
}

function ordersByRole(orders, role){
  if (role === "vendee") return orders.filter(o => o.customerEmail === getUser().email);
  return orders;
}

function statusOptions(current, canChange){
  const states = ["pending", "preparing", "ready", "delivered", "cancelled"];
  let html = "<select class=\"status-select\" data-status=\"" + current + "\">";
  for (const s of states) html += "<option value=\"" + s + "\" " + (s === current ? "selected" : "") + ">" + s.charAt(0).toUpperCase() + s.slice(1) + "</option>";
  html += "</select>";
  if (canChange) html += " <button type=\"button\" class=\"btn small status-save\">Update</button>";
  return html;
}

function renderOverview(){
  const user = getUser();
  const role = user.role;
  const orders = loadOrders();
  const roleOrders = ordersByRole(orders, role);
  const panel = $("tab-overview");
  if (!panel) return;
  let html = "";
  if (role === "vendor"){
    const products = loadProducts();
    const pending = roleOrders.filter(o => o.status === "pending").length;
    const totalSales = roleOrders.reduce((s, o) => s + o.total, 0);
    html +=
      `<div class="stats">
        <div class="stat"><div class="value">${orders.length}</div><div class="label">Total Orders</div></div>
        <div class="stat"><div class="value">${peso(totalSales)}</div><div class="label">Total Sales</div></div>
        <div class="stat"><div class="value">${pending}</div><div class="label">Pending Orders</div></div>
      </div>
      <h3>Your Products</h3>
      <div class="products-grid" id="vendorProducts"></div>
      <div style="margin-top:1.5rem">
        <h3 style="display:inline-block;margin-right:1rem">Add Product</h3>
        <form id="vendorAddForm" style="display:inline-block;vertical-align:top">
          <input type="text" id="vaName" placeholder="Product name" style="width:170px;padding:.6rem;border:2px solid var(--line);border-radius:8px;margin-right:.5rem">
          <input type="number" id="vaPrice" placeholder="Price" style="width:110px;padding:.6rem;border:2px solid var(--line);border-radius:8px;margin-right:.5rem">
          <input type="file" id="vaImage" accept="image/*" style="margin-right:.5rem">
          <button type="submit" class="btn">Add</button>
        </form>
      </div>`;
    panel.innerHTML = html;
    renderVendorProducts();
    if (!$("vendorAddForm").dataset.listener){
      $("vendorAddForm").dataset.listener = "1";
      $("vendorAddForm").addEventListener("submit", e => {
        e.preventDefault();
        const name = $("vaName").value.trim();
        const price = Number($("vaPrice").value);
        if (!name || !price) return;
        const fileInput = $("vaImage");
        const file = fileInput && fileInput.files && fileInput.files[0];
        const finish = (img) => {
          const products = loadProducts();
          products.push({ id: "prod-" + Date.now(), name, price, img: img || "sinigang.jpg", desc: "Added by vendor.", available: true });
          saveProducts(products);
          $("vaName").value = ""; $("vaPrice").value = ""; if (fileInput) fileInput.value = "";
          renderVendorProducts();
          renderProducts();
        };
        if (file) {
          const reader = new FileReader();
          reader.onload = () => finish(reader.result);
          reader.readAsDataURL(file);
        } else {
          finish("sinigang.jpg");
        }
      });
    }
  } else if (role === "vendee"){
    const totalSpent = roleOrders.reduce((s, o) => s + o.total, 0);
    const last = roleOrders.slice().sort((a, b) => b.createdAt - a.createdAt)[0];
    html +=
      `<div class="stats">
        <div class="stat"><div class="value">${roleOrders.length}</div><div class="label">Your Orders</div></div>
        <div class="stat"><div class="value">${peso(totalSpent)}</div><div class="label">Total Spent</div></div>
        <div class="stat"><div class="value">${last ? last.id : "—"}</div><div class="label">Last Order</div></div>
      </div>
      <h3>Reorder Favorites</h3>
      <p style="color:var(--muted)">Open the Menu page to browse food, add items to your cart, and check out.</p>
      <a class="btn" href="menu.html">Go to Menu</a>`;
    panel.innerHTML = html;
  } else {
    const jobs = roleOrders.filter(o => o.status !== "delivered" && o.status !== "cancelled").length;
    const done = roleOrders.filter(o => o.status === "delivered").length;
    html +=
      `<div class="stats">
        <div class="stat"><div class="value">${jobs}</div><div class="label">Active Jobs</div></div>
        <div class="stat"><div class="value">${done}</div><div class="label">Delivered</div></div>
        <div class="stat"><div class="value">${roleOrders.length}</div><div class="label">All Orders</div></div>
      </div>
      <h3>Delivery Jobs</h3>
      <p style="color:var(--muted)">Orders ready for delivery appear below. Mark an order as delivered once you complete the drop-off.</p>`;
    panel.innerHTML = html;
    renderOrdersTable();
  }
}

function renderVendorProducts(){
  const box = $("vendorProducts");
  if (!box) return;
  const products = loadProducts();
  box.innerHTML = "";
  products.forEach(p => {
    const el = document.createElement("div");
    el.className = "product-card";
    el.innerHTML =
      `<img src="${p.img}" alt="${p.name}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:.5rem">
       <h4>${p.name}</h4>
       <div class="price">${peso(p.price)}</div>
       <label style="display:flex;align-items:center;gap:.5rem;margin-top:.6rem;font-size:.9rem">
         <input type="checkbox" ${p.available ? "checked" : ""} data-pid="${p.id}"> Available
       </label>
       <button type="button" class="link-btn" style="margin-top:.5rem" data-pid="${p.id}">Remove</button>`;
    el.querySelector("input").addEventListener("change", () => {
      const products = loadProducts();
      const p2 = products.find(x => x.id === p.id);
      if (p2){ p2.available = el.querySelector("input").checked; saveProducts(products); renderProducts(); }
    });
    el.querySelector(".link-btn").addEventListener("click", () => {
      if (!confirm("Remove this product?")) return;
      const products = loadProducts().filter(x => x.id !== p.id);
      saveProducts(products);
      renderVendorProducts();
      renderProducts();
    });
    box.appendChild(el);
  });
}

function renderOrdersTable(){
  const panel = $("tab-orders");
  if (!panel) return;
  const user = getUser();
  const orders = ordersByRole(loadOrders(), user.role).slice().sort((a, b) => b.createdAt - a.createdAt);
  let html = `<h3>${user.role === "vendor" ? "All Orders" : user.role === "rider" ? "Delivery Jobs" : "Your Orders"}</h3>`;
  if (!orders.length){ html += `<p class="msg info">No orders yet.</p>`; panel.innerHTML = html; return; }
  html += `<div class="table-wrap"><table><thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead><tbody>`;
  for (const o of orders){
    const items = o.items.map(it => it.qty + "× " + it.name).join(", ");
    const canChange = user.role === "vendor" || (user.role === "rider" && (o.status === "pending" || o.status === "preparing" || o.status === "ready"));
    html += `<tr><td><strong>${o.id}</strong></td><td>${esc(o.customerName)}<br><span style="font-size:.85rem;color:var(--muted)">${esc(o.customerEmail)}</span></td><td>${esc(items)}</td><td style="text-align:right">${peso(o.total)}</td><td>${PAYMENT_LABELS[o.paymentMethod]}</td><td>${statusOptions(o.status, canChange)}</td><td>`;
    if (user.role === "vendee"){
      html += `<button type="button" class="btn small reorder-btn" data-id="${o.id}">Reorder</button>`;
    } else if (user.role === "rider" && canChange){
      html += `<button type="button" class="btn small mark-delivered" data-id="${o.id}">Mark Delivered</button>`;
    }
    html += `</td></tr>`;
  }
  html += `</tbody></table></div>`;
  panel.innerHTML = html;
  panel.querySelectorAll(".status-save").forEach(btn => {
    btn.addEventListener("click", () => {
      const row = btn.closest("tr");
      const sel = row.querySelector(".status-select");
      const id = row.querySelector("strong").textContent;
      updateOrderStatus(id, sel.value);
    });
  });
  panel.querySelectorAll(".reorder-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const order = loadOrders().find(o => o.id === id);
      if (!order) return;
      const cart = loadCart();
      for (const it of order.items) cart[it.id] = Math.min((cart[it.id] || 0) + it.qty, MAX_QTY);
      saveCart(cart);
      updateBadge();
      location.href = "menu.html";
    });
  });
  panel.querySelectorAll(".mark-delivered").forEach(btn => {
    btn.addEventListener("click", () => {
      updateOrderStatus(btn.dataset.id, "delivered");
    });
  });
}

function updateOrderStatus(id, status){
  const orders = loadOrders();
  const o = orders.find(x => x.id === id);
  if (!o) return;
  o.status = status;
  saveOrders(orders);
  renderOrdersTable();
  renderOverview();
}

function esc(s){ return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

initAuth();
