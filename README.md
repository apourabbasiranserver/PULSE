# PULSE 1.2.0 — CVE / Status

نسخهٔ ۱.۲ لوگوی SVG، آیکون‌ها، کارت‌های آماری مبتنی بر دادهٔ واقعی و طراحی گرافیتی/سبز را بازمی‌گرداند. برای نصب این نسخه در دستورات زیر به‌جای `v1.1.0` از `v1.2.0` استفاده کنید؛ نام پوشه دلخواه است.

### ارتقا از نصب Git نسخهٔ ۱.۱

پروسهٔ npm قبلی را با Ctrl+C متوقف کنید. در همان پوشهٔ cloneشده:

```bash
git fetch origin --tags
git checkout v1.2.0
npm test && npm start
```

فایل `.env` یا پوشهٔ `data` را جایگزین نکنید؛ ساخت مجدد کاربر لازم نیست. اگر Docker دارید به‌جای npm اجرا کنید: `docker compose up -d --build`. volume را حفظ کنید. در نصب ZIP فایل‌های جدید را در پوشهٔ جدا استخراج کنید و `.env` و موجودی قبلی را با بکاپ منتقل کنید.

پنل فارسی/انگلیسی، راست‌به‌چپ، با ورود نام کاربری/رمز و موجودی قابل ورود. Node.js 22+ (پیشنهاد: 24 LTS). بدون وابستگی npm یا مرحله build.

## نصب با npm — پورت 8888

```bash
git clone https://github.com/apourabbasiranserver/PULSE.git pulse-v1.1
cd pulse-v1.1
git checkout v1.1.0
cp .env.example .env
npm run setup-auth
npm start
```

`setup-auth` نام کاربری و رمز حداقل ۱۲ کاراکتری می‌خواهد؛ ورودی رمز مخفی است و به ترمینال تعاملی نیاز دارد. فقط هش salted scrypt در `.env` ذخیره می‌شود. رمز پیش‌فرض نداریم و برنامه بدون تنظیم ورود اجرا نمی‌شود. برای تغییر رمز، دستور را دوباره اجرا و برنامه را restart کنید. نشست‌های قبلی با restart باطل می‌شوند.

آدرس: `http://SERVER_IP:8888`. برای بررسی پروسه: `curl -fsS http://127.0.0.1:8888/healthz`. این مسیر سلامت منابع رسمی را نمی‌سنجد.

PowerShell: `Copy-Item .env.example .env` و در صورت محدودیت execution policy، `npm.cmd`.

## ارتقا از ZIP نسخهٔ 1.0.0 در مسیر فعلی شما

ابتدا در ترمینالی که `npm start` نسخهٔ قبلی فعال است Ctrl+C بزنید. پوشهٔ قبلی را حذف نکنید.

```bash
cd /home/a.pourabbas/pulse
git clone https://github.com/apourabbasiranserver/PULSE.git pulse-v1.1
cd pulse-v1.1
git checkout v1.1.0
cp .env.example .env
npm run setup-auth
npm test
npm start
```

اگر مخزن private است، clone نیازمند دسترسی GitHub شماست (SSH یا PAT امن؛ رمز حساب GitHub روی HTTPS پشتیبانی نمی‌شود). کلید NVD قبلی را در صورت نیاز دستی به `.env` جدید منتقل کنید؛ فایل تنظیمات نسخهٔ قبلی را روی این نسخه کپی نکنید. نسخهٔ 1.0 موجودی ساختگی داشت، بنابراین چیزی برای مهاجرت موجودی ندارد. triage محلی قدیمی خودکار وارد نمی‌شود.

## Docker Compose

