interface SiteFooterProps {
  currentPage: 'intro' | 'scanner' | 'guide';
}

export function SiteFooter({ currentPage }: SiteFooterProps) {
  const isIntro = currentPage === 'intro';
  const isGuide = currentPage === 'guide';
  const prefix = isIntro ? '' : './';

  return (
    <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">
              {isIntro
                ? 'Sẵn sàng thử máy quét rác TachRac'
                : isGuide
                  ? 'Thực hành ngay trên máy quét TachRac'
                  : 'Xem hướng dẫn chi tiết qua video minh họa'}
            </h2>
            <p className="t-lead">
              {isIntro
                ? 'Mở trang quét trực tiếp với mô hình AI tích hợp sẵn hoặc xem trang hướng dẫn chi tiết kèm video từng bước.'
                : isGuide
                  ? 'Chuyển sang trang quét để bật webcam hoặc tải ảnh rác lên — mô hình AI của nhóm đã sẵn sàng phân loại ngay.'
                  : 'Xem video minh họa cách chọn chế độ quét, giữ khoảng cách 20–40 cm và đối chiếu 7 nhóm phân loại.'}
            </p>
          </div>
          <a
            className="btn btn--primary btn--xl btn--wide"
            href={isIntro || isGuide ? 'scanner.html' : 'guide.html'}
          >
            {isIntro || isGuide ? 'Mở máy quét' : 'Xem hướng dẫn chi tiết'}
            <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
              <path className="m-arrow__stem" d="M1 6h8" />
              <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
            </svg>
          </a>
          {isIntro ? (
            <div className="tr-closing-subcta">
              <a className="btn btn--secondary" href="guide.html">
                Xem hướng dẫn chi tiết &amp; Video →
              </a>
            </div>
          ) : null}
        </div>

        <div className="closing__links">
          <div className="grid">
            <div className="span-6 stack-5">
              <a className="nav__logo" href="./">
                TachRac
              </a>
              <p className="footer__lede">
                Phân loại rác thông minh ngay trên trình duyệt bằng Teachable Machine.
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
                  <a href="guide.html">Hướng dẫn chi tiết &amp; Video</a>
                </li>
              </ul>
            </div>
            <div className="span-3 footer__col">
              <h3>Tìm hiểu thêm</h3>
              <ul>
                <li>
                  <a href={`${prefix}#how-to-use`}>Mẹo dùng nhanh</a>
                </li>
                <li>
                  <a href={`${prefix}#ai-mistakes`}>AI sai khi nào?</a>
                </li>
                <li>
                  <a href={`${prefix}#team`}>Thành viên</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>© 2026 TachRac</span>
            <span>Chạy 100% trên trình duyệt bằng TensorFlow.js và @teachablemachine/image</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
