interface SiteFooterProps {
  currentPage: 'intro' | 'scanner';
}

export function SiteFooter({ currentPage }: SiteFooterProps) {
  const isIntro = currentPage === 'intro';
  const prefix = isIntro ? '' : './';

  return (
    <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">
              {isIntro
                ? 'Sẵn sàng thử máy quét rác TachRac'
                : 'Xem lại hướng dẫn và các trường hợp AI dễ đoán sai'}
            </h2>
            <p className="t-lead">
              {isIntro
                ? 'Chuyển sang trang quét riêng để bật webcam, tải ảnh hoặc gắn model Teachable Machine của bạn.'
                : 'Quay lại trang giới thiệu để đọc mẹo đặt vật thể 20–40 cm, 5 lỗi AI thường gặp và thông tin nhóm.'}
            </p>
          </div>
          <a
            className="btn btn--primary btn--xl btn--wide"
            href={isIntro ? 'scanner.html' : './'}
          >
            {isIntro ? 'Mở máy quét' : 'Về trang giới thiệu'}
            <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
              <path className="m-arrow__stem" d="M1 6h8" />
              <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
            </svg>
          </a>
        </div>

        <div className="closing__links">
          <div className="grid">
            <div className="span-6 stack-5">
              <a className="nav__logo" href="./">
                TachRac
              </a>
              <p className="footer__lede">
                Website phân loại rác bằng Teachable Machine — Đồ án 2 CSC00004.
              </p>
            </div>
            <div className="span-3 start-7 footer__col">
              <h3>Các trang</h3>
              <ul>
                <li>
                  <a href="./">Trang giới thiệu</a>
                </li>
                <li>
                  <a href="scanner.html">Trang quét rác</a>
                </li>
                <li>
                  <a href={`${prefix}#how-to-use`}>Hướng dẫn dùng</a>
                </li>
              </ul>
            </div>
            <div className="span-3 footer__col">
              <h3>Nhóm thực hiện</h3>
              <ul>
                <li>
                  <a href={`${prefix}#ai-mistakes`}>AI sai khi nào?</a>
                </li>
                <li>
                  <a href={`${prefix}#team`}>Thành viên nhóm</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>© 2026 TachRac · Đồ án 2 CSC00004</span>
            <span>Chạy 100% trên trình duyệt bằng TensorFlow.js và @teachablemachine/image</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
