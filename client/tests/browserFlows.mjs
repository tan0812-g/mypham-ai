import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import app from "../../server/src/app.js";
import db from "../../server/src/config/database.js";
import { ensureSessionTable } from "../../server/src/services/sessions.js";

const site = "http://127.0.0.1:5179";
const project = resolve(import.meta.dirname, "../..");

test("trình duyệt: khách mua hàng, quản trị xuất báo cáo, màn hình điện thoại", async (t) => {
  if (process.env.TEST_DB_ISOLATED !== "1" || !/^mpai_test_\d+$/.test(process.env.DB_NAME || "")) {
    t.skip("Chỉ chạy qua scripts/run-isolated-tests.mjs."); return;
  }
  await ensureSessionTable();
  const api = app.listen(0);
  const apiUrl = `http://127.0.0.1:${api.address().port}`;
  const vite = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "5179", "--strictPort"], {
    cwd: resolve(project, "client"), env: { ...process.env, VITE_API_URL: apiUrl }, stdio: "ignore",
  });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try { const response = await fetch(site); if (response.ok) { ready = true; break; } } catch { /* waiting for Vite */ }
      if (vite.exitCode !== null) break;
      await delay(250);
    }
    assert.ok(ready, "Không khởi động được Vite tại cổng 5179");
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    await t.test("khách đăng nhập, chuyển trang và đặt đơn COD trên giao diện", async () => {
      await page.goto(`${site}/login`);
      await page.locator("#login-email").fill("tuananh@example.com");
      await page.locator("#login-password").fill("password");
      await page.locator(".login-form button[type=submit]").click();
      await page.waitForURL("**/tai-khoan");
      await page.goto(site);
      await page.goto(`${site}/san-pham`);
      assert.equal(await page.evaluate(() => Boolean(localStorage.getItem("mpai_token"))), true);
      const products = await (await fetch(`${apiUrl}/api/products`)).json();
      const product = products.data.find((item) => Number(item.stock) > 0);
      assert.ok(product);
      await page.evaluate((item) => localStorage.setItem("mpai_cart", JSON.stringify([{ ...item, quantity: 1 }])), product);
      await page.goto(`${site}/thanh-toan`);
      await page.locator('[name="receiverName"]').fill("Khách kiểm thử");
      await page.locator('[name="receiverPhone"]').fill("0900000000");
      await page.locator('[name="receiverAddress"]').fill("Địa chỉ thử");
      await page.locator('[name="province"]').selectOption({ label: "Hà Nội" });
      await page.locator("button.place-order").click();
      await page.locator(".order-success").waitFor();
      assert.match(await page.locator(".order-success").innerText(), /MPAI-/);
    });
    await t.test("admin đăng nhập và tải báo cáo CSV bốn kỳ", async () => {
      const adminPage = await context.newPage();
      await adminPage.goto(`${site}/admin/login`);
      await adminPage.locator('[name="email"]').fill("admin@mypham-ai.vn");
      await adminPage.locator('[name="password"]').fill("password");
      await adminPage.locator(".admin-login-submit").click();
      await adminPage.waitForURL("**/admin");
      await adminPage.goto(`${site}/admin/bao-cao`);
      await adminPage.locator(".report-layout").waitFor();
      for (const period of ["week", "month", "quarter", "year"]) {
        await adminPage.locator(".report-actions select").selectOption(period);
        const download = await Promise.all([adminPage.waitForEvent("download"), adminPage.getByRole("button", { name: "Xuất CSV" }).click()]);
        assert.equal(download[0].suggestedFilename(), `bao-cao-${period}.csv`);
      }
      await adminPage.goto(`${site}/admin/san-pham/1/anh`);
      const tiny = await readFile(new URL("../../server/uploads/products/unique/test.jpg", import.meta.url));
      await adminPage.locator('input[type="file"]').setInputFiles({ name: "test.jpg", mimeType: "image/jpeg", buffer: tiny });
      await adminPage.getByRole("button", { name: "Lưu ảnh sản phẩm" }).click();
      await adminPage.getByText("Đã cập nhật ảnh chính.").waitFor();
      await adminPage.reload();
      await adminPage.locator(".admin-image-preview").waitFor();
      await adminPage.close();
    });
    await t.test("giao diện trang chủ và danh mục hiển thị trên điện thoại", async () => {
      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 });
      const mobilePage = await mobile.newPage();
      for (const path of ["/", "/san-pham", "/login"]) {
        await mobilePage.goto(site + path);
        assert.equal(await mobilePage.locator("body").isVisible(), true);
        assert.ok((await mobilePage.locator("body").innerText()).length > 50);
      }
      await mobile.close();
    });
    await t.test("biểu mẫu đăng nhập dùng được bằng bàn phím", async () => {
      const keyboardContext = await browser.newContext();
      const keyboard = await keyboardContext.newPage();
      await keyboard.goto(`${site}/login`);
      await keyboard.locator("#login-email").focus();
      await keyboard.keyboard.type("tuananh@example.com");
      await keyboard.keyboard.press("Tab");
      if (!(await keyboard.locator("#login-password").evaluate((node) => node === document.activeElement))) await keyboard.keyboard.press("Tab");
      assert.equal(await keyboard.locator("#login-password").evaluate((node) => node === document.activeElement), true);
      await keyboard.keyboard.type("password");
      await keyboard.keyboard.press("Enter");
      await keyboard.waitForURL("**/tai-khoan");
      await keyboardContext.close();
    });
    await context.close();
  } finally {
    await browser?.close();
    vite.kill("SIGTERM");
    await new Promise((resolveDone) => api.close(resolveDone));
    await db.end();
  }
});
