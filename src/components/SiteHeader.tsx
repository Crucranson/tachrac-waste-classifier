interface SiteHeaderProps {
  currentPage: 'intro' | 'scanner' | 'guide';
}

export function SiteHeader({ currentPage }: SiteHeaderProps) {
  const isIntro = currentPage === 'intro';
  const isScanner = currentPage === 'scanner';

  return (
    <header className="nav tr-nav--minimal">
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
              Trang giới thiệu
            </a>
          </div>
          <div className="nav__item">
            <a
              className="nav__link"
              href="scanner.html"
              aria-current={isScanner ? 'page' : undefined}
            >
              Trang quét
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