پس از clone، روی سیستمی که Node دارد همان مراحل `cp` و `npm run setup-auth` را انجام دهید، سپس:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f --tail=100
```

اگر روی میزبان Node ندارید، قبل از Compose تنظیم ورود را با کانتینر انجام دهید (یک تصویر رسمی Node دانلود می‌کند):

```bash
cp .env.example .env
docker run --rm -it --user "$(id -u):$(id -g)" -v "$PWD:/app" -w /app node:24-alpine npm run setup-auth
docker compose up -d --build
```

موجودی در volume پایدار `pulse-data` داخل `/app/data` ذخیره می‌شود؛ `docker compose down` آن را حذف نمی‌کند. **از `down -v` استفاده نکنید مگر عمداً بخواهید داده پاک شود.** npm و Docker را هم‌زمان روی 8888 اجرا نکنید. کانتینر non-root، با root filesystem فقط‌خواندنی و volume قابل نوشتن است. در این محیط توسعه Docker در دسترس نبود، بنابراین اجرای کانتینر تأیید نشده است.

## ورود داده‌های واقعی

در هر دو تب روی **مدیریت و ورود داده** کلیک کنید:

1. ثبت دستی سرور، یا انتخاب فایل JSON، یا ویرایش مستقیم JSON.
2. پیش‌نمایش تعداد رکوردها؛ اعتبارسنجی نام یکتا، نوع فیلدها و ارائه‌دهنده روی سرور انجام می‌شود.
3. **ذخیرهٔ کل موجودی** بعد از تأیید، تمام موجودی را جایگزین می‌کند؛ سقف درخواست ۱ MiB و ۲۰۰۰ سرور.
4. با **خروجی / بکاپ** آرایهٔ موجودی ذخیره‌شده را دانلود کنید؛ قابل ورود مجدد است.

قالب فایل (تمام نام فیلدها انگلیسی؛ مقادیر متنی):

```json
[
  {
    "hostname": "YOUR-REAL-HOSTNAME",
    "provider": "OVHcloud",
    "datacenter": "GRA-1",
    "rack": "G101 A01",
    "kind": "dedicated",
    "os": "Ubuntu 24.04",
    "services": "OpenSSH, Nginx",
    "versions": "openssh-server: exact installed package build"
  }
]
```

این فقط نمونهٔ **قالب** است؛ به‌صورت پیش‌فرض در برنامه وارد نمی‌شود. `hostname` اجباری و یکتاست؛ `provider` باید `OVHcloud`، `Hetzner` یا `Other` باشد. سایر فیلدها اختیاری‌اند. رمز و token سرورها را در موجودی قرار ندهید. کد دیتاسنتر و رک باید با منبع همسان باشد؛ تطبیق خودکار alias نداریم.

### API برای ارسال داده از سیستم دیگر

همان اعتبارسنجی و جایگزینی کامل موجودی در API برقرار است. ابزار `jq` برای نمونهٔ زیر لازم است. `inventory.json` باید آرایهٔ بالا باشد. فایل login را با permission محدود بسازید و پس از استفاده پاک کنید؛ محتوای آن `{ "username": "...", "password": "..." }` است. از HTTPS استفاده کنید:

```bash
BASE=https://pulse.example.com
umask 077
curl --fail-with-body -sS -c cookies.txt -H 'Content-Type: application/json' \
  --data-binary @login.json "$BASE/api/login" > session.json
CSRF=$(jq -r .csrf session.json)
curl --fail-with-body -sS -b cookies.txt "$BASE/api/inventory" > inventory-backup.json
jq '{items: .}' inventory.json > request.json
curl --fail-with-body -sS -b cookies.txt -X PUT \
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \
  --data-binary @request.json "$BASE/api/inventory"
```

مسیرها: `POST /api/login`، `GET /api/session`، `POST /api/logout`، `GET/PUT /api/inventory`، `GET /api/nvd`، `GET /api/ovh`، `GET /api/hetzner`. تمام APIها غیر از login به نشست معتبر نیاز دارند و عملیات نوشتن به CSRF نیاز دارد. این نسخه حساب مشترک اپراتور دارد؛ مدیریت چندکاربر، RBAC و API token ندارد.

## داده‌ها واقعاً از کجا می‌آیند؟

- **CVE:** NIST NVD، ۱۰۰ رکورد اول منتشرشده در ۳۰ روز گذشته، نه همهٔ CVEها و نه الزاماً جدیدترین ۱۰۰ مورد. تعداد کل upstream نمایش داده می‌شود. `NVD_API_KEY` اختیاری است؛ محدودیت نرخ NVD ممکن است خطا بدهد.
- **OVH:** فقط صفحات VMS برای GRA-1، RBX-1 و SBG-3؛ تعداد رک‌های flagged یا unknown به معنی قطعی سرور یا دیتاسنتر نیست. فید اصلی `status-ovhcloud.com` و زیردسته‌های اختصاصی/VPS/شبکه هنوز پیاده نشده‌اند.
- **Hetzner:** فید رسمی `https://status.hetzner.com/en.atom`؛ اطلاعیه‌های نگهداری و اطلاعات هم دارد، نه صرفاً قطعی.
- کش سمت سرور ۵ دقیقه است؛ Sync این کش را دور نمی‌زند. شکست دریافت به‌صراحت unavailable/stale نشان داده می‌شود، بدون جایگزین mock.
- توضیح و عنوان اصلی منابع ترجمهٔ ماشینی نمی‌شوند. فونت فارسی Vazirmatn از Google Fonts دریافت می‌شود؛ در صورت قطع دسترسی Tahoma/system fallback داریم.

