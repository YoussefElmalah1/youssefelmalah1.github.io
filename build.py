"""يولّد كل صفحات الموقع من data.js و site.json.  التشغيل: python build.py"""
from pathlib import Path
from html import escape as e
import json, re

R = Path(__file__).resolve().parent
read = lambda n: (R / n).read_text(encoding='utf8')
def write(n, s): (R / n).write_text(s, encoding='utf8')

cfg = json.loads(read('site.json'))
BASE = cfg['base_url'].strip().rstrip('/') + '/' if cfg['base_url'].strip() else ''
MAIL = cfg['contact_email'].strip()
PUB = cfg['adsense_publisher_id'].strip().removeprefix('ca-')
if BASE and not BASE.startswith('https://'): raise SystemExit('base_url لازم يبدأ بـ https://')
if PUB and not re.fullmatch(r'pub-\d{16}', PUB): raise SystemExit('adsense_publisher_id شكله: pub-0000000000000000')

def js_const(src, name):
    i = src.index('const ' + name); i = src.index('=', i) + 1
    return json.JSONDecoder().raw_decode(src[i:].lstrip())[0]
scenarios = js_const(read('data.js'), 'scenarios')
extra = js_const(read('extra.js'), 'extra')
art = dict(re.findall(r'^(\w+):`(<.*?)`[,}]', read('app.js'), re.M))

NAV = [('index.html', 'الرئيسية'), ('spy.html', '🕵️ من الجاسوس'), ('truth.html', 'الصراحة'), ('answer-wrong.html', 'جاوب غلط'), ('dialects.html', 'اللهجات'), ('challenge.html', 'التحدي')]
FOOT = [('about.html', 'عن الموقع'), ('privacy.html', 'سياسة الخصوصية'), ('terms.html', 'الشروط'), ('contact.html', 'اتصل بنا')]
APP = ['data.js', 'extra.js', 'fun.js', 'app.js']
V = '32'
made = []

def page(name, title, desc, main, scripts=(), css=(), main_attrs='', after='', ads=False, index=True):
    head = f'<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{e(title)}</title><meta name="description" content="{e(desc)}">'
    head += f'<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="ar_EG">'
    if BASE:
        u = BASE + ('' if name == 'index.html' else name)
        head += f'<link rel="canonical" href="{e(u)}"><meta property="og:url" content="{e(u)}">'
    if not index: head += '<meta name="robots" content="noindex">'
    if PUB:
        head += f'<meta name="google-adsense-account" content="ca-{PUB}">'
        # الإعلانات على صفحات المحتوى بس، مش على صفحات اللعب بالأزرار السريعة أو الحساب
        if ads: head += f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{PUB}" crossorigin="anonymous"></script>'
    head += '<link rel="icon" href="logo.svg" type="image/svg+xml">' + ''.join(f'<link rel="stylesheet" href="{c}?v={V}">' for c in ('style.css', *css))
    nav = ''.join(f'<a href="{h}"' + (' aria-current="page"' if h == name else '') + f'>{t}</a>' for h, t in NAV)
    header = f'<header><a class="brand" href="index.html"><img src="logo.svg" width="38" height="38" alt=""> WHAT IF EGYPT</a><nav aria-label="القائمة الرئيسية">{nav}<button id="theme" type="button">الوضع الفاتح</button></nav><details class="account-menu"><summary aria-label="قائمة الحساب" title="قائمة الحساب"><span></span><span></span><span></span></summary><div class="account-dropdown"><a href="account.html#history">📊 نتايجي</a><a href="leaderboard.html">🏆 تقدمي</a><a href="account.html">👤 حسابي</a></div></details></header>'
    footer = '<footer><nav aria-label="روابط الموقع">' + ''.join(f'<a href="{h}">{t}</a>' for h, t in FOOT) + '</nav>WHAT IF EGYPT · تجارب مصرية تفاعلية</footer>'
    js = ''.join(f'<script defer src="{s}?v={V}"></script>' for s in ('config.js', 'site.js', *scripts))
    write(name, f'<!doctype html>\n<html lang="ar" dir="rtl" data-theme="dark"><head>{head}</head><body>{header}<main {main_attrs}>{main}</main>{after}<noscript><p>فعّل JavaScript لتشغيل التجارب التفاعلية.</p></noscript>{footer}<div id="toast" role="status" hidden></div>{js}</body></html>\n')
    if index: made.append(name)

