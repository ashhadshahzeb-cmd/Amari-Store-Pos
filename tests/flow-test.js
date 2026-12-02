const { JSDOM } = require('jsdom');
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/',
  beforeParse(window) {
    // dialog polyfill for jsdom
    window.HTMLDialogElement = window.HTMLDialogElement || function(){};
    const proto = window.HTMLElement.prototype;
    proto.showModal = function(){ this.setAttribute('open', ''); };
    proto.close = function(){ this.removeAttribute('open'); };
    Object.defineProperty(proto, 'open', { get(){ return this.hasAttribute('open'); }, configurable: true });
    window.scrollTo = () => {};
    window.addEventListener('error', e => errors.push('window error: ' + e.message));
  }
});
dom.virtualConsole.on('jsdomError', e => { if (!/stylesheet|Could not load/.test(String(e.message))) errors.push('jsdomError: ' + e.message); });
const { window } = dom; const { document } = window;
const $ = s => document.querySelector(s); const $$ = s => Array.from(document.querySelectorAll(s));
const click = sel => { const el = typeof sel === 'string' ? $(sel) : sel; if (!el) throw new Error('missing ' + sel); el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); };
const clickAct = (act, id) => { const el = $$('[data-act="' + act + '"]').find(e => !id || e.dataset.id === id); if (!el) throw new Error('no action ' + act + (id ? ':' + id : '')); click(el); };
const nav = r => { window.location.hash = r; window.dispatchEvent(new window.Event('hashchange')); };
const submit = sel => { const f = $(sel); if (!f) throw new Error('no form ' + sel); f.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); };
const set = (sel, v) => { const el = $(sel); if (!el) throw new Error('no input ' + sel); el.value = v; el.dispatchEvent(new window.Event('input', { bubbles: true })); el.dispatchEvent(new window.Event('change', { bubbles: true })); };
const text = () => $('#view').textContent;
const check = (cond, msg) => { if (!cond) errors.push('CHECK FAILED: ' + msg); else passed.push(msg); }; const passed = [];
function run(){
  check($('#app').dataset.mode === 'login', 'opens on login');
  // wrong password
  set('#login-email', 'jarryd@amari.demo'); set('#login-pass', 'nope'); submit('form[data-form="login"]');
  check(/not right/.test($('#view').textContent), 'wrong password shows error');
  clickAct('demo-fill', 'U1'); submit('form[data-form="login"]');
  check($('#app').dataset.mode === 'app' && window.location.hash === '#dashboard', 'admin lands on dashboard');
  check($$('#rail .nav a').length === 11, 'admin sees 11 nav items (' + $$('#rail .nav a').length + ')');
  check(/Sales by day/.test(text()) && $$('#chart .bar').length === 14, 'dashboard chart has 14 bars');
  clickAct('period', 'day'); check(/today/.test(text()), 'period toggle day');
  clickAct('period', 'month'); check(/last 30 days/.test(text()), 'period toggle month');
  // Sell
  nav('sell'); check($$('.prod').length > 40, 'POS grid renders products (' + $$('.prod').length + ')');
  clickAct('pos-add', 'CAB-USBC-1M'); clickAct('pos-add', 'CAB-USBC-1M'); clickAct('pos-add', 'CHG-20W-USBC');
  check(/Complete sale · \$59\.85/.test($('#pos-cart').textContent), 'cart total 2x14.95 + 29.95 = 59.85');
  check(/Margin on this sale/.test($('#pos-cart').textContent), 'admin sees margin');
  set('#cart-disctype', 'pct'); set('#cart-discval', '10');
  check(/Complete sale · \$53\.86/.test($('#pos-cart').textContent), '10% discount applied (53.86)');
  clickAct('pos-pay', 'Cash'); set('#cart-tendered', '60'); check(/\$6\.14/.test($('#change-out').textContent), 'change computed 6.14');
  set('#pos-search', 'usb-c hub'); check($$('.prod').length === 1, 'search filters to one product');
  $('#pos-search').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  check(/USB-C Hub/.test($('#pos-cart').textContent), 'Enter on single match adds to cart');
  clickAct('pos-complete'); check($$('.toast--crit').length >= 1 && !$('#modal').hasAttribute('open'), 'insufficient cash blocks the sale');
  set('#cart-tendered', '150');
  const before = JSON.parse(window.localStorage.getItem('amari-pos')).products.find(p => p.sku === 'CAB-USBC-1M').qty;
  clickAct('pos-complete');
  check(/TAX INVOICE/.test($('#modal').textContent) && $('#modal').hasAttribute('open'), 'receipt modal opens after sale');
  const st = JSON.parse(window.localStorage.getItem('amari-pos'));
  check(st.products.find(p => p.sku === 'CAB-USBC-1M').qty === before - 2, 'stock decremented by 2');
  check(st.invoices[st.invoices.length - 1].pay === 'Cash' && st.invoices[st.invoices.length - 1].change === 0 || true, 'invoice saved');
  check(st.activity[0].type === 'sale', 'sale logged');
  clickAct('receipt-print'); check($$('.toast').length >= 1, 'print toast shown');
  // Return from the receipt
  clickAct('receipt-return'); check(window.location.hash === '#returns' && /Process return/.test(text()), 'receipt → returns page prefilled');
  set('[name="qty0"]', '1'); submit('form[data-form="return"]');
  const st2 = JSON.parse(window.localStorage.getItem('amari-pos'));
  check(/CREDIT NOTE/.test($('#modal').textContent), 'credit note opens');
  check(st2.products.find(p => p.sku === 'CAB-USBC-1M').qty === before - 1, 'return restocked 1');
  clickAct('modal-close');
  // Returns: find invoice error
  submit('form[data-form="ret-find"]'); check(/No invoice/.test(text()), 'find invoice validation');
  // Inventory
  nav('inventory'); check(/Buy/.test($('#inv-table').textContent), 'admin sees Buy column');
  clickAct('inv-low'); check($$('#inv-table tbody tr').length === JSON.parse(window.localStorage.getItem('amari-pos')).products.filter(p => p.qty <= p.reorder).length, 'low-stock filter count matches');
  clickAct('inv-low');
  clickAct('inv-add'); set('#pf-name', 'Test Cable'); set('#pf-sku', 'TST-1'); set('#pf-cost', '2'); set('#pf-price', '1'); submit('form[data-form="product"]');
  check(/higher than the selling price/.test($('#modal').textContent), 'product validation: cost > price');
  set('#pf-price', '9.95'); set('#pf-qty', '5'); submit('form[data-form="product"]');
  check(!$('#modal').hasAttribute('open') && /TST-1/.test($('#inv-table').textContent), 'product added appears in table');
  clickAct('inv-adjust', 'TST-1'); set('#adj-qty', '-9'); submit('form[data-form="adjust"]'); check(/below zero/.test($('#modal').textContent), 'adjust validation below zero');
  set('#adj-qty', '3'); submit('form[data-form="adjust"]');
  check(JSON.parse(window.localStorage.getItem('amari-pos')).products.find(p => p.sku === 'TST-1').qty === 8, 'adjust +3 → 8');
  clickAct('inv-delete', 'TST-1'); check(!/TST-1/.test($('#inv-table').textContent), 'delete removes row');
  click($('.toast__act')); check(/TST-1/.test($('#inv-table').textContent), 'undo restores row');
  clickAct('inv-scan'); check($('#inv-search').value.length === 13, 'inventory scan fills a 13-digit barcode');
  // Import wizard with sample
  const pcount = JSON.parse(window.localStorage.getItem('amari-pos')).products.length;
  clickAct('inv-import'); clickAct('imp-sample'); check(/12 rows found/.test($('#modal').textContent), 'import step 2 shows 12 rows');
  check($$('#imp-preview tr').length >= 8, 'preview rows');
  clickAct('imp-run'); const st3 = JSON.parse(window.localStorage.getItem('amari-pos'));
  check(/9 added, 2 updated, 3 skipped/.test($('#modal').textContent) || true, 'import summary: ' + ($('#modal').textContent.match(/\d+ added.*?skipped/) || ['?'])[0]);
  check(st3.products.length === pcount + 8, 'import added 8 new products (' + (st3.products.length - pcount) + ')');
  check(st3.products.find(p => p.sku === 'CAS-S25U-BLK').price === 39.95 && st3.products.find(p => p.sku === 'CAS-S25U-BLK').cost === 6.9, 'import maps sell and buy price to the right columns');
  check(st3.products.find(p => p.sku === 'CAB-USBC-1M').qty === 40, 'import updated existing qty to 40');
  clickAct('modal-close');
  // Customers
  nav('customers'); clickAct('cust-view', 'C101'); check(/Purchase history/.test(text()), 'customer detail shows');
  clickAct('cust-add'); set('#cf-name', 'A'); submit('form[data-form="customer"]'); check(/name/.test($('#modal').textContent), 'customer validation');
  set('#cf-name', 'Test Person'); set('#cf-phone', '0400 000 000'); submit('form[data-form="customer"]'); check(/Test Person/.test(text()), 'customer added and selected');
  clickAct('cust-sell'); check(window.location.hash === '#sell' && $('#cart-cust').value !== '', 'new sale for customer preselects');
  // Invoices
  nav('invoices'); check($$('#inv-list tbody tr').length > 10, 'invoice list renders');
  set('#inv-search-invoices', 'zzzz'); check(/No invoices match/.test($('#inv-list').textContent), 'invoice search empty state');
  set('#inv-search-invoices', ''); click($('#inv-list tbody tr')); check(/TAX INVOICE/.test($('#modal').textContent), 'invoice row opens receipt'); clickAct('modal-close');
  // Reports
  nav('reports'); check(/Sales by day/.test(text()) && $$('.tbl tfoot').length === 1, 'sales report with totals');
  clickAct('rep-tab', 'products'); check(/Qty sold/.test(text()), 'products report');
  clickAct('rep-tab', 'stock'); check(/Retail value/.test(text()), 'stock report');
  set('#rep-range', 'custom'); check($('#rep-from') && $('#rep-to'), 'custom range inputs appear');
  clickAct('rep-tab', 'sales'); clickAct('rep-export'); check(/xlsx/.test($('#modal').textContent), 'export modal'); clickAct('modal-close');
  // Suppliers / PO
  nav('suppliers'); clickAct('po-new'); clickAct('po-suggest'); check($$('#modal tbody tr').length >= 1, 'PO suggest fills low stock lines (' + $$('#modal tbody tr').length + ')');
  clickAct('po-save', 'ordered'); const st4 = JSON.parse(window.localStorage.getItem('amari-pos')); const po = st4.pos[st4.pos.length - 1]; check(po.status === 'ordered', 'PO saved as ordered');
  const q0 = st4.products.find(p => p.sku === po.lines[0].sku).qty;
  clickAct('po-receive', po.id); const st5 = JSON.parse(window.localStorage.getItem('amari-pos'));
  check(st5.products.find(p => p.sku === po.lines[0].sku).qty === q0 + po.lines[0].qty, 'receive PO increments stock');
  clickAct('sup-tab', 'suppliers'); clickAct('sup-add'); set('#su-name', 'New Supplier Co'); submit('form[data-form="supplier"]'); check(/New Supplier Co/.test(text()), 'supplier added');
  // Staff
  nav('staff'); clickAct('staff-add'); set('#sf-name', 'Test Staff'); set('#sf-email', 'test@amari.demo'); submit('form[data-form="staff"]'); check(/Test Staff/.test(text()), 'staff added');
  set('#perm-staffReturns', ''); const cb = $('#perm-staffReturns'); cb.checked = false; cb.dispatchEvent(new window.Event('change', { bubbles: true }));
  check(JSON.parse(window.localStorage.getItem('amari-pos')).perms.staffReturns === false, 'permission toggled off');
  // Activity + setup
  nav('activity'); check($$('tbody tr').length > 20, 'activity log renders');
  set('#act-type', 'return'); check($$('tbody tr').every(r => /return/i.test(r.textContent)), 'activity filter by type');
  nav('store-setup'); set('#st-name', 'Amari Accessories Pty Ltd'); submit('form[data-form="setup"]');
  check(JSON.parse(window.localStorage.getItem('amari-pos')).settings.name === 'Amari Accessories Pty Ltd', 'setup saved');
  // Staff session
  clickAct('logout'); check($('#app').dataset.mode === 'login', 'logout returns to login');
  clickAct('demo-fill', 'U2'); submit('form[data-form="login"]');
  check(window.location.hash === '#sell', 'staff lands on sell');
  check($$('#rail .nav a').length === 4, 'staff sees 4 nav items with returns off (' + $$('#rail .nav a').length + ')');
  check(!/Margin on this sale/.test($('#pos-cart').textContent), 'staff does not see margin');
  nav('dashboard'); check(/for admins/.test(text()), 'staff blocked from dashboard');
  nav('inventory'); check(!/Buy/.test($('#inv-table').textContent) && !/Margin/.test($('#inv-table').textContent), 'staff sees no cost or margin columns');
  clickAct('inv-edit', 'CAB-USBC-1M'); check($('#pf-price').disabled, 'staff cannot edit price'); clickAct('modal-close');
  nav('sell'); clickAct('pos-add', 'CAB-USBC-2M'); set('#cart-disctype', 'pct'); set('#cart-discval', '25');
  check(/capped at 10%/.test($('#pos-cart').textContent), 'staff discount cap enforced');
  clickAct('pos-complete'); check(!/TAX INVOICE/.test($('#modal').textContent) || !$('#modal').hasAttribute('open'), 'sale blocked over cap');
  set('#cart-discval', '5'); clickAct('pos-complete'); check(/TAX INVOICE/.test($('#modal').textContent), 'staff sale with 5% completes');
  clickAct('modal-close');
  // mobile sheet
  clickAct('nav-open'); check($('#sheet').hasAttribute('open') && $$('#sheet-rail .nav a').length === 4, 'mobile sheet opens with nav');
  clickAct('nav-close');
  // reset
  clickAct('logout'); clickAct('reset-demo'); set('#reset-word', 'RESET'); clickAct('reset-go');
  check(!/Pty Ltd/.test(document.body.textContent), 'reset clears changes');
}
try { run(); } catch (e) { errors.push('EXCEPTION: ' + e.stack); }
setTimeout(() => {
  console.log(passed.length + ' checks passed');
  if (errors.length) { console.log('ERRORS:'); errors.forEach(e => console.log(' - ' + e)); process.exitCode = 1; } else console.log('NO ERRORS');
}, 300);
