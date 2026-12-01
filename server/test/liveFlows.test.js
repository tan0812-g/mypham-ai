import assert from "node:assert/strict";
import test, { after } from "node:test";
import db from "../src/config/database.js";
import app from "../src/app.js";

after(async () => { await db.end(); });

const credentials = {
  customer: { email: process.env.TEST_CUSTOMER_EMAIL || "tuananh@example.com", password: process.env.TEST_CUSTOMER_PASSWORD || "password" },
  admin: { email: process.env.TEST_ADMIN_EMAIL || "admin@mypham-ai.vn", password: process.env.TEST_ADMIN_PASSWORD || "password" },
  staff: { email: process.env.TEST_STAFF_EMAIL || "nhanvien@mypham-ai.vn", password: process.env.TEST_STAFF_PASSWORD || "password" },
};

test("luồng API: đăng nhập, quyền truy cập, đơn hàng, ảnh và xuất báo cáo", async (t) => {
  try { await db.query("SELECT 1"); }
  catch { t.skip("MySQL chưa chạy; bật MySQL và nhập dữ liệu mẫu để kiểm thử API."); return; }

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const tokens = [];
  async function request(path, { method = "GET", token, body } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: response.status, headers: response.headers, data };
  }
  async function login(kind) {
    const result = await request("/api/auth/login", { method: "POST", body: credentials[kind] });
    assert.equal(result.status, 200, `Không đăng nhập được ${kind}; kiểm tra tài khoản mẫu hoặc biến TEST_*.`);
    assert.ok(result.data.token);
    tokens.push(result.data.token);
    return result.data.token;
  }

  try {
    await t.test("sai mật khẩu bị từ chối", async () => {
      const result = await request("/api/auth/login", { method: "POST", body: { email: credentials.customer.email, password: "__wrong_password__" } });
      assert.equal(result.status, 401);
    });
    const customer = await login("customer");
    const admin = await login("admin");
    const staff = await login("staff");

    await t.test("khách hàng không xem được trang quản trị và đơn người khác", async () => {
      assert.equal((await request("/api/admin/products", { token: customer })).status, 403);
      assert.equal((await request("/api/orders/999999999", { token: customer })).status, 404);
      assert.equal((await request("/api/orders", { token: customer })).status, 200);
    });
    await t.test("nhân viên không sửa quyền nhân viên; quản trị truy cập được", async () => {
      assert.equal((await request("/api/admin/staff", { token: staff })).status, 403);
      assert.equal((await request("/api/admin/staff", { token: admin })).status, 200);
    });
    await t.test("đặt đơn thiếu dữ liệu và hủy đơn không thuộc tài khoản bị chặn", async () => {
      assert.equal((await request("/api/orders", { method: "POST", token: customer, body: { items: [] } })).status, 400);
      assert.equal((await request("/api/orders/999999999/cancel", { method: "PATCH", token: customer })).status, 404);
    });
    await t.test("ảnh không hợp lệ không được lưu", async () => {
      const result = await request("/api/admin/products/1/image", { method: "POST", token: admin, body: { data: "x", mimeType: "image/svg+xml" } });
      assert.equal(result.status, 400);
    });
    await t.test("báo cáo xuất CSV đủ bốn kỳ và chỉ quản trị được truy cập", async () => {
      assert.equal((await request("/api/admin/reports/export?period=month", { token: customer })).status, 403);
      for (const period of ["week", "month", "quarter", "year"]) {
        const result = await request(`/api/admin/reports/export?period=${period}`, { token: admin });
        assert.equal(result.status, 200, `Xuất báo cáo ${period} thất bại`);
        assert.match(result.headers.get("content-type") || "", /text\/csv/);
        assert.match(result.data, /Chi so/);
        assert.match(result.data, /Ton kho/);
      }
    });
    await t.test("đăng xuất thu hồi phiên", async () => {
      assert.equal((await request("/api/auth/logout", { method: "POST", token: customer })).status, 200);
      assert.equal((await request("/api/orders", { token: customer })).status, 401);
      tokens.splice(tokens.indexOf(customer), 1);
    });
  } finally {
    await Promise.all(tokens.map((token) => request("/api/auth/logout", { method: "POST", token }).catch(() => {})));
    await new Promise((resolve) => server.close(resolve));
  }
});