def howto(title, intro, steps, tail=''):
    return f'<section class="howto" style="padding:0 20px"><h2>{title}</h2><p>{intro}</p><ol>' + ''.join(f'<li>{s}</li>' for s in steps) + f'</ol><p>{tail}</p></section>'

def scene_svg(sid): return f'<svg viewBox="0 0 170 110" xmlns="http://www.w3.org/2000/svg"><circle class="sun" cx="135" cy="24" r="14" fill="#ffe3a0"/>{art.get(sid, "")}</svg>'
def card(s): return f'<a class="tile scene {s["id"]}" data-id="{s["id"]}" href="{s["id"]}.html"><div class="scene-art" aria-hidden="true">{scene_svg(s["id"])}</div><div class="scene-copy"><span class="tag">{e(s["category"])}</span><h3>{e(s["title"])}</h3><p>{e(s.get("summary") or s["story"])}</p><span class="go">ادخل الحكاية ←</span></div></a>'

# ---- الرئيسية
games = [('spy.html', '🕵️ من الجاسوس · لعبة الشلة على موبايل واحد'), ('truth.html', '🔥 الصراحة والعقاب · مين هيسأل مين؟'), ('answer-wrong.html', '🙃 جاوب غلط · 10 أسئلة × 3 ثواني'), ('dialects.html', '🎙️ معاني اللهجات · إسكندراني وقهراوي وفلاحي وشرقاوي')]
cats = dict.fromkeys(s['category'] for s in scenarios)
home = ('<section class="hero launch"><div class="launch-copy"><div class="eyebrow"><i class="live-dot"></i> WHAT IF / EGYPT · INTERACTIVE</div><h1>تخيل لو<br><span>مصر واقفه معاك</span></h1><p>مصر تانية، قرارات غير متوقعة، ونهاية على حسب اختياراتك. إنت هتعمل إيه؟</p><div class="launch-actions"><a class="primary" href="#explore">اختار تجربتك ←</a><a class="ghost" href="challenge.html">⚡ تحدي اليوم</a></div>'
        f'<div class="micro">{len(scenarios)} عوالم · {len(games)} ألعاب · من غير تحميل</div></div><div class="portal" aria-hidden="true"><div class="orbit o1"></div><div class="orbit o2"></div><div class="orbit o3"></div><div class="portal-core">?</div><span class="spark s1">✦</span><span class="spark s2">✧</span><span class="spark s3">✦</span></div></section>'
        '<section id="explore"><div class="section-kicker">THE EXPERIENCE LIBRARY / 01</div><h2>اختار عالمك</h2>' + ''.join(f'<a class="dialect-promo" href="{h}">{t} ←</a>' for h, t in games)
        + '<div class="filters"><label>بحث <input id="search" placeholder="دور على سيناريو"></label><label>التصنيف <select id="category"><option value="">الكل</option>' + ''.join(f'<option>{e(c)}</option>' for c in cats) + '</select></label></div>'
        + '<div id="cards" class="cards">' + ''.join(map(card, scenarios)) + '</div><p id="empty" hidden>مفيش نتائج. جرّب كلمة تانية.</p></section>'
        + '<section class="prose"><h2>يعني إيه WHAT IF EGYPT؟</h2><p>موقع مصري للقصص التفاعلية وألعاب الشلة. كل قصة بتبدأ بسؤال «ماذا لو؟» عن حاجة من يومنا: المترو، المدرسة، الشغل، الفلوس. تختار قرارك، وتشوف اللي هيحصل بعده، وفي الآخر تطلعلك قراءة ترفيهية لأسلوبك في اتخاذ القرار.</p></section>')
