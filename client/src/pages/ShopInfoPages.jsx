import { ArrowRight, BookOpen, ChevronDown, Headphones, Package, Tag, Truck } from "lucide-react";
import { useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import SimpleHeader from "../components/SimpleHeader.jsx";
import { cartCount } from "../utils/cart.js";
import "./ShopInfoPages.css";

const articles = [
  {
    topic: "Chăm sóc da",
    title: "Bắt đầu với một routine đơn giản",
    summary: "Ba bước cơ bản để bạn dễ chọn sản phẩm khi mới bắt đầu.",
    body: "Bắt đầu với sữa rửa mặt, sản phẩm dưỡng ẩm và kem chống nắng ban ngày. Bạn có thể thêm sản phẩm khác sau khi xác định nhu cầu của mình. Khi chọn mua, hãy đọc công dụng và hướng dẫn sử dụng trên trang chi tiết.",
    link: "/san-pham?category=Ch%C4%83m%20s%C3%B3c%20da",
    action: "Xem sản phẩm chăm sóc da",
  },
  {
    topic: "Chống nắng",
    title: "Đọc thông tin trên kem chống nắng",
    summary: "Biết nên xem gì trên nhãn khi so sánh các sản phẩm.",
    body: "Khi so sánh sản phẩm, hãy xem chỉ số SPF, thông tin bảo vệ UVA nếu có, dung tích và hướng dẫn sử dụng. Chọn kết cấu bạn thấy thoải mái và đọc kỹ nhãn để biết cách thoa và thoa lại.",
    link: "/san-pham?category=Ch%E1%BB%91ng%20n%E1%BA%AFng",
    action: "Xem danh mục chống nắng",
  },
  {
    topic: "Mua sắm",
    title: "Tìm sản phẩm theo nhu cầu và ngân sách",
    summary: "Dùng bảng gợi ý của cửa hàng để thu hẹp lựa chọn.",
    body: "Chọn loại da, nhu cầu và khoảng ngân sách trong mục AI tư vấn. Cửa hàng sẽ gợi ý các sản phẩm đang bán và còn hàng. Bạn có thể mở từng sản phẩm để xem giá và thông tin trước khi quyết định.",
    link: "/ai-tu-van",
    action: "Thử gợi ý sản phẩm",
  },
];

function ShopInfoPage({ title, children }) {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [title]);

  return <div className="sub-page">
    <SimpleHeader cartCount={cartCount()} />
    <main className="shop-info container">
      <div className="breadcrumb"><Link to="/">Trang chủ</Link><span aria-hidden="true">/</span><strong>{title}</strong></div>
      <h1>{title}</h1>
      <nav className="shop-info-nav" aria-label="Thông tin cửa hàng">
        <NavLink to="/khuyen-mai">Khuyến mãi</NavLink>
        <NavLink to="/tin-tuc">Tin tức</NavLink>
        <NavLink to="/lien-he">Liên hệ</NavLink>
      </nav>
      {children}
    </main>
  </div>;
}

export function PromotionsPage() {
  return <ShopInfoPage title="Khuyến mãi">
      <div className="shop-info-grid shop-info-grid--two">
        <article className="shop-info-card shop-info-card--highlight">
          <Truck size={24} aria-hidden="true" />
          <h3>Miễn phí vận chuyển từ 499.000 đ</h3>
          <p>Áp dụng khi tiền hàng sau giảm giá đạt từ 499.000 đ. Phí vận chuyển của đơn dưới mức này là 30.000 đ.</p>
          <Link to="/san-pham" className="shop-info-action">Chọn sản phẩm <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
        <article className="shop-info-card">
          <Tag size={24} aria-hidden="true" />
          <h3>Dùng mã giảm giá bạn đã nhận</h3>
          <p>Nhập mã ở bước thanh toán để kiểm tra thời hạn và điều kiện áp dụng. Tổng tiền sẽ cập nhật khi mã hợp lệ.</p>
          <Link to="/gio-hang" className="shop-info-action">Xem giỏ hàng <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
      </div>
  </ShopInfoPage>;
}

export function NewsPage() {
  return <ShopInfoPage title="Tin tức và cẩm nang">
      <div className="shop-info-grid">
        {articles.map(({ topic, title, summary, body, link, action }) => (
          <article key={title} className="shop-info-card">
            <span className="shop-info-topic"><BookOpen size={15} aria-hidden="true" /> {topic}</span>
            <h3>{title}</h3>
            <p>{summary}</p>
            <details className="shop-info-article">
              <summary>Đọc bài viết <span className="visually-hidden">{title}</span><ChevronDown size={16} aria-hidden="true" /></summary>
              <p>{body}</p>
              <Link to={link} className="shop-info-action">{action} <ArrowRight size={16} aria-hidden="true" /></Link>
            </details>
          </article>
        ))}
      </div>
  </ShopInfoPage>;
}

export function ContactPage() {
  return <ShopInfoPage title="Liên hệ">
      <div className="shop-info-grid shop-info-grid--two">
        <article className="shop-info-card shop-info-card--highlight">
          <Headphones size={24} aria-hidden="true" />
          <h3>Gửi yêu cầu hỗ trợ</h3>
          <p>Đăng nhập để gửi câu hỏi, yêu cầu hủy đơn hoặc đổi trả. Bạn có thể xem phản hồi của cửa hàng ngay trên trang hỗ trợ.</p>
          <Link to="/ho-tro" className="shop-info-action">Mở trang hỗ trợ <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
        <article className="shop-info-card">
          <Package size={24} aria-hidden="true" />
          <h3>Theo dõi đơn hàng</h3>
          <p>Mở mục Đơn hàng của tôi để xem tiến độ xử lý và lấy mã đơn khi cần liên hệ với cửa hàng.</p>
          <Link to="/tai-khoan" className="shop-info-action">Vào tài khoản <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
      </div>
  </ShopInfoPage>;
}
