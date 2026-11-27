var SUPABASE_URL = 'https://hjneakiolcovvjhvosmw.supabase.co', SUPABASE_KEY = 'sb_publishable_EHqhiQRwzTR1AMSVCygntw_pepD5zkN';
var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
var DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
var now = new Date(), Y = now.getFullYear(), M = now.getMonth(), S = { st: [], en: {}, se: [], at: {} }, pend = null, ed = null, sb;
function $(i) { return document.getElementById(i) }
function pad(n) { return String(n).padStart(2, '0') }
function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
function ok(r) { if (r.error) { $('msg').textContent = 'حدث خطأ: ' + r.error.message; return false } $('msg').textContent = ''; return true }
function dt(s) { return new Date(s + 'T00:00') }

async function load() {
  var ms = Y + '-' + pad(M + 1) + '-01', nx = iso(new Date(Y, M + 1, 1));
  var r0 = await sb.rpc('ensure_sessions', { m: ms }); if (!ok(r0)) return;
  var r = await Promise.all([sb.from('students').select('*').eq('active', true), sb.from('enrollments').select('*').eq('month', ms), sb.from('sessions').select('*').gte('session_date', ms).lt('session_date', nx).order('session_date')]);
  for (var i = 0; i < 3; i++)if (!ok(r[i])) return;
  S.st = r[0].data; S.se = r[2].data; S.en = {}; r[1].data.forEach(function (e) { S.en[e.student_id] = e });
  var rp = await sb.from('enrollments').select('student_id,enrolled,month').lt('month', ms).order('month', { ascending: false }).limit(1000);
  if (!ok(rp)) return;
  var prev = {};
  rp.data.forEach(function (x) { if (!(x.student_id in prev)) prev[x.student_id] = x.enrolled });
  var miss = S.st.filter(function (u) { return !S.en[u.id] && u.created_at.slice(0, 7) <= ms.slice(0, 7) }).map(function (u) { return { month: ms, student_id: u.id, enrolled: (u.id in prev) ? prev[u.id] : true, paid: false } });
  if (miss.length) { var ri = await sb.from('enrollments').upsert(miss, { onConflict: 'month,student_id', ignoreDuplicates: true }); if (!ok(ri)) return; miss.forEach(function (e) { S.en[e.student_id] = e }) }
  S.at = {}; var ids = S.se.map(function (s) { return s.id });
  if (ids.length) { var ra = await sb.from('attendance').select('*').in('session_id', ids); if (!ok(ra)) return; ra.data.forEach(function (a) { S.at[a.session_id + '|' + a.student_id] = a.status }) }
  render(); renderSp();
}