page('index.html', 'WHAT IF EGYPT | ماذا لو مصر؟', 'قصص «ماذا لو» مصرية تفاعلية وألعاب للشلة: اختار قرارك واكتشف نتيجتك.', home, APP, main_attrs='id="app"', ads=True)

# ---- القصص
for s in scenarios:
    sid = s['id']; qs = extra.get(sid, [])
    main = (f'<section class="hero"><div class="scene {sid}"><div class="scene-art" aria-hidden="true">{scene_svg(sid)}</div></div><span class="tag">{e(s["category"])}</span><h1>{e(s["title"])}</h1><div class="story">'
            + ''.join(f'<p>{e(p)}</p>' for p in s.get('paragraphs', [s['story']])) + '</div></section><section><h2>اختار قرارك</h2><p>اختار اللي هتعمله فعلًا. مفيش إجابة صح أو غلط.</p><div>'
            + ''.join(f'<button class="choice" type="button">{e(o)}</button>' for o in s['options']) + '</div></section><a href="index.html">← كل السيناريوهات</a>')
    after = (f'<section class="howto" style="padding:0 20px"><h2>إيه اللي هتقابله في القصة؟</h2><p>بعد قرارك الأول هتكمل {len(qs)} موقف، ولكل اختيار نتيجته. من المواقف دي:</p><ul>'
             + ''.join(f'<li>{e(q[0])}</li>' for q in qs) + '</ul><p>النتيجة في الآخر للترفيه، ومش اختبار نفسي.</p></section>')
    page(sid + '.html', f'{s["title"]} | WHAT IF EGYPT', s.get('summary') or s['story'], main, APP, main_attrs='id="app"', after=after, ads=True)

loading = '<p>جاري التحميل… <a href="index.html">الرجوع للرئيسية</a></p>'
page('challenge.html', 'تحدي اليوم | WHAT IF EGYPT', 'سيناريو جديد كل يوم بتوقيت القاهرة.', loading, APP, main_attrs='id="app"',
     after=howto('إزاي التحدي شغال؟', 'كل يوم بيتختار سيناريو من المكتبة حسب تاريخ القاهرة.', ['افتح تحدي النهارده.', 'اختار قرارك وكمّل المواقف.', 'ارجع بكرة لسيناريو تاني.']))
page('leaderboard.html', 'تقدمي | WHAT IF EGYPT', 'تابع تقدمك في التجارب.', loading, APP, main_attrs='id="app"', index=False)
page('account.html', 'حسابي | WHAT IF EGYPT', 'سجل حساب واحفظ نتايجك.', '<section><h1>حسابي</h1><div id="profiles"></div></section><section><h2>سجل الإجابات</h2><div id="history"></div></section>', ['account.js'], index=False)
page('spy.html', 'من الجاسوس؟ لعبة الشلة | WHAT IF EGYPT', 'لعبة من الجاسوس على موبايل واحد: من ٣ لـ ٢٠ لاعب بباقات مصرية.', '', ['spy.js'], ['party.css'], 'class="party" id="spy"',
     after=howto('إزاي تلعب من الجاسوس؟', 'لعبة كلام لثلاثة لاعبين أو أكتر على موبايل واحد.', ['اكتبوا أسماءكم واختاروا باقة.', 'مرروا الموبايل، وكل واحد يشوف دوره لوحده.', 'اللي يعرف الموضوع يسأل ويجاوب من غير ما يقوله صراحة.', 'بعد ٦ أسئلة على الأقل صوتوا على الجاسوس.', 'الجاسوس له فرصة أخيرة يخمّن الموضوع.'], 'النقاط: نقطة لكل لاعب صوّت صح، ونقطة للجاسوس لو خمّن الموضوع، ونقطتين لو محدش صوّت عليه. الأسماء بتفضل على جهازكم ومش بتتبعت لأي مكان.'))
