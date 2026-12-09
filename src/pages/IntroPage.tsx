import { useEffect } from 'react';
import {
  ScanSearch,
  Ruler,
  Lightbulb,
  Code2,
  Cpu,
  Presentation,
  Palette,
  Layout,
  FlaskConical,
  AlertTriangle,
} from 'lucide-react';
import { USAGE_METRICS, USAGE_STEPS } from '../data/usageGuide';
import { AI_MISTAKES } from '../data/aiLimitations';
import { TEAM_MEMBERS } from '../data/teamMembers';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { TachRacScriptReveal } from '../components/TachRacScriptReveal';
import { HeroDemoWindow } from '../components/HeroDemoWindow';
import { initTasteKit } from '../lib/initTasteKit';

const USAGE_ICONS = [ScanSearch, Ruler, Lightbulb];
const TEAM_ICONS = [Code2, Cpu, Presentation, Palette, Layout, FlaskConical];

export default function IntroPage() {
  useEffect(() => {
    initTasteKit();
  }, []);

  return (
    <>
      <SiteHeader currentPage="intro" />

      <main id="top">
        <section className="hero hero--collage tr-welcome-hero" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <TachRacScriptReveal />
                <h1 id="hero-h">Phân loại rác tức thì ngay trên trình duyệt</h1>
                <p className="hero__lead">
                  TachRac dùng AI nhận diện và gợi ý phân loại rác tức thì qua webcam hoặc ảnh,
                  dành cho học sinh, sinh viên và tích hợp vào các thiết bị tự động hóa.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="scanner.html">
                    Mở máy quét
                  </a>
                  <a className="btn btn--secondary" href="#how-to-use">
                    Hướng dẫn
                  </a>
                </div>
              </div>

              <HeroDemoWindow />
            </div>
          </div>
        </section>

        <section
          className="section ground-surface"
          id="how-to-use"
          aria-labelledby="how-h"
        >
          <div className="wrap">
            <div className="section-head section-head--split">
              <div>
                <h2 id="how-h">
                  Hướng dẫn dùng máy quét rác TachRac.{' '}
                  <span className="muted">Đưa đúng vật thể, giữ khoảng cách 20–40 cm để AI đoán đúng.</span>
                </h2>
              </div>
              <a className="btn btn--secondary tr-guide-cta" href="guide.html">
                Xem hướng dẫn chi tiết
                <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                  <path className="m-arrow__stem" d="M1 6h8" />
                  <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                </svg>
              </a>
            </div>

            <div className="grid">
              {USAGE_STEPS.map((step, index) => {
                const Icon = USAGE_ICONS[index] ?? ScanSearch;
                return (
                  <article
                    key={step.id}
                    className="card span-4"
                    data-glow="edge-glow"
                    data-glow-params='{"radius":20,"idle":0.25}'
                    tabIndex={0}
                  >
                    <Icon size={20} className="tr-card-icon" aria-hidden="true" />
                    <h3>{step.title}</h3>
                    <p>{step.summary}</p>
                  </article>
                );
              })}
            </div>

            <div className="stats tr-stats-row" data-moment="counter-rolls">
              {USAGE_METRICS.map((metric) => (
                <div key={metric.label}>
                  <p className="t-label muted">{metric.label}</p>
                  <p className="t-stat">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section tr-mistakes-heading-only" id="ai-mistakes" aria-labelledby="mistakes-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="mistakes-h">
                AI sai khi nào?{' '}
                <span className="muted">3 trường hợp dễ nhầm thực tế nhóm ghi nhận khi thử nghiệm.</span>
              </h2>
            </div>

            <div className="grid" style={{ marginTop: 'var(--s-5)' }}>
              {AI_MISTAKES.map((item) => (
                <article
                  key={item.id}
                  className="card span-4"
                  data-glow="edge-glow"
                  data-glow-params='{"radius":20,"idle":0.25}'
                  tabIndex={0}
                >
                  <AlertTriangle size={20} className="tr-card-icon" aria-hidden="true" />
                  <h3>{item.situation}</h3>
                  <p>
                    <strong>Lý do đoán:</strong> {item.cause}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section ground-surface" id="team" aria-labelledby="team-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="team-h">
                Đội ngũ phát triển TachRac.{' '}
                <span className="muted">Dữ liệu phân loại rác, mô hình AI và giao diện web.</span>
              </h2>
            </div>

            <div className="grid">
              {TEAM_MEMBERS.map((member, index) => {
                const Icon = TEAM_ICONS[index] ?? Code2;
                return (
                  <article
                    key={member.id}
                    className="card span-4"
                    data-glow="edge-glow"
                    data-glow-params='{"radius":20,"idle":0.25}'
                    tabIndex={0}
                  >
                    <Icon size={20} className="tr-card-icon" aria-hidden="true" />
                    <h3>{member.name}</h3>
                    <p className="tr-member-role">{member.role}</p>
                    <p>{member.contribution}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter currentPage="intro" />
    </>
  );
}
