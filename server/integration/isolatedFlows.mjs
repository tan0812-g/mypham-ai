import assert from "node:assert/strict";
import test, { after } from "node:test";
import { readFile } from "node:fs/promises";
import db from "../src/config/database.js";
import app from "../src/app.js";
import { ensureSessionTable } from "../src/services/sessions.js";
import { ensurePaymentEventTable } from "../src/services/paymentEvents.js";

after(async () => { await db.end(); });

test("luồng đầy đủ trên cơ sở dữ liệu kiểm thử riêng", async (t) => {
  if (process.env.TEST_DB_ISOLATED !== "1" || !/^mpai_test_\d+$/.test(process.env.DB_NAME || "")) {
    t.skip("Chỉ chạy qua scripts/run-isolated-tests.mjs để bảo vệ dữ liệu thật."); return;
  }
  await ensureSessionTable();
  await ensurePaymentEventTable();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const tokens = [];
  async function api(path, method = "GET", token, body) {
    const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const raw = await response.text();
    let data; try { data = JSON.parse(raw); } catch { data = raw; }
    return { status: response.status, data, headers: response.headers };
  }
  async function login(email) {
    const result = await api("/api/auth/login", "POST", null, { email, password: "password" });
    assert.equal(result.status, 200, email); tokens.push(result.data.token); return result.data.token;
  }
  try {
    const customer = await login("tuananh@example.com");
    const another = await login("minhanh@example.com");
    const admin = await login("admin@mypham-ai.vn");
    const staff = await login("nhanvien@mypham-ai.vn");
    const [[product]] = await db.query("SELECT p.maSanPham AS id, p.giaBan AS price, t.soLuongGiu AS held, t.soLuongThucTe AS actual FROM san_pham p JOIN ton_kho t ON t.maSanPham=p.maSanPham WHERE p.trangThai='DANG_BAN' AND t.soLuongThucTe>t.soLuongGiu ORDER BY p.maSanPham LIMIT 1");
    assert.ok(product, "Dữ liệu mẫu phải có sản phẩm còn hàng");
    const receiver = { name: "Khách kiểm thử", phone: "0900000000", address: "Địa chỉ thử" };
    const orderBody = { items: [{ productId: product.id, quantity: 1, price: 1 }], receiver, paymentMethod: "COD" };

    await t.test("đặt đơn COD, tính lại giá từ CSDL và giữ kho", async () => {
      const result = await api("/api/orders", "POST", customer, orderBody);
      assert.equal(result.status, 201, JSON.stringify(result.data));
      t.diagnostic(`Mã đơn thử: ${result.data.data.code}`);
      t.orderId = result.data.data.id;
      const expected = Number(product.price) + (Number(product.price) >= 499000 ? 0 : 30000);
      assert.equal(Number(result.data.data.total), expected);
      const [[stock]] = await db.query("SELECT soLuongGiu AS held FROM ton_kho WHERE maSanPham=?", [product.id]);
      assert.equal(stock.held, product.held + 1);
      const detail = await api(`/api/orders/${t.orderId}`, "GET", customer);
      assert.equal(detail.status, 200);
      assert.equal(Number(detail.data.data.items[0].price), Number(product.price));
    });
    await t.test("khách khác không xem hoặc hủy được đơn", async () => {
      assert.equal((await api(`/api/orders/${t.orderId}`, "GET", another)).status, 404);
      assert.equal((await api(`/api/orders/${t.orderId}/cancel`, "PATCH", another)).status, 404);
    });
    await t.test("hủy đơn trả lại số lượng giữ", async () => {
      assert.equal((await api(`/api/orders/${t.orderId}/cancel`, "PATCH", customer)).status, 200);
      const [[stock]] = await db.query("SELECT soLuongGiu AS held FROM ton_kho WHERE maSanPham=?", [product.id]);
      assert.equal(stock.held, product.held);
      assert.equal((await api(`/api/orders/${t.orderId}/cancel`, "PATCH", customer)).status, 400);
    });
    await t.test("chặn đặt quá tồn kho và số lượng không hợp lệ", async () => {
      assert.equal((await api("/api/orders", "POST", customer, { ...orderBody, items: [{ productId: product.id, quantity: product.actual + 1 }] })).status, 409);
      assert.equal((await api("/api/orders", "POST", customer, { ...orderBody, items: [{ productId: product.id, quantity: 0 }] })).status, 400);
    });
    await t.test("hai khách mua đồng thời sản phẩm còn một chiếc", async () => {
      await db.query("UPDATE ton_kho SET soLuongThucTe = soLuongGiu + 1 WHERE maSanPham = ?", [product.id]);
      const attempts = await Promise.all([customer, another].map((token) => api("/api/orders", "POST", token, orderBody)));
      assert.deepEqual(attempts.map((item) => item.status).sort(), [201, 409]);
      const [[stock]] = await db.query("SELECT soLuongThucTe AS actual, soLuongGiu AS held FROM ton_kho WHERE maSanPham = ?", [product.id]);
      assert.equal(stock.actual - stock.held, 0);
      const winner = attempts.findIndex((item) => item.status === 201);
      assert.equal((await api(`/api/orders/${attempts[winner].data.data.id}/cancel`, "PATCH", [customer, another][winner])).status, 200);
      await db.query("UPDATE ton_kho SET soLuongThucTe = ? WHERE maSanPham = ?", [product.actual, product.id]);
    });
    await t.test("đơn QR chờ xử lý thanh toán", async () => {
      const result = await api("/api/orders", "POST", customer, { ...orderBody, paymentMethod: "ONLINE" });
      assert.equal(result.status, 201);
      const detail = await api(`/api/orders/${result.data.data.id}`, "GET", customer);
      assert.equal(detail.data.data.paymentMethod, "ONLINE");
      assert.equal(detail.data.data.paymentStatus, "CHO_XU_LY");
    });
    await t.test("nhân viên bị chặn quản lý nhân viên; admin đổi quyền có hiệu lực", async () => {
      assert.equal((await api("/api/admin/staff", "GET", staff)).status, 403);
      const [[staffRow]] = await db.query("SELECT maNhanVien AS id FROM nhan_vien LIMIT 1");
      assert.equal((await api(`/api/admin/staff/${staffRow.id}/permissions`, "PATCH", admin, { permissions: ["products"] })).status, 200);
      assert.equal((await api("/api/admin/products", "GET", staff)).status, 200);
      assert.equal((await api("/api/admin/reports/summary", "GET", staff)).status, 403);
      assert.equal((await api(`/api/admin/staff/${staffRow.id}/permissions`, "PATCH", admin, { permissions: [] })).status, 200);
      assert.equal((await api("/api/admin/products", "GET", staff)).status, 403);
    });
    await t.test("upload ảnh chính và ảnh hover đúng sản phẩm", async () => {
      const tiny = await readFile(new URL("../uploads/products/unique/test.jpg", import.meta.url));
      const data = `data:image/jpeg;base64,${tiny.toString("base64")}`;
      for (const variant of ["primary", "hover"]) {
        const result = await api(`/api/admin/products/${product.id}/image`, "POST", admin, { data, mimeType: "image/jpeg", variant });
        assert.equal(result.status, 200, JSON.stringify(result.data));
        const image = await fetch(base + result.data.data.image);
        assert.equal(image.status, 200);
      }
      const detail = await api(`/api/products/${product.id}`);
      assert.ok(detail.data.data.image);
      assert.ok(detail.data.data.hoverImage);
      assert.equal((await api(`/api/admin/products/${product.id}/image`, "POST", admin, { data, mimeType: "image/svg+xml" })).status, 400);
    });
    await t.test("xuất CSV tuần, tháng, quý, năm", async () => {
      for (const period of ["week", "month", "quarter", "year"]) {
        const result = await api(`/api/admin/reports/export?period=${period}`, "GET", admin);
        assert.equal(result.status, 200);
        assert.match(result.headers.get("content-type") || "", /text\/csv/);
        assert.match(result.data, /Chi so/);
      }
    });
  } finally {
    await Promise.all(tokens.map((token) => api("/api/auth/logout", "POST", token).catch(() => {})));
    await new Promise((resolve) => server.close(resolve));
  }
});