function render() {
  $('mn').textContent = MN[M] + ' ' + Y;
  var act = S.se.filter(function (s) { return s.kind != 'cancelled' }), q = $('q').value.trim(),
    list = S.st.filter(function (u) { return S.en[u.id] }).sort(function (a, b) { return (S.en[b.id].enrolled - S.en[a.id].enrolled) || a.name.localeCompare(b.name, 'ar') }),
    en = 0, pd = 0, pr = 0, ab = 0, sep = 0, out = '';
  list.forEach(function (u) { var e = S.en[u.id]; if (e.enrolled) { en++; if (e.paid) pd++; act.forEach(function (s) { var v = S.at[s.id + '|' + u.id]; if (v == 'P') pr++; else if (v == 'A') ab++ }) } });
  $('stats').innerHTML = '<div class="stat"><b>' + en + '</b><span>مشترك هذا الشهر</span></div><div class="stat"><b>' + pd + '</b><span>دفعوا</span></div><div class="stat"><b>' + (pr + ab ? Math.round(pr * 100 / (pr + ab)) + '٪' : '–') + '</b><span>نسبة الحضور</span></div>';
  list.filter(function (u) { return !q || u.name.indexOf(q) > -1 }).forEach(function (u) {
    var e = S.en[u.id], ph = u.guardian_phone || '', wa = 'https://wa.me/20' + ph.replace(/^0/, '').replace(/\D/g, '');
    if (!e.enrolled && !sep) { sep = 1; out += '<div class="sep">غير مشتركين هذا الشهر</div>' }
    out += '<div class="stu' + (e.enrolled ? '' : ' off') + '"><div class="top"><div>' + (ed == u.id ? '<div class="row"><input type="text" id="en" value="' + esc(u.name) + '"><input type="text" id="ep" dir="ltr" inputmode="tel" placeholder="رقم ولي الأمر" value="' + esc(ph) + '"><button class="btn" data-a="es" data-id="' + u.id + '">حفظ</button><button class="btn ghost" data-a="ec" data-id="' + u.id + '">إلغاء</button></div>' : '<div class="nm">' + esc(u.name) + '</div>' + (ph ? '<div class="ph"><span dir="ltr">' + esc(ph) + '</span><a href="tel:' + esc(ph) + '">اتصال</a><a href="' + wa + '" target="_blank" rel="noopener">واتساب</a></div>' : '<div class="ph">لا يوجد رقم</div>')) + '</div>'
      + '<div class="row"><button class="chip" role="switch" aria-checked="' + e.enrolled + '" data-a="e" data-id="' + u.id + '">مشترك</button>' + (e.enrolled ? '<button class="chip" role="switch" aria-checked="' + e.paid + '" data-a="p" data-id="' + u.id + '">دفع</button>' : '') + '</div></div>';
    if (e.enrolled) { out += '<div class="days">'; act.forEach(function (s) { var d = dt(s.session_date), v = S.at[s.id + '|' + u.id] || ''; out += '<button class="d ' + v + '" data-a="d" data-id="' + u.id + '" data-s="' + s.id + '" aria-label="' + DN[d.getDay()] + ' ' + d.getDate() + '"><small>' + DN[d.getDay()] + '</small><b>' + d.getDate() + '</b><i>' + (v == 'P' ? '✓' : v == 'A' ? '✗' : '') + '</i></button>' }); out += '</div>' }
    out += '<button class="del" data-a="ed" data-id="' + u.id + '">تعديل الاسم والرقم</button> <button class="del' + (pend == u.id ? ' sure' : '') + '" data-a="x" data-id="' + u.id + '">' + (pend == u.id ? 'اضغط مرة أخرى للتأكيد (الطالب يُخفى ولا تُحذف بياناته)' : 'إخفاء الطالب') + '</button></div>'
  });
  $('list').innerHTML = out || '<div class="empty">لا يوجد طلاب. أضف طالبًا من زر «+ طالب».</div>';
}

function renderSp() {
  $('sl').innerHTML = S.se.map(function (s) { var d = dt(s.session_date); return '<button class="sc' + (s.kind == 'cancelled' ? ' x' : '') + '" data-a="sk" data-s="' + s.id + '">' + DN[d.getDay()] + ' ' + d.getDate() + (s.kind == 'extra' ? ' ＋' : '') + '</button>' }).join('') || '<span style="color:var(--mute);font-size:13px">لا توجد أيام</span>';
  if (!$('wd').innerHTML) $('wd').innerHTML = DN.map(function (n, i) { return '<label><input type="checkbox" value="' + i + '">' + n + '</label>' }).join('');
}
async function loadRules() {
  var r = await sb.from('schedule_rules').select('*').order('valid_from'); if (!ok(r)) return;
  $('rl').textContent = 'المواعيد المسجلة: ' + r.data.map(function (x) { return x.weekdays.map(function (i) { return DN[i] }).join('، ') + ' (من ' + x.valid_from + (x.valid_to ? ' إلى ' + x.valid_to : '') + ')' }).join(' ثم ');
}

