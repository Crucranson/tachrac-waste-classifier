import { useEffect } from 'react';
import {
  ScanSearch,
  Ruler,
  Lightbulb,
  User,
  Cpu,
  FlaskConical,
  BookOpen,
} from 'lucide-react';
import { WASTE_GUIDE_LIST } from '../data/wasteGuides';
import { USAGE_METRICS, USAGE_STEPS } from '../data/usageGuide';
import { AI_MISTAKES } from '../data/aiLimitations';
import { TEAM_MEMBERS } from '../data/teamMembers';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { TachRacScriptReveal } from '../components/TachRacScriptReveal';
import { HeroDemoWindow } from '../components/HeroDemoWindow';
import { initTasteKit } from '../lib/initTasteKit';

const USAGE_ICONS = [ScanSearch, Ruler, Lightbulb];
const TEAM_ICONS = [User, Cpu, FlaskConical, BookOpen];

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
                  Nhận diện qua webcam hoặc ảnh bằng Teachable Machine, chạy 100% cục bộ.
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
            <div className="section-head">
              <h2 id="how-h">
                Hướng dẫn dùng máy quét rác TachRac.{' '}
                <span className="muted">Đưa đúng vật thể, giữ khoảng cách 20–40 cm để AI đoán đúng.</span>
              </h2>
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
                  >
                    <Icon size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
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

        <section className="section" id="ai-mistakes" aria-labelledby="mistakes-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="mistakes-h">
                AI sai khi nào?{' '}
                <span className="muted">5 trường hợp phân loại rác dễ nhầm và cách khắc phục.</span>
              </h2>
            </div>

            <div className="grid grid--top">
              <ul className="rows span-5">
                {AI_MISTAKES.map((item) => (
                  <li key={item.id}>
                    <span className="rows__name">{item.situation}</span>
                    <span className="rows__value">{item.fix}</span>
                    <p>{item.cause}</p>
                  </li>
                ))}
              </ul>

              <div
                className="span-6 start-7 tr-diagram-panel"
                data-moment="cursor-spotlight"
                data-moment-opts='{"rest":[0.5,0.4],"radius":360}'
              >
                <div
                  role="img"
                  aria-label="Ngưỡng tin cậy khi phân loại rác và 6 màu thùng thu gom tương ứng"
                >
                  <p className="t-label muted" style={{ marginBottom: '12px' }}>
                    Ngưỡng đọc tỉ lệ phần trăm trên TachRac
                  </p>
                  <svg viewBox="0 0 560 220" width="560" height="220" aria-hidden="true">
                    <rect x="8" y="10" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#22c55e" strokeWidth="1.5" />
                    <text x="24" y="36" fill="#22c55e" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      80% – 100%
                    </text>
                    <text x="150" y="36" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Nhận diện ổn định
                    </text>
                    <text x="24" y="56" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Ánh sáng tốt, nền gọn, vật thể tách biệt — yên tâm phân loại theo thùng gợi ý.
                    </text>

                    <rect x="8" y="80" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#eab308" strokeWidth="1.5" />
                    <text x="24" y="106" fill="#eab308" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      60% – 79%
                    </text>
                    <text x="150" y="106" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Độ tin cậy trung bình
                    </text>
                    <text x="24" y="126" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Nên xoay nhẹ vật thể để lộ nhãn hoặc giữ yên camera thêm 1 giây.
                    </text>

                    <rect x="8" y="150" width="544" height="58" rx="10" fill="#0f0f0f" stroke="#ef4444" strokeWidth="1.5" />
                    <text x="24" y="176" fill="#ef4444" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      Dưới 60%
                    </text>
                    <text x="150" y="176" fill="#ffffff" fontSize="15" fontWeight="600" fontFamily="Manrope, sans-serif">
                      Cảnh báo dễ đoán sai
                    </text>
                    <text x="24" y="196" fill="#d4d8d4" fontSize="13" fontFamily="Manrope, sans-serif">
                      Thường do ngược sáng, có nhiều vật cùng lúc hoặc lớp rác chưa có trong dữ liệu huấn luyện.
                    </text>
                  </svg>
                </div>

                <div className="tr-bin-legend" aria-label="Quy chuẩn 6 màu thùng rác">
                  {WASTE_GUIDE_LIST.map((bin) => (
                    <span key={bin.categoryId} className="tr-label-chip">
                      <span
                        className="tr-bin-dot"
                        style={{ backgroundColor: bin.binColor, marginRight: '6px' }}
                        aria-hidden="true"
                      />
                      {bin.labelVi}
                    </span>
                  ))}
                </div>
              </div>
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
                const Icon = TEAM_ICONS[index] ?? User;
                return (
                  <article key={member.id} className="card span-3">
                    <Icon size={20} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    <h3>{member.name}</h3>
                    <p className="t-label muted">{member.studentId}</p>
                    <p style={{ fontWeight: 500 }}>{member.role}</p>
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
