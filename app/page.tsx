"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import lsd from "../data/lsd.json";
import eng from "../data/english.json";
import lsdHDU from "../data/lsdHDU.json"; // Xóa sau 13/12

type Raw = {
  id: number;
  chapter: string;
  q: string;
  opts: string[];
  a: number;
  fixed: boolean;
};
type Opt = { t: string; ok: boolean };
type Q = { id: number; chapter: string; q: string; opts: Opt[] };
type Wrong = { q: Q; picked: number };

const SUBJECTS = [
  { key: "lsd", name: "Lịch sử Đảng", icon: "📚", data: lsd as Raw[] },
  {
    key: "lsdHDU",
    name: "Lịch sử Đảng (Đại Học Hải Dương)",
    icon: "📚",
    data: lsdHDU as Raw[],
  }, // Xóa sau 13/12
  {
    key: "en",
    name: "Tiếng Anh chuyên ngành ĐTVT",
    icon: "🔌",
    data: eng as Raw[],
  },
];
const chaptersOf = (d: Raw[]) => Array.from(new Set(d.map((x) => x.chapter)));
const COUNTS = [10, 20, 50, 100, 0]; // 0 = tất cả
const LETTERS = ["A", "B", "C", "D", "E", "F"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function build(src: Raw[], shuffleQ: boolean, shuffleO: boolean): Q[] {
  const list = shuffleQ ? shuffle(src) : src;
  return list.map((r) => {
    const opts = r.opts.map((t, i) => ({ t, ok: i === r.a }));
    return {
      id: r.id,
      chapter: r.chapter,
      q: r.q,
      opts: shuffleO && !r.fixed ? shuffle(opts) : opts,
    };
  });
}

export default function Page() {
  const [screen, setScreen] = useState<"home" | "quiz" | "result">("home");
  const [subject, setSubject] = useState(SUBJECTS[0].key);
  const ALL = SUBJECTS.find((s) => s.key === subject)!.data;
  const CHAPTERS = chaptersOf(ALL);
  const [chapters, setChapters] = useState<string[]>(CHAPTERS);

  const selectSubject = (key: string) => {
    setSubject(key);
    setChapters(chaptersOf(SUBJECTS.find((s) => s.key === key)!.data));
  };
  const [count, setCount] = useState(20);
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleO, setShuffleO] = useState(true);

  const [questions, setQuestions] = useState<Q[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrongs, setWrongs] = useState<Wrong[]>([]);

  const pool = useMemo(
    () => ALL.filter((q) => chapters.includes(q.chapter)),
    [ALL, chapters],
  );

  const start = (src: Raw[] | Q[], fromWrong = false) => {
    let qs: Q[];
    if (fromWrong) {
      qs = (src as Q[]).map((q) => ({
        ...q,
        opts: shuffleO ? shuffle(q.opts) : q.opts,
      }));
    } else {
      let s = src as Raw[];
      if (shuffleQ) s = shuffle(s);
      if (count > 0) s = s.slice(0, count);
      qs = build(s, false, shuffleO);
    }
    setQuestions(qs);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setWrongs([]);
    setScreen("quiz");
    window.scrollTo(0, 0);
  };

  const toggleChapter = (c: string) =>
    setChapters((p) =>
      p.includes(c) ? (p.length > 1 ? p.filter((x) => x !== c) : p) : [...p, c],
    );

  const q = questions[idx];

  const choose = useCallback(
    (i: number) => {
      if (picked !== null || !q) return;
      setPicked(i);
      if (!q.opts.some((o) => o.ok)) return; // câu chưa có đáp án: không tính điểm
      if (q.opts[i].ok) setScore((s) => s + 1);
      else setWrongs((w) => [...w, { q, picked: i }]);
    },
    [picked, q],
  );

  const next = useCallback(() => {
    if (picked === null) return;
    if (idx + 1 >= questions.length) setScreen("result");
    else {
      setIdx(idx + 1);
      setPicked(null);
      window.scrollTo(0, 0);
    }
  }, [picked, idx, questions.length]);

  // phím tắt: 1-4 hoặc A-D để chọn, Enter/→ để sang câu
  useEffect(() => {
    if (screen !== "quiz") return;
    const h = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const n =
        "1234".includes(k) && k.length === 1
          ? Number(k) - 1
          : "abcd".indexOf(k);
      if (k.length === 1 && n >= 0 && n < (q?.opts.length ?? 0)) choose(n);
      else if (k === "enter" || k === "arrowright") next();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [screen, q, choose, next]);

  /* ---------- TRANG CHỦ ---------- */
  if (screen === "home") {
    const real = count === 0 ? pool.length : Math.min(count, pool.length);
    return (
      <div className="wrap">
        <div className="card">
          <h1>📝 Ôn thi trắc nghiệm</h1>
          <p className="sub">Chọn môn rồi bắt đầu làm bài</p>

          <h2>Chọn môn</h2>
          <div className="chips">
            {SUBJECTS.map((s) => (
              <button
                key={s.key}
                className={"chip" + (subject === s.key ? " on" : "")}
                onClick={() => selectSubject(s.key)}
              >
                {s.icon} {s.name} ({s.data.length})
              </button>
            ))}
          </div>

          <h2>Chọn chương</h2>
          <div className="chips">
            {CHAPTERS.map((c) => (
              <button
                key={c}
                className={"chip" + (chapters.includes(c) ? " on" : "")}
                onClick={() => toggleChapter(c)}
              >
                {c} ({ALL.filter((x) => x.chapter === c).length})
              </button>
            ))}
          </div>

          <h2>Số câu</h2>
          <div className="chips">
            {COUNTS.map((n) => (
              <button
                key={n}
                className={"chip" + (count === n ? " on" : "")}
                onClick={() => setCount(n)}
              >
                {n === 0 ? "Tất cả" : n}
              </button>
            ))}
          </div>

          <h2>Tuỳ chọn</h2>
          <label className="toggle">
            <input
              type="checkbox"
              checked={shuffleQ}
              onChange={(e) => setShuffleQ(e.target.checked)}
            />
            Xáo trộn thứ tự câu hỏi
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={shuffleO}
              onChange={(e) => setShuffleO(e.target.checked)}
            />
            Xáo trộn đáp án
          </label>

          <div style={{ marginTop: 20 }}>
            <button className="btn" onClick={() => start(pool)}>
              Bắt đầu ({real} câu)
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- KẾT QUẢ ---------- */
  if (screen === "result") {
    const total = questions.filter((x) => x.opts.some((o) => o.ok)).length;
    const pct = Math.round((score / total) * 100);
    const R = 60;
    const C = 2 * Math.PI * R;
    return (
      <div className="wrap">
        <div className="card">
          <h1>Kết quả</h1>
          <div className="ring-wrap">
            <svg width="160" height="160" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke="var(--line)"
                strokeWidth="12"
              />
              <RingFg C={C} R={R} pct={pct} />
            </svg>
            <div className="ring-text">
              <b>{pct}%</b>
              <span className="sub">
                {score}/{total} đúng
              </span>
            </div>
          </div>
          <p style={{ textAlign: "center", fontWeight: 600 }}>
            {pct >= 90
              ? "🎉 Xuất sắc!"
              : pct >= 70
                ? "👍 Khá tốt!"
                : pct >= 50
                  ? "💪 Cố thêm chút nữa!"
                  : "📖 Cần ôn thêm nhé!"}
          </p>

          <div className="stack">
            {wrongs.length > 0 && (
              <button
                className="btn"
                onClick={() =>
                  start(
                    wrongs.map((w) => w.q),
                    true,
                  )
                }
              >
                Làm lại {wrongs.length} câu sai
              </button>
            )}
            <button className="btn ghost" onClick={() => setScreen("home")}>
              Về trang chủ
            </button>
          </div>

          {wrongs.length > 0 && (
            <>
              <h2>Các câu làm sai</h2>
              {wrongs.map((w, i) => (
                <div
                  className="wrong-item"
                  key={i}
                  style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
                >
                  <div className="q-tag">
                    Câu {w.q.id} · {w.q.chapter}
                  </div>
                  <div style={{ whiteSpace: "pre-line", fontWeight: 600 }}>
                    {w.q.q}
                  </div>
                  <div className="b">✗ {w.q.opts[w.picked].t}</div>
                  <div className="a">✓ {w.q.opts.find((o) => o.ok)!.t}</div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  /* ---------- LÀM BÀI ---------- */
  const total = questions.length;
  const done = idx + (picked !== null ? 1 : 0);
  const isLast = idx + 1 >= total;
  const noAns = !q.opts.some((o) => o.ok);
  return (
    <div className="wrap">
      <div className="top">
        <div className="top-info">
          <span>
            Câu {idx + 1}/{total}
          </span>
          <span>
            ✓ {score} · ✗ {wrongs.length}
          </span>
        </div>
        <div className="bar">
          <div style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>

      <div className="card" key={idx}>
        <div className="q-tag">
          Câu {q.id} · {q.chapter}
        </div>
        <p className="q-text slide">{q.q}</p>

        {q.opts.map((o, i) => {
          let cls = "opt";
          if (picked !== null) {
            if (noAns) cls += i === picked ? " pick" : " dim";
            else if (o.ok) cls += " ok";
            else if (i === picked) cls += " bad";
            else cls += " dim";
          }
          return (
            <button
              key={i}
              className={cls}
              disabled={picked !== null}
              onClick={() => choose(i)}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className="k">{LETTERS[i]}</span>
              <span>{o.t}</span>
            </button>
          );
        })}

        {picked !== null && (
          <>
            <div
              className={
                "msg " + (noAns ? "" : q.opts[picked].ok ? "ok" : "bad")
              }
            >
              {noAns
                ? "⚠️ Câu này chưa có đáp án trong dữ liệu (không tính điểm)"
                : q.opts[picked].ok
                  ? "✅ Chính xác!"
                  : "❌ Chưa đúng — đáp án đúng đã được tô xanh"}
            </div>
            <button className="btn" onClick={next}>
              {isLast ? "Xem kết quả" : "Câu tiếp theo →"}
            </button>
          </>
        )}
        <div className="hint">
          Phím tắt: A–D / 1–4 để chọn · Enter để sang câu
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <button
          className="btn ghost"
          onClick={() => {
            if (confirm("Thoát bài làm và quay về trang chủ?"))
              setScreen("home");
          }}
        >
          Thoát
        </button>
      </div>
    </div>
  );
}

function RingFg({ C, R, pct }: { C: number; R: number; pct: number }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setP(pct), 100);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <circle
      className="ring-fg"
      cx="80"
      cy="80"
      r={R}
      fill="none"
      stroke="var(--primary)"
      strokeWidth="12"
      strokeLinecap="round"
      strokeDasharray={C}
      strokeDashoffset={C - (C * p) / 100}
      transform="rotate(-90 80 80)"
    />
  );
}
