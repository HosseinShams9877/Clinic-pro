import { privateHeaders } from "./services/session";

function document(title: string, content: string) {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><title>${title} | کلینیک خیرخواه</title>
<link rel="stylesheet" href="/panel-assets/login.css"></head><body>${content}</body></html>`;
}

const htmlHeaders = { ...privateHeaders, "Content-Type": "text/html; charset=utf-8" };

export function loginDocument(invalid: boolean) {
  return new Response(document("ورود به پنل", `<main id="main" class="panel-login">
<section class="office-board" aria-labelledby="login-title">
<h1 id="login-title">ورود به پنل کلینیک خیرخواه</h1>
<form class="patient-request-form" method="post" action="/login">
<label>نام کاربری<input dir="ltr" name="username" autocomplete="username" maxlength="64" required></label>
<label>رمز عبور<input dir="ltr" name="password" autocomplete="current-password" type="password" maxlength="72" required></label>
${invalid ? '<p class="doctor-error" role="alert">نام کاربری یا رمز عبور معتبر نیست، یا مهلت ورود موقتاً محدود است.</p>' : ""}
<button class="solid" type="submit">ورود</button>
</form></section></main>`), { headers: htmlHeaders });
}

export function panelRedirect(location: string, cookie?: string) {
  return new Response(null, { status: 303, headers: {
    ...privateHeaders, Location: location, ...(cookie ? { "Set-Cookie": cookie } : {}),
  } });
}
