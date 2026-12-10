"use client";

import { useEffect, useState } from "react";
import { chromeIntentUrl, inAppName, isInAppBrowser } from "@/lib/inapp";

// 앱 설치 안내 (고객 앱·관리자 앱 공용). 휴대폰 종류마다 해야 할 일 한 가지만 보여 준다.
type Env = "loading" | "installed" | "android" | "ios-safari" | "ios-other" | "inapp" | "desktop";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function detect(): Env {
  const ua = navigator.userAgent;
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (isInAppBrowser(ua)) return "inapp";
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|Whale/i.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export interface InstallGuideProps {
  url: string;
  /** 앱 종류 이름. 예: "관리자 앱" */
  label: string;
  /** 홈 화면 아이콘 이름 */
  iconName: string;
  openHref: string;
  openLabel: string;
  /** 컴퓨터에서는 쓸 수 없는 앱이면 true */
  mobileOnly?: boolean;
}

export function InstallGuide({ url, label, iconName, openHref, openLabel, mobileOnly }: InstallGuideProps) {
  const [env, setEnv] = useState<Env>("loading");
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setEnv(detect());
    navigator.serviceWorker?.register("/sw.js", { scope: "/" }).catch(() => {});
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setDone(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {}
  };

  if (env === "loading") return null;

  if (env === "installed")
    return (
      <div className="stack">
        <div className="card accent">
          <b>{label}으로 열려 있어요</b>
        </div>
        <a className="btn" href={openHref}>
          {openLabel}
        </a>
      </div>
    );

  if (done)
    return (
      <div className="card accent">
        <b>설치했어요</b>
        <span className="small muted">홈 화면의 &lsquo;{iconName}&rsquo; 아이콘을 눌러 열어 주세요.</span>
      </div>
    );

  if (env === "android")
    return (
      <div className="stack">
        {prompt ? (
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await prompt.prompt();
              const r = await prompt.userChoice;
              if (r.outcome === "accepted") setDone(true);
              setPrompt(null);
            }}
          >
            {label} 설치하기
          </button>
        ) : (
          <ol className="steps-guide">
            <li>
              <span>
                Chrome 오른쪽 위 <b>⋮</b> 메뉴를 눌러요
              </span>
            </li>
            <li>
              <span>
                <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 눌러요
              </span>
            </li>
            <li>
              <span>
                <b>설치</b>를 누르면 홈 화면에 &lsquo;{iconName}&rsquo;가 생겨요
              </span>
            </li>
          </ol>
        )}
      </div>
    );

  if (env === "ios-safari")
    return (
      <ol className="steps-guide">
        <li>
          <span>
            화면 아래(또는 위) <b>공유 버튼</b> <ShareIcon />을 눌러요
          </span>
        </li>
        <li>
          <span>
            아래로 내려서 <b>홈 화면에 추가</b>를 눌러요
          </span>
        </li>
        <li>
          <span>
            오른쪽 위 <b>추가</b>를 누르면 홈 화면에 &lsquo;{iconName}&rsquo;가 생겨요
          </span>
        </li>
      </ol>
    );

  return (
    <div className="stack">
      <div className="alert">
        <b>{env === "desktop" ? (mobileOnly ? `${label}은 휴대폰 전용이에요.` : "앱 설치는 휴대폰에서 해 주세요.") : env === "inapp" ? `${inAppName(navigator.userAgent)} 앱 안에서는 설치할 수 없어요.` : "아이폰은 Safari에서만 설치할 수 있어요."}</b>{" "}
        {env === "desktop"
          ? mobileOnly
            ? "휴대폰에서 아래 주소를 열어 주세요."
            : "컴퓨터에서는 설치하지 않고 바로 쓰셔도 돼요. 휴대폰에서는 아래 주소를 열어 주세요."
          : `아래 주소를 복사해서 ${/iPhone|iPad/.test(navigator.userAgent) ? "Safari" : "Chrome"}에 붙여 넣어 주세요.`}
      </div>
      <div className="card flat">
        <span className="mono small" style={{ overflowWrap: "anywhere" }}>
          {url}
        </span>
      </div>
      {env === "inapp" && /Android/i.test(navigator.userAgent) && (
        <a className="btn" href={chromeIntentUrl(url)}>
          Chrome으로 열기
        </a>
      )}
      <button type="button" className="btn ghost" onClick={copy}>
        {copied ? "복사했어요" : "주소 복사하기"}
      </button>
      {env === "inapp" && /iPhone|iPad/.test(navigator.userAgent) && (
        <p className="small muted" style={{ margin: 0 }}>
          화면 오른쪽 아래나 위의 <b>⋯</b> 메뉴에 <b>Safari로 열기</b>(다른 브라우저로 열기)가 있으면 그걸 눌러도 돼요.
        </p>
      )}
    </div>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="공유" style={{ verticalAlign: "-4px", margin: "0 2px" }}>
      <path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" />
    </svg>
  );
}