**مهم:** پیشنهاد ارتباط سرور با CVE فقط بر اساس کلمات OS/سرویس است؛ نسخه‌های واردشده به‌صورت خودکار با CPE یا backport تطبیق داده نمی‌شوند. هیچ اسکن، وصله‌کردن، probe سلامت یا تأیید آسیب‌پذیری انجام نمی‌شود. فقط اطلاعات خودتان وارد موجودی می‌شود و اتصال به دیتابیس Tech Dashboard پیاده نشده است. Mitigation همچنان «تأیید نشده» است و مرجع Patch تأیید نصب وصله نیست. وضعیت رسیدگی CVE فقط در localStorage مرورگر است و بین کاربران همگام نمی‌شود؛ خروجی CVE شامل این وضعیت است اما restore ندارد.

## ذخیره‌سازی، بکاپ و اجرای دائمی

در npm پیش‌فرض `data/inventory.json` است؛ `DATA_DIR` برای تغییر مسیر. داده با نوشتن فایل موقت و rename ذخیره می‌شود. فقط یک پروسه/replica از برنامه را به یک پوشهٔ داده متصل کنید؛ این ذخیره‌ساز برای چندنویسنده یا clustering نیست. JSON import جایگزین کامل است و merge انجام نمی‌دهد. بکاپ منظم از موجودی با خروجی UI یا کپی فایل پس از توقف سرویس، و بکاپ امن از `.env` بگیرید. هنگام ارتقا DATA_DIR یا volume قبلی را حفظ کنید.

فایل `deploy/sentinel.service` برای systemd موجود است. آن را برای مسیر نصب خود تنظیم کنید. نمونهٔ زیر فرض می‌کند پروژه در `/opt/pulse-v1.1` کپی شده، `.env` تنظیم شده، و Node در `/usr/bin/node` است:

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin sentinel
sudo ln -s /opt/pulse-v1.1 /opt/sentinel
sudo chown root:sentinel /opt/pulse-v1.1/.env
sudo chmod 640 /opt/pulse-v1.1/.env
sudo cp /opt/sentinel/deploy/sentinel.service /etc/systemd/system/sentinel.service
sudo systemctl daemon-reload
sudo systemctl enable --now sentinel
sudo journalctl -u sentinel -f
```

روی مسیر یا کاربر موجود بدون بررسی دوباره عملیات ایجاد انجام ندهید. `StateDirectory=pulse` موجودی را در `/var/lib/pulse` نگه می‌دارد. systemd با `ProtectHome=true` نمی‌تواند از مسیر `/home/...` سرویس بدهد؛ برای آن از `/opt` استفاده کنید. مسیر واقعی `node` را با `command -v node` بررسی کنید. اجرای foreground با npm با بسته‌شدن SSH متوقف می‌شود.

### امنیت

ورود با کوکی HttpOnly/SameSite، نشست ۱۲ساعته در حافظه، CSRF و محدودیت ۱۰ تلاش ورود در ۱۵ دقیقه برای هر IP اتصال پیاده شده است. پشت reverse proxy همهٔ کاربران ممکن است همان IP پروکسی را داشته باشند؛ این محدودسازی محافظه‌کارانه است. بعد از restart نشست‌ها پاک می‌شوند. TLS را با reverse proxy تنظیم کنید و در `.env` مقدار `COOKIE_SECURE=true` و `PUBLIC_ORIGIN=https://pulse.example.com` قرار دهید. بدون TLS رمز روی شبکه امن نیست؛ HTTP فقط برای شبکهٔ خصوصی/آزمایش. پشت proxy محلی `HOST=127.0.0.1` و در Compose پورت `127.0.0.1:8888:8888` تنظیم کنید. پورت Docker می‌تواند از قوانین برخی فایروال‌های میزبان عبور کند.

### تست و بازگشت

`npm test` و `node --check public/app.js`. Docker را روی میزبان Docker با `docker compose config` و build/health check بررسی کنید. بازگشت: این سرویس را متوقف و پوشه/نسخهٔ قبلی را اجرا کنید؛ نسخهٔ 1.0 احراز هویت ندارد، پس نباید روی اینترنت عمومی قرار بگیرد. فایل `.env` و داده‌های جدید را قبل از هر rollback نگه دارید.
