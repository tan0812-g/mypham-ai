import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const reportDirectory = join(root, "reports");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const checks = [
  { name: "Kiểm thử backend", directory: "server", args: ["test"] },
  { name: "Luồng nghiệp vụ trên CSDL tạm", directory: ".", args: ["run", "test:isolated"] },
  { name: "Kiểm tra mã frontend", directory: "client", args: ["run", "lint"] },
  { name: "Tạo bản build frontend", directory: "client", args: ["run", "build"] },
];

function escapeMarkdown(value) {
  return value.replaceAll("```", "` ` `");
}

const startedAt = new Date();
const results = checks.map((check) => {
  const start = Date.now();
  const processResult = check.directory === "." ? spawnSync(process.execPath, [join(root, "scripts/run-isolated-tests.mjs")], {
    cwd: root, encoding: "utf8", env: process.env, maxBuffer: 10 * 1024 * 1024,
  }) : spawnSync(npm, check.args, {
    cwd: join(root, check.directory),
    encoding: "utf8",
    env: process.env,
    maxBuffer: 10 * 1024 * 1024,
  });
  const output = [processResult.stdout, processResult.stderr, processResult.error?.message].filter(Boolean).join("\n").trim();
  const exitCode = processResult.status ?? 1;
  const tests = ["server", "."].includes(check.directory) ? [...output.matchAll(/(?:^|\n)ℹ tests (\d+)/g)].reduce((sum, match) => sum + Number(match[1]), 0) : null;
  const skipped = ["server", "."].includes(check.directory) ? [...output.matchAll(/(?:^|\n)ℹ skipped (\d+)/g)].reduce((sum, match) => sum + Number(match[1]), 0) : null;
  return {
    name: check.name,
    command: check.directory === "." ? "node scripts/run-isolated-tests.mjs" : `cd ${check.directory} && npm ${check.args.join(" ")}`,
    passed: exitCode === 0,
    exitCode,
    durationMs: Date.now() - start,
    tests,
    skipped,
    output,
  };
});

const finishedAt = new Date();
const passed = results.filter((result) => result.passed).length;
const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "medium" }).format(finishedAt);
const markdown = [
  "# Báo cáo kiểm thử Mỹ Phẩm AI",
  "",
  `- Thời gian chạy: ${date} (Việt Nam)`,
  `- Kết quả: **${passed}/${results.length} bước đạt**${passed === results.length ? "" : " — cần sửa lỗi"}`,
  `- Node.js: ${process.version}`,
  "",
  "## Kết quả tự động",
  "",
  "| Bước | Lệnh | Kết quả | Thời gian |",
  "| --- | --- | --- | ---: |",
  ...results.map((result) => `| ${result.name}${result.tests !== null ? ` (${result.tests} bài${result.skipped ? `, ${result.skipped} bỏ qua` : ""})` : ""} | \`${result.command}\` | ${result.passed ? "Đạt" : `Lỗi (mã ${result.exitCode})`} | ${result.durationMs} ms |`),
  "",
  "## Kết quả chi tiết",
  "",
  ...results.flatMap((result) => [
    `### ${result.name}`,
    "",
    "```text",
    escapeMarkdown(result.output || "Không có đầu ra."),
    "```",
    "",
  ]),
  "## Phạm vi chưa kiểm thử tự động",
  "",
  "Bộ kiểm thử kiểm tra đăng nhập, phân quyền, tạo/hủy đơn, giữ/trả tồn kho, hai khách mua đồng thời, thanh toán QR chờ xử lý, tải ảnh chính và ảnh hover, xuất CSV bốn kỳ trên cơ sở dữ liệu tạm. Trình duyệt Chromium kiểm tra đăng nhập, đặt hàng, upload ảnh, tải CSV và hiển thị các trang chính ở kích thước điện thoại. Bài CSDL tạm yêu cầu quyền tạo/xóa database, mysql CLI và trình duyệt Playwright đã cài. Chưa đối chiếu chuyển khoản thật với ngân hàng; kiểm thử kích thước điện thoại không thay thế thử trên thiết bị thật.",
  "",
  "## Kiểm thử thủ công",
  "",
  "Bảng `reports/manual-test-checklist.md` dành cho việc nghiệm thu thêm trên thiết bị và tài khoản thực tế. Các dòng chưa ghi kết quả không được tính là đã kiểm thử thủ công.",
  "",
  "## Cách chạy lại",
  "",
  "Từ thư mục dự án, chạy `cd server && npm run test:report`. Lệnh sẽ ghi đè báo cáo và dữ liệu kết quả bằng lần chạy mới nhất.",
  "",
].join("\n");

await mkdir(reportDirectory, { recursive: true });
await writeFile(join(reportDirectory, "test-report.md"), markdown);
await writeFile(join(reportDirectory, "test-results.json"), `${JSON.stringify({ startedAt: startedAt.toISOString(), finishedAt: finishedAt.toISOString(), passed, total: results.length, results }, null, 2)}\n`);
for (const result of results) console.log(`${result.passed ? "ĐẠT" : "LỖI"} ${result.name} (${result.durationMs} ms)`);
console.log(`Báo cáo: ${join(reportDirectory, "test-report.md")}`);
if (passed !== results.length) process.exitCode = 1;
