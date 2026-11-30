interface SiteHeaderProps {
  currentPage: 'intro' | 'scanner';
}

export function SiteHeader({ currentPage }: SiteHeaderProps) {
  const isIntro = currentPage === 'intro';
  const prefix = isIntro ? '' : './';

  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Bỏ qua đến nội dung
        </a>
        <a className="nav__logo" href={isIntro ? '#top' : './'}>
          TachRac
        </a>
        <nav className="nav__links" aria-label="Điều hướng chính">
          <div className="nav__item">
            <a
              className="nav__link"
              href="./"
              aria-current={isIntro ? 'page' : undefined}
            >
              Giới thiệu{' '}
              <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M3 4.5l3 3 3-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">Trang web</p>
                  <a href="./">
                    Trang giới thiệu
                    <span>Tổng quan AI TachRac</span>
                  </a>
                  <a href="scanner.html">
                    Trang quét rác
                    <span>Bật webcam hoặc tải ảnh</span>
                  </a>
                </div>
                <div className="menu-col span-3">
                  <p className="t-label">Hướng dẫn & giới hạn</p>
                  <a href={`${prefix}#how-to-use`}>
                    Hướng dẫn dùng
                    <span>Vật thể, khoảng cách 20–40 cm</span>
                  </a>
                  <a href={`${prefix}#ai-mistakes`}>
                    AI sai khi nào?
                    <span>5 trường hợp hay nhầm lẫn</span>
                  </a>
                </div>
                <a className="menu-card span-3 start-10" href={`${prefix}#team`}>
                  <div
                    className="panel"
                    style={{ padding: '16px', display: 'grid', alignContent: 'center' }}
                  >
                    <p className="t-label muted">TachRac Studio</p>
                    <p className="t-card" style={{ marginTop: '6px' }}>
                      Nhận diện rác thải bằng Teachable Machine trên trình duyệt
                    </p>
                  </div>
                  <span className="t-card">Đội ngũ thực hiện</span>
                  <span className="t-small muted">Huấn luyện dữ liệu & trải nghiệm quét</span>
                </a>
              </div>
            </div>
          </div>

          <div className="nav__item">
            <a
              className="nav__link"
              href="scanner.html"
              aria-current={!isIntro ? 'page' : undefined}
            >
              Trang quét
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#how-to-use`}>
              Hướng dẫn
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#ai-mistakes`}>
              AI sai khi nào?
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#team`}>
              Thành viên
            </a>
          </div>
        </nav>

        <div className="nav__actions">
          <a
            className="btn btn--primary"
            href={isIntro ? 'scanner.html' : '#scanner-workspace'}
          >
            Mở máy quét
          </a>
        </div>

        <button
          className="nav__toggle"
          type="button"
          aria-expanded="false"
          aria-label="Mở menu"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}