page('truth.html', 'الصراحة والعقاب | WHAT IF EGYPT', 'أسئلة صراحة وعقاب خفيف للشلة، القرعة بتختار السائل والمجاوب.', '', ['truth.js'], ['party.css'], 'class="party" id="truth"',
     after=howto('طريقة اللعب', 'لعبة قعدة لاتنين أو أكتر.', ['سجلوا الأسماء.', 'اللعبة تختار السائل واللاعب المختار.', 'اللاعب يجاوب السؤال أو ينفذ العقاب.', 'دوسوا قرعة جديدة.'], 'أي حد من حقه يعدّي سؤال مش مرتاح له. العبوا بالراحة ومن غير إحراج.'))
wrong = '<div class="section-kicker">WHAT IF / ARCADE</div><h1>🙃 جاوب غلط</h1><p>10 أسئلة عشوائية سهلة، بس المطلوب تختار الإجابة الغلط قبل ما الـ 3 ثواني يخلصوا. لو جاوبت صح أو الوقت خلص، هتخسر!</p><button class="primary" id="wrong-start" type="button">ابدأ التحدي ←</button>'
page('answer-wrong.html', 'جاوب غلط | WHAT IF EGYPT', 'تحدي سرعة: اختار الإجابة الغلط في 3 ثواني.', wrong, ['wrong.js'], ['wrong.css'], 'class="wrong-game" id="wrong-game"',
     after=howto('ليه صعبة؟', 'مخك متعود يروح للإجابة الصح على طول. هنا لازم توقف رد فعلك وتختار حاجة غلط في وقت قصير.', ['اقرا السؤال.', 'استبعد الإجابة الصح.', 'اضغط أي اختيار غلط بسرعة.']))
page('dialects.html', 'معاني اللهجات المصرية | WHAT IF EGYPT', 'اختبر معرفتك بكلمات إسكندراني وقهراوي وفلاحي وشرقاوي.', '', ['words.js'], ['party.css'], 'class="party" id="dialect-app"',
     after=howto('عن الاختبار', 'مجموعة كلمات وتعبيرات من الكلام اليومي، وكل كلمة ليها أربع معاني تختار منهم.', ['اختار القائمة.', 'خمّن معنى الكلمة.', 'شوف المعنى الصح وكمّل.'], 'التعبيرات مش حكر على منطقة واحدة، وممكن معناها يختلف من مكان لمكان.'))