$('list').addEventListener('click', async function (e) {
  var b = e.target.closest('button[data-a]'); if (!b) return; var a = b.dataset.a, id = b.dataset.id, en = S.en[id];
  if (a != 'x') pend = null;
  if (a == 'e' || a == 'p') { if (a == 'e') en.enrolled = !en.enrolled; else en.paid = !en.paid; en.updated_at = new Date().toISOString(); render(); if (!ok(await sb.from('enrollments').upsert(en, { onConflict: 'month,student_id' }))) load() }
  else if (a == 'd') {
    var k = b.dataset.s + '|' + id, v = S.at[k] == 'P' ? 'A' : 'P'; S.at[k] = v; render();
    if (!ok(await sb.from('attendance').upsert({ session_id: b.dataset.s, student_id: id, status: v, updated_at: new Date().toISOString() }, { onConflict: 'session_id,student_id' }))) load()
  }
  else if (a == 'ed') { ed = id; render(); var ei = $('en'); if (ei) ei.focus() }
  else if (a == 'ec') { ed = null; render() }
  else if (a == 'es') { var nm = $('en').value.trim(); if (!nm) { $('en').focus(); return } if (ok(await sb.from('students').update({ name: nm, guardian_phone: $('ep').value.trim() }).eq('id', id))) { ed = null; load() } }
  else if (a == 'x') { if (pend == id) { pend = null; if (ok(await sb.from('students').update({ active: false }).eq('id', id))) load() } else { pend = id; render(); setTimeout(function () { if (pend == id) { pend = null; render() } }, 3500) } }
});
$('sp').addEventListener('click', async function (e) {
  var b = e.target.closest('button[data-a]'); if (!b) return;
  if (b.dataset.a == 'sk') { var s = S.se.find(function (x) { return x.id == b.dataset.s }); if (ok(await sb.from('sessions').update({ kind: s.kind == 'cancelled' ? 'regular' : 'cancelled' }).eq('id', s.id))) load() }
});
$('xa').onclick = async function () { var d = $('xd').value; if (!d) return; if (ok(await sb.from('sessions').upsert({ session_date: d, kind: 'extra' }, { onConflict: 'session_date' }))) { $('xd').value = ''; load() } };
$('cs').onclick = async function () {
  var days = [].slice.call(document.querySelectorAll('#wd input:checked')).map(function (i) { return +i.value }), d = $('fd').value;
  if (!days.length || !d) { $('msg').textContent = 'اختر أيام الأسبوع وتاريخ البداية'; return }
  if (ok(await sb.rpc('change_schedule', { days: days, from_date: d }))) { loadRules(); load() }
};
function shift(n) { M += n; if (M < 0) { M = 11; Y-- } if (M > 11) { M = 0; Y++ } pend = null; load() }
$('prev').onclick = function () { shift(-1) }; $('next').onclick = function () { shift(1) };
$('q').oninput = render;
$('tg').onclick = function () { $('add').hidden = !$('add').hidden; if (!$('add').hidden) $('an').focus() };
$('sg').onclick = function () { $('sp').hidden = !$('sp').hidden; if (!$('sp').hidden) loadRules() };
$('as').onclick = async function () {
  var n = $('an').value.trim(); if (!n) { $('an').focus(); return }
  if (ok(await sb.from('students').insert({ name: n, guardian_phone: $('ap').value.trim() }))) { $('an').value = ''; $('ap').value = ''; load() }
};
$('lg').onclick = async function () { var r = await sb.auth.signInWithPassword({ email: $('em').value.trim(), password: $('pw').value }); $('le').textContent = r.error ? 'البريد أو كلمة السر غير صحيحة' : '' };
$('pw').addEventListener('keydown', function (e) { if (e.key == 'Enter') $('lg').click() });
$('lo').onclick = function () { sb.auth.signOut() };
function gate(on) { $('login').hidden = on; $('app').hidden = !on; if (on) load() }
if (SUPABASE_URL.indexOf('http') != 0) { document.body.innerHTML = '<main><p class="err">ضع رابط المشروع ومفتاح anon في أول الكود (SUPABASE_URL و SUPABASE_KEY).</p></main>' }
else {
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  sb.auth.getSession().then(function (r) { gate(!!r.data.session) });
  sb.auth.onAuthStateChange(function (ev, s) { if (ev == 'SIGNED_IN' || ev == 'SIGNED_OUT') gate(!!s) })
}
