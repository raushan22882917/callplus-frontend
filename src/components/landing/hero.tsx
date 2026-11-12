"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, AudioLines, CalendarDays, Clock, FileText, Languages, Mail, MessageSquare, Phone } from "lucide-react"
import { CallHub, HumanAvatar, RobotAvatar } from "./hero-art"
import { ParticleWave } from "./particle-wave"
import { MetaMark, RazorpayMark, TwilioMark, WhatsAppMark } from "./brand-marks"

/**
 * The landing hero: a customer on one side, the AI agent on the other, the live
 * call between them. Everything is positioned as a share of the stage so it scales
 * as one picture; below 1000px the side chips drop away and the picture simplifies.
 * Under it: icons for where it answers and what it handles (no captions).
 */

const NAV = [
  { label: "Live call", href: "#demo" },
  { label: "How it works", href: "#how" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Pricing", href: "#pricing" },
]

function Bubble({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <div className={`hh-bubble ${className}`}>
      <span className="hh-bubble-ic">
        <AudioLines strokeWidth={2.4} />
      </span>
      <p>{children}</p>
    </div>
  )
}

export function Hero({ signedIn }: { signedIn: boolean }) {

  return (
    <section className="hh-root" aria-label="CallPlus">
      <style>{CSS}</style>

      <nav className="hh-nav" aria-label="Primary">
        <Link href="/" className="hh-logo">
          Call<span>Pulse</span>
          <sup>®</sup>
        </Link>
        <ul className="hh-links">
          {NAV.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
          <li>
            <Link href="/login">Sign in</Link>
          </li>
          <li>
            <Link href={signedIn ? "/dashboard" : "/signup"} className="hh-navcta">
              {signedIn ? "Open console" : "Start free"}
              <ArrowRight size={17} />
            </Link>
          </li>
        </ul>
      </nav>

      <div className="hh-copy">
        <p className="hh-pill-note">
          <span aria-hidden="true" />
          10 free AI minutes
        </p>
      </div>

      <div className="hh-stage">
        {/* backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hh-map" src="/hero/world-dots.svg" alt="" aria-hidden="true" width="720" height="300" />
        <div className="hh-glow hh-glow-l" aria-hidden="true" />
        <div className="hh-glow hh-glow-r" aria-hidden="true" />

        <ParticleWave className="hh-ribbons" />

        {/* orbit rings */}
        <i className="hh-ring hh-ring-l1" aria-hidden="true" />
        <i className="hh-ring hh-ring-l2" aria-hidden="true" />
        <i className="hh-ring hh-ring-r1" aria-hidden="true" />
        <i className="hh-ring hh-ring-r2" aria-hidden="true" />
        <i className="hh-ring hh-ring-c" aria-hidden="true" />

        {/* the three on stage */}
        <div className="hh-avatar hh-human">
          <HumanAvatar />
        </div>
        <div className="hh-hub">
          <CallHub />
        </div>
        <div className="hh-avatar hh-robot">
          <RobotAvatar />
        </div>

        {/* what each side is saying */}
        <Bubble className="hh-bubble-l">Calls or messages</Bubble>
        <Bubble className="hh-bubble-r">Answers instantly</Bubble>
      </div>

      <div className="hh-feats">
        <ul aria-label="Where it answers and what it connects to">
          <li title="Phone"><Phone size={20} /></li>
          <li title="WhatsApp"><WhatsAppMark className="hh-mk" /></li>
          <li title="Web chat"><MessageSquare size={20} /></li>
          <li title="Email"><Mail size={20} /></li>
          <li title="Twilio"><TwilioMark className="hh-mk" /></li>
          <li title="Meta"><MetaMark className="hh-mk" /></li>
          <li title="Razorpay"><RazorpayMark className="hh-mk" /></li>
        </ul>
        <ul aria-label="What it handles">
          <li title="Bookings"><CalendarDays size={20} /></li>
          <li title="Your knowledge base"><FileText size={20} /></li>
          <li title="Local languages"><Languages size={20} /></li>
          <li title="Around the clock"><Clock size={20} /></li>
        </ul>
      </div>
    </section>
  )
}

const CSS = `
.hh-root{position:relative;overflow:hidden;color:#18181b;font-family:var(--font-geist),ui-sans-serif,system-ui,'Helvetica Neue',Arial,sans-serif;
  background:radial-gradient(900px 460px at 50% 30%,rgba(16,185,129,.07) 0%,transparent 70%),linear-gradient(180deg,#ffffff 0%,#fafafa 100%)}
.hh-root *{box-sizing:border-box}

/* nav: a flat bar with a hairline */
.hh-nav{position:relative;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:24px;
  margin:clamp(14px,1.6vw,22px) auto 0;width:min(calc(100% - 2*clamp(16px,3vw,56px)),1280px);padding:8px 8px 8px clamp(18px,2vw,28px);
  border-radius:14px;background:rgba(255,255,255,.85);border:1px solid #e4e4e7;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.hh-logo{font-size:clamp(18px,1.4vw,22px);font-weight:700;letter-spacing:-.01em;color:#18181b;text-decoration:none;line-height:1}
.hh-logo span{color:#18181b}
.hh-logo sup{font-size:.5em;font-weight:500;margin-left:2px;vertical-align:super;color:#71717a}
.hh-links{display:flex;align-items:center;gap:clamp(16px,2vw,32px);list-style:none;margin:0;padding:0}
.hh-links a{white-space:nowrap;color:#52525b;text-decoration:none;font-size:clamp(13.5px,.95vw,15px);font-weight:500;transition:color .15s}
.hh-links a:hover{color:#18181b}
.hh-links .hh-navcta{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 18px;border-radius:10px;
  background:#18181b;color:#fafafa;font-weight:500;box-shadow:0 1px 2px rgba(16,24,40,.2);transition:background-color .15s}
.hh-links .hh-navcta:hover{background:#27272a;color:#fafafa}

/* stage: sized as a picture, children placed by percentage */
.hh-stage{position:relative;container-type:inline-size;width:100%;max-width:1440px;margin:0 auto;aspect-ratio:1980/500}
.hh-stage>*{position:absolute}
.hh-map{left:50%;top:-6%;width:66cqw;height:auto;transform:translateX(-50%);opacity:.5;filter:grayscale(1);pointer-events:none;user-select:none;
  -webkit-mask-image:radial-gradient(ellipse 52% 62% at 50% 40%,#000 28%,transparent 78%);mask-image:radial-gradient(ellipse 52% 62% at 50% 40%,#000 28%,transparent 78%)}
.hh-glow{border-radius:50%;filter:blur(30px);pointer-events:none;top:58%;width:22cqw;height:22cqw;transform:translate(-50%,-50%)}
.hh-glow-l{left:22.1%;background:radial-gradient(circle,rgba(16,185,129,.16),transparent 68%)}
.hh-glow-r{left:77.7%;background:radial-gradient(circle,rgba(16,185,129,.16),transparent 68%)}
.hh-ribbons{inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;filter:saturate(.9)}

/* rings */
.hh-ring{display:block;border-radius:50%;top:58%;transform:translate(-50%,-50%);pointer-events:none;border:1px solid rgba(24,24,27,.10)}
.hh-ring-l1,.hh-ring-r1{width:17.6cqw;height:17.6cqw}
.hh-ring-l2,.hh-ring-r2{width:22.4cqw;height:22.4cqw;border-style:dashed;border-color:rgba(24,24,27,.08)}
.hh-ring-l1,.hh-ring-l2{left:22.1%}
.hh-ring-r1,.hh-ring-r2{left:77.7%}
.hh-ring-c{left:50%;width:14.6cqw;height:14.6cqw;border-color:rgba(24,24,27,.12)}

/* the three on stage */
.hh-avatar,.hh-hub{top:58%;transform:translate(-50%,-50%);border-radius:50%}
.hh-avatar{width:13.4cqw;height:13.4cqw;box-shadow:0 1.2cqw 3cqw -.8cqw rgba(16,24,40,.22),0 0 0 .45cqw #ffffff,0 0 0 .55cqw #e4e4e7;overflow:hidden;background:#ecfdf5}
.hh-human{left:22.1%}
.hh-robot{left:77.7%}
.hh-hub{left:50%;width:9.6cqw;height:9.6cqw;filter:drop-shadow(0 .8cqw 1.4cqw rgba(16,24,40,.22))}

/* speech bubbles */
.hh-bubble{display:flex;align-items:center;gap:.9cqw;top:6%;padding:1.05cqw 1.5cqw;border-radius:1.4cqw;background:#ffffff;border:1px solid #e4e4e7;
  box-shadow:0 1px 2px rgba(16,24,40,.05),0 10px 24px -10px rgba(16,24,40,.18);font-size:clamp(11px,.96cqw,19px);line-height:1.28;color:#18181b;font-weight:500}
.hh-bubble p{margin:0}
.hh-bubble::after{content:"";position:absolute;left:2.4cqw;bottom:-.55cqw;width:1.2cqw;height:1.2cqw;background:#ffffff;border-right:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7;transform:rotate(45deg);border-radius:0 0 .3cqw 0}
.hh-bubble-ic{display:grid;place-items:center;flex:none;width:3.3cqw;height:3.3cqw;border-radius:50%;background:#ecfdf5;color:#059669}
.hh-bubble-ic svg{width:2cqw;height:2cqw}
.hh-bubble-l{left:15.6%;width:13.4cqw}
.hh-bubble-r{left:80.2%;width:15.2cqw}

/* copy */
.hh-copy{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;
  max-width:1000px;margin:0 auto;padding:clamp(28px,4.4vw,72px) clamp(20px,4.9vw,96px) 0}
.hh-pill-note{display:inline-flex;align-items:center;gap:9px;margin:0 0 clamp(18px,1.8vw,28px);height:32px;padding:0 14px;border-radius:999px;background:#ecfdf5;border:1px solid #a7f3d0;
  font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#047857}
.hh-pill-note span{width:8px;height:8px;border-radius:50%;background:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.2)}
.hh-copy h1{margin:0;font-family:var(--font-geist),ui-sans-serif,system-ui,sans-serif;font-size:clamp(42px,5.6vw,84px);line-height:1.02;font-weight:600;letter-spacing:-.035em;color:#52525b;text-wrap:balance}
.hh-copy h1 em{font-style:normal;font-weight:600;color:#18181b}
.hh-lead{margin:clamp(16px,1.6vw,26px) 0 0;max-width:36em;font-size:clamp(16px,1.2vw,19px);line-height:1.6;color:#52525b;text-wrap:pretty}
.hh-ctas{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:clamp(22px,2.2vw,34px)}
.hh-btn{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 24px;border-radius:12px;text-decoration:none;font-size:15px;font-weight:500;white-space:nowrap;transition:background-color .15s,border-color .15s;
  background:#ffffff;color:#18181b;border:1px solid #d4d4d8;box-shadow:0 1px 2px rgba(16,24,40,.06)}
.hh-btn:hover{background:#fafafa;border-color:#a1a1aa}
.hh-btn-primary{color:#fafafa;background:#18181b;border-color:#18181b}
.hh-btn-primary:hover{background:#27272a;border-color:#27272a}
.hh-btn-ghost{}

/* channels and capabilities under the picture: icons only */
.hh-feats{position:relative;z-index:2;display:grid;gap:14px;max-width:1100px;margin:0 auto;padding:clamp(8px,1.4vw,22px) clamp(20px,4.9vw,96px) clamp(44px,4.4vw,80px)}
.hh-feats ul{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;list-style:none;margin:0;padding:0}
.hh-feats li{display:grid;place-items:center;width:50px;height:50px;border-radius:12px;background:#ffffff;border:1px solid #e4e4e7;box-shadow:0 1px 2px rgba(16,24,40,.05);color:#52525b}
.hh-mk{width:22px;height:22px}

/* motion */
@keyframes hh-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes hh-bob{0%,100%{translate:0 0}50%{translate:0 -.9cqw}}
@keyframes hh-bob2{0%,100%{translate:0 -.5cqw}50%{translate:0 .5cqw}}
@keyframes hh-ripple{0%{scale:.92;opacity:.9}100%{scale:1.18;opacity:0}}
@keyframes hh-glow{0%,100%{opacity:.7}50%{opacity:1}}
@keyframes hh-chip{from{opacity:0;translate:0 10px}to{opacity:1;translate:0 0}}
.hh-pill-note{animation:hh-in .7s ease both}
.hh-nav{animation:hh-in .6s ease both}
.hh-stage{animation:hh-in .9s .1s ease both}
.hh-human{animation:hh-bob 6s ease-in-out infinite}
.hh-robot{animation:hh-bob2 6.5s ease-in-out infinite}
.hh-hub{animation:hh-bob 5s .6s ease-in-out infinite}
.hh-glow{animation:hh-glow 5s ease-in-out infinite}
.hh-ring-l1,.hh-ring-r1,.hh-ring-c{animation:hh-ripple 4.2s ease-out infinite}
.hh-ring-r1{animation-delay:1.4s}
.hh-ring-c{animation-delay:2.4s}
.hh-bubble{animation:hh-chip .7s .5s ease both}
.hh-bubble-r{animation-delay:.9s}
.hh-feats li{transition:transform .22s cubic-bezier(.22,1,.36,1),box-shadow .22s ease,border-color .22s ease;animation:hh-chip .6s ease both}
.hh-feats ul:first-child li:nth-child(1){animation-delay:.2s}.hh-feats ul:first-child li:nth-child(2){animation-delay:.28s}.hh-feats ul:first-child li:nth-child(3){animation-delay:.36s}.hh-feats ul:first-child li:nth-child(4){animation-delay:.44s}.hh-feats ul:first-child li:nth-child(5){animation-delay:.52s}.hh-feats ul:first-child li:nth-child(6){animation-delay:.6s}.hh-feats ul:first-child li:nth-child(7){animation-delay:.68s}
.hh-feats ul:last-child li:nth-child(1){animation-delay:.76s}.hh-feats ul:last-child li:nth-child(2){animation-delay:.84s}.hh-feats ul:last-child li:nth-child(3){animation-delay:.92s}.hh-feats ul:last-child li:nth-child(4){animation-delay:1s}
.hh-feats li:hover{transform:translateY(-3px);border-color:#d4d4d8;box-shadow:0 10px 22px -10px rgba(16,24,40,.25)}
@media (prefers-reduced-motion:reduce){
  .hh-root *{animation:none !important;transition:none !important}
}

/* narrower: drop the side chips and floating tools, let the picture breathe */
@container (max-width:1000px){
  .hh-bubble{display:none}
  .hh-avatar{width:17cqw;height:17cqw}
  .hh-hub{width:12cqw;height:12cqw}
  .hh-ring-l1,.hh-ring-r1{width:22cqw;height:22cqw}
  .hh-ring-l2,.hh-ring-r2{width:28cqw;height:28cqw}
  .hh-ring-c{width:17cqw;height:17cqw}
}
@container (max-width:640px){
  .hh-human,.hh-glow-l,.hh-ring-l1,.hh-ring-l2{left:17%}
  .hh-robot,.hh-glow-r,.hh-ring-r1,.hh-ring-r2{left:83%}
  .hh-avatar{width:25cqw;height:25cqw}
  .hh-hub{width:16cqw;height:16cqw}
  .hh-glow{width:34cqw;height:34cqw}
  .hh-ring-l1,.hh-ring-r1{width:31cqw;height:31cqw}
  .hh-ring-l2,.hh-ring-r2{width:38cqw;height:38cqw}
  .hh-ring-c{width:21cqw;height:21cqw}
}
@media (max-width:1000px){
  .hh-links li:not(:last-child):not(:nth-last-child(2)){display:none}
}
@media (max-width:640px){
  .hh-links .hh-navcta{height:38px;padding:0 14px;gap:6px;font-size:13px}
  .hh-links a{font-size:13px}
  .hh-stage{aspect-ratio:1980/700}
  .hh-links{gap:16px}
}
`
