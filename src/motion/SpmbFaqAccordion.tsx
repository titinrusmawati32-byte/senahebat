import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FAQ_ITEMS } from "./motionConfig";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const SpmbFaqAccordion: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const iconRefs = useRef<Record<string, SVGSVGElement | null>>({});

  const { contextSafe } = useGSAP(
    () => {
      const rootEl = containerRef.current;
      if (!rootEl) return;

      const prefersReduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const introCol = rootEl.querySelector<HTMLElement>(".gridora-faq-intro-col");
      const items = gsap.utils.toArray<HTMLElement>(".gridora-faq-item", rootEl);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rootEl,
          start: "top 86%",
          toggleActions: "play none none none"
        }
      });

      if (introCol) {
        tl.fromTo(
          introCol,
          { x: -28, y: 18, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.78,
            ease: "expo.out",
            clearProps: "transform"
          },
          0
        );
      }

      if (items.length > 0) {
        tl.fromTo(
          items,
          { x: 28, y: 20, opacity: 0, scale: 0.97 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.72,
            stagger: 0.085,
            ease: "back.out(1.25)",
            clearProps: "transform"
          },
          0.1
        );
      }
    },
    { scope: containerRef }
  );

  const toggleFaq = contextSafe((id: string) => {
    const nextOpenId = openId === id ? null : id;
    setOpenId(nextOpenId);

    FAQ_ITEMS.forEach((item) => {
      const panel = panelRefs.current[item.id];
      const icon = iconRefs.current[item.id];
      const isExpand = item.id === nextOpenId;

      if (panel) {
        if (isExpand) {
          gsap.fromTo(
            panel,
            { height: 0, opacity: 0 },
            {
              height: "auto",
              opacity: 1,
              duration: 0.42,
              ease: "power3.out",
              overwrite: "auto"
            }
          );
        } else {
          gsap.to(panel, {
            height: 0,
            opacity: 0,
            duration: 0.32,
            ease: "power2.inOut",
            overwrite: "auto"
          });
        }
      }

      if (icon) {
        gsap.to(icon, {
          rotate: isExpand ? 90 : 0,
          x: isExpand ? 2 : 0,
          duration: 0.36,
          ease: "back.out(1.6)",
          overwrite: "auto"
        });
      }
    });
  });

  const handleOpenSpmbForm = () => {
    const fn = (window as unknown as Record<string, unknown>).openSpmbModal;
    if (typeof fn === "function") (fn as () => void)();
  };

  const handleOpenCekStatus = () => {
    const fn = (window as unknown as Record<string, unknown>).openCekStatusModal;
    if (typeof fn === "function") (fn as () => void)();
  };

  return (
    <div ref={containerRef} className="gridora-faq-block" aria-label="Pertanyaan Umum SPMB">
      <div className="gridora-faq-split-grid">
        {/* Left Column: Camply-Inspired Split FAQ Intro & Quick Actions */}
        <div className="gridora-faq-intro-col">
          <span className="gridora-kicker-label">TANYA JAWAB ORANG TUA / WALI</span>
          <h3 className="gridora-faq-split-title">
            Ada Pertanyaan Seputar SPMB?
          </h3>
          <p className="gridora-faq-split-desc">
            Kami merangkum jawaban atas pertanyaan yang paling sering diajukan orang tua dan wali calon peserta didik baru SDN Sumberejo 04 Ambulu.
          </p>
          <div className="gridora-faq-cta-stack">
            <button
              type="button"
              className="btn-gridora-pill"
              onClick={handleOpenSpmbForm}
            >
              <span>Daftar SPMB Sekarang</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
            <button
              type="button"
              className="btn-gridora-ghost"
              onClick={handleOpenCekStatus}
            >
              <span>Cek Status Pendaftaran</span>
            </button>
          </div>
        </div>

        {/* Right Column: Interactive Accordion Rows with Long-Arrow Indicators */}
        <div className="gridora-faq-list">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const btnId = `faq-btn-${item.id}`;
            return (
              <div
                key={item.id}
                className={`gridora-faq-item ${isOpen ? "is-open" : ""}`}
              >
                <button
                  id={btnId}
                  type="button"
                  className="gridora-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleFaq(item.id)}
                >
                  <div className="gridora-faq-trigger-text">
                    <span className="gridora-faq-category">{item.category}</span>
                    <span className="gridora-faq-question">{item.question}</span>
                  </div>
                  <span className="gridora-faq-icon-wrap" aria-hidden="true">
                    <svg
                      ref={(el) => {
                        iconRefs.current[item.id] = el;
                      }}
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ transform: isOpen ? "rotate(90deg)" : "rotate(0deg)" }}
                    >
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </span>
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  ref={(el) => {
                    panelRefs.current[item.id] = el;
                  }}
                  className="gridora-faq-panel"
                  style={{
                    height: isOpen ? "auto" : 0,
                    opacity: isOpen ? 1 : 0,
                    overflow: "hidden"
                  }}
                >
                  <div className="gridora-faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