# ---- الصفحات المطلوبة للإعلانات
contact = f'<a href="mailto:{e(MAIL)}">{e(MAIL)}</a>' if MAIL else '<strong>[ضيف إيميل التواصل في site.json وشغّل build.py]</strong>'
def doc(name, title, desc, body): page(name, f'{title} | WHAT IF EGYPT', desc, f'<article class="prose"><h1>{title}</h1>{body}</article>')
doc('about.html', 'عن الموقع', 'إيه هو WHAT IF EGYPT ومين بيعمله.', f'<p>WHAT IF EGYPT موقع ترفيهي مصري فيه قصص تفاعلية بسؤال «ماذا لو؟» وألعاب للقعدة على موبايل واحد.</p><h2>المحتوى</h2><p>القصص ونتايجها خيالية ومكتوبة للتسلية والتفكير. مش أخبار، ومش تنبؤ، ومش نصيحة مالية أو قانونية أو نفسية. الموقع مش تابع لأي جهة حكومية.</p><h2>تواصل</h2><p>للملاحظات والاقتراحات: {contact}</p>')
doc('contact.html', 'اتصل بنا', 'طرق التواصل مع WHAT IF EGYPT.', f'<p>لو لقيت غلطة، أو عندك فكرة سيناريو، أو عايز تمسح بياناتك، ابعت على: {contact}</p>')
doc('terms.html', 'شروط الاستخدام', 'شروط استخدام WHAT IF EGYPT.', f'<p>باستخدامك الموقع إنت موافق على الشروط دي.</p><h2>الاستخدام</h2><p>الموقع للترفيه. استخدم الألعاب باحترام، ومتجبرش حد على سؤال أو تحدي.</p><h2>الحساب</h2><p>لازم يكون سنك ١٣ سنة أو أكتر. إنت مسؤول عن كلمة سرك. نقدر نوقف حساب بيسيء استخدام الخدمة.</p><h2>المحتوى</h2><p>النصوص والرسومات ملك الموقع. مشاركة الروابط ونتيجتك مسموحة.</p><h2>المسؤولية</h2><p>الموقع متقدم زي ما هو من غير ضمان إنه هيشتغل بلا انقطاع.</p><h2>تواصل</h2><p>{contact}</p>')
doc('privacy.html', 'سياسة الخصوصية', 'البيانات اللي الموقع بيستخدمها وحقوقك فيها.',
    '<p>آخر تحديث: ٢٥ ديسمبر ٢٠٢٦</p>'
    '<h2>البيانات على جهازك</h2><p>بنحفظ اختياراتك ونتايجك والوضع الفاتح أو الداكن في التخزين المحلي للمتصفح (localStorage). أسماء لاعبين «من الجاسوس» و«الصراحة» مش بتتبعت ولا بتتحفظ.</p>'
    '<h2>الحساب</h2><p>لو سجلت حساب، بنخزن الاسم والإيميل ونتايجك عند مزود الخدمة Supabase. كلمة السر بيتم تخزينها مشفرة (hashed) عنده ومش بنشوفها. بنستخدم البيانات دي لتشغيل الحساب ومزامنة النتايج بس، ومش بنبيعها. تقدر تمسح حسابك وبياناته من صفحة «حسابي».</p>'
    '<h2>الإعلانات وملفات الكوكيز</h2><ul><li>ممكن نعرض إعلانات من Google AdSense.</li><li>مزودين من طرف تالت، ومنهم Google، بيستخدموا ملفات كوكيز لعرض إعلانات بناءً على زياراتك السابقة للموقع ده أو لمواقع تانية.</li><li>استخدام Google لكوكيز الإعلانات بيخليها هي وشركاءها يعرضوا لك إعلانات بناءً على زياراتك.</li><li>تقدر توقف الإعلانات المخصصة من <a href="https://adssettings.google.com/" rel="noopener">إعدادات إعلانات Google</a>، أو من <a href="https://www.aboutads.info/choices/" rel="noopener">aboutads.info</a>.</li><li>تقدر تعرف أكتر عن <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">استخدام Google للبيانات من المواقع الشريكة</a>.</li></ul>'
    '<p>الزوار من المنطقة الاقتصادية الأوروبية وبريطانيا وسويسرا بيظهر لهم طلب موافقة قبل الإعلانات المخصصة.</p>'
    '<h2>الاستضافة</h2><p>مزود الاستضافة ممكن يسجل بيانات تقنية زي عنوان IP ونوع المتصفح للحماية والتشغيل.</p>'
    '<h2>الأطفال</h2><p>التسجيل مش موجه لأقل من ١٣ سنة. لو طفل سجل، تواصل معانا ونمسح الحساب.</p>'
    f'<h2>حقوقك والتواصل</h2><p>تقدر تطلب نسخة من بياناتك أو تعديلها أو مسحها: {contact}</p>')
page('404.html', 'الصفحة مش موجودة | WHAT IF EGYPT', 'الرابط غير صحيح.', '<section class="hero"><h1>الصفحة دي مش موجودة</h1><a class="primary" href="index.html">الرئيسية</a></section>', index=False)
if BASE: write('404.html', read('404.html').replace('<head>', f'<head><base href="{e(BASE)}">', 1))

# ---- ملفات محركات البحث والإعلانات
if BASE:
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{e(BASE + ("" if n == "index.html" else n))}</loc></url>' for n in made) + '</urlset>\n')
else: (R / 'sitemap.xml').unlink(missing_ok=True)
write('robots.txt', 'User-agent: *\nAllow: /\n' + (f'Sitemap: {BASE}sitemap.xml\n' if BASE else ''))
if PUB: write('ads.txt', f'google.com, {PUB}, DIRECT, f08c47fec0942fa0\n')
else: (R / 'ads.txt').unlink(missing_ok=True)

missing = [k for k in cfg if not cfg[k].strip()]
print(f'تم. {len(made)} صفحة للأرشفة.' + (f' ناقص في site.json: {", ".join(missing)}' if missing else ''))
