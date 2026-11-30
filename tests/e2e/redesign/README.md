# ITSOFT redesign acceptance

The suite runs only against the isolated local WordPress environment. External
integrations and real payment gateways must remain disabled.

```powershell
docker compose up -d --build
npm install
npm run test:e2e:redesign
```

The full suite discovers the local WordPress sitemap and runs at 1440, 1280,
768 and 390 px. Focused commands:

```powershell
npm run test:e2e:smoke
npx playwright test tests/e2e/redesign/design-system.spec.mjs tests/e2e/redesign/purchase-states.spec.mjs --workers=4
npx playwright test tests/e2e/redesign/visual-evidence.spec.mjs --workers=4
```

To verify actual account creation, password validation, sign-in, and cleanup,
enable the local-only registration scenario. Docker must be running with
Mailpit and external integrations disabled.

```powershell
$env:ITSOFT_TEST_LOCAL_REGISTRATION='1'
npx playwright test tests/e2e/redesign/account-registration.spec.mjs
Remove-Item Env:ITSOFT_TEST_LOCAL_REGISTRATION
```

To verify the responsive home illustration and the guest and buyer review states,
run the focused suite. Install WebKit for the Safari-engine check. Set
`ITSOFT_REVIEW_BUYER_SESSION` to the local fixture session as JSON with `name`
and `value` if you want to include the buyer-only check.

```powershell
npx playwright install webkit
npx playwright test tests/e2e/redesign/mobile-tz-final.spec.mjs --project=desktop-chromium --project=mobile-chromium
```

Override the local URL only when testing another isolated environment:

```powershell
$env:ITSOFT_BASE_URL='http://localhost:8080'
npm run test:e2e:redesign
```

The HTML report is written to `playwright-report/index.html`. Failure traces and
screenshots are written to `test-results/`. Persistent comparison screenshots
and the discovered URL inventory are written to `artifacts/redesign/`.
