interface SiteHeaderProps {
  currentPage: 'intro' | 'scanner' | 'guide';
}

export function SiteHeader({ currentPage }: SiteHeaderProps) {
  const isIntro = currentPage === 'intro';
  const isScanner = currentPage === 'scanner';
  const isGuide = currentPage === 'guide';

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
              Giới thiệu
            </a>
          </div>
          <div className="nav__item">
            <a
              className="nav__link"
              href="scanner.html"
              aria-current={isScanner ? 'page' : undefined}
            >
              Máy quét
            </a>
          </div>
          <div className="nav__item">
            <a
              className="nav__link"
              href="guide.html"
              aria-current={isGuide ? 'page' : undefined}
            >
              Hướng dẫn
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
