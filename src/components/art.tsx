import type { ReactNode } from "react";

// Original flat illustrations. Colours come from the theme: .a-fill, .a-soft, .a-pop, .a-card, .a-line.
const scenes: Record<string, ReactNode> = {
  funding: <><circle className="a-soft" cx="118" cy="70" r="58" /><path className="a-card" d="M52 52h92a10 10 0 0 1 10 10v48a10 10 0 0 1-10 10H52a10 10 0 0 1-10-10V62a10 10 0 0 1 10-10Z" /><path className="a-fill" d="M42 68h112v12H42z" /><circle className="a-pop" cx="146" cy="40" r="20" /><path className="a-line" d="M140 40l5 5 9-10M56 96h34M56 106h22" /></>,
  globe: <><circle className="a-soft" cx="110" cy="72" r="58" /><circle className="a-card" cx="110" cy="72" r="42" /><path className="a-line" d="M68 72h84M110 30c-30 24-30 60 0 84 30-24 30-60 0-84ZM76 48c20 10 48 10 68 0M76 96c20-10 48-10 68 0" /><path className="a-pop" d="M150 22c10 0 18 8 18 18 0 13-18 30-18 30s-18-17-18-30c0-10 8-18 18-18Z" /><circle className="a-card" cx="150" cy="40" r="6" /></>,
  campus: <><circle className="a-soft" cx="110" cy="70" r="60" /><path className="a-card" d="M54 62h112v58H54z" /><path className="a-fill" d="M46 62 110 28l64 34Z" /><path className="a-soft" d="M66 74h12v34H66zm26 0h12v34H92zm24 0h12v34h-12zm26 0h12v34h-12z" /><path className="a-pop" d="M110 8h22l-6 7 6 7h-22Z" /><path className="a-line" d="M110 8v22M40 121h140" /></>,
  study: <><circle className="a-soft" cx="108" cy="70" r="58" /><path className="a-fill" d="M110 30 176 56l-66 26-66-26Z" /><path className="a-card" d="M72 70v28c18 18 58 18 76 0V70l-38 15Z" /><path className="a-line" d="M176 56v34" /><circle className="a-pop" cx="176" cy="96" r="8" /></>,
  family: <><circle className="a-soft" cx="110" cy="72" r="58" /><circle className="a-fill" cx="88" cy="56" r="16" /><path className="a-fill" d="M62 116c0-26 12-38 26-38s26 12 26 38Z" /><circle className="a-pop" cx="132" cy="62" r="14" /><path className="a-pop" d="M110 116c0-22 10-34 22-34s22 12 22 34Z" /><path className="a-card" d="M110 22c8-10 24-2 18 9l-18 15-18-15c-6-11 10-19 18-9Z" /></>,
  journey: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-line a-dash" d="M30 112c30 0 20-44 56-44s24 36 56 28 14-50 38-62" /><circle className="a-fill" cx="30" cy="112" r="9" /><circle className="a-card" cx="86" cy="68" r="9" /><circle className="a-card" cx="142" cy="96" r="9" /><path className="a-pop" d="m162 26 34-10-12 34-6-16Z" /></>,
  wallet: <><circle className="a-soft" cx="112" cy="70" r="58" /><path className="a-fill" d="M56 46h96a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H56a12 12 0 0 1-12-12V58a12 12 0 0 1 12-12Z" /><path className="a-card" d="M122 70h46v26h-46a13 13 0 0 1 0-26Z" /><circle className="a-pop" cx="124" cy="83" r="6" /><circle className="a-pop" cx="76" cy="30" r="14" /><circle className="a-card" cx="106" cy="26" r="11" /></>,
  documents: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-fill" d="M62 36h66v86H62z" transform="rotate(-8 95 79)" /><path className="a-card" d="M82 28h50l18 18v74H82Z" /><path className="a-soft" d="M132 28v18h18Z" /><path className="a-line" d="m94 66 5 5 9-10M94 92l5 5 9-10M116 68h22M116 94h22" /><circle className="a-pop" cx="156" cy="108" r="16" /><path className="a-line a-on" d="m149 108 5 5 9-10" /></>,
  calendar: <><circle className="a-soft" cx="110" cy="72" r="58" /><path className="a-card" d="M58 36h104a8 8 0 0 1 8 8v72a8 8 0 0 1-8 8H58a8 8 0 0 1-8-8V44a8 8 0 0 1 8-8Z" /><path className="a-fill" d="M50 44a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v14H50Z" /><path className="a-soft" d="M64 70h16v14H64zm24 0h16v14H88zm48 0h16v14h-16zM64 94h16v14H64zm48 0h16v14h-16zm24 0h16v14h-16z" /><path className="a-pop" d="M112 70h16v14h-16zM88 94h16v14H88z" /><path className="a-line" d="M78 28v16M142 28v16" /></>,
  bell: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-fill" d="M110 30c22 0 34 17 34 40 0 26 12 30 12 30H64s12-4 12-30c0-23 12-40 34-40Z" /><path className="a-card" d="M98 108a12 12 0 0 0 24 0Z" /><circle className="a-pop" cx="142" cy="42" r="14" /><path className="a-line" d="M52 56c0-10 5-19 12-24M168 80c4-5 6-11 6-18" /></>,
  bookmark: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M62 38h52v84l-26-18-26 18Z" /><path className="a-fill" d="M96 24h62v92l-31-22-31 22Z" /><path className="a-pop" d="m127 44 6 13 14 1-11 9 4 14-13-8-13 8 4-14-11-9 14-1Z" /></>,
  people: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M48 38h84a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8V46a8 8 0 0 1 8-8Z" /><circle className="a-fill" cx="68" cy="66" r="12" /><path className="a-line" d="M90 62h34M90 72h22M54 96h70M54 106h46" /><path className="a-pop" d="M130 20h46a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-26l-14 12V60h-6a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8Z" /><path className="a-line a-on" d="M140 34h28M140 46h18" /></>,
  profile: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M70 26h80a10 10 0 0 1 10 10v80a10 10 0 0 1-10 10H70a10 10 0 0 1-10-10V36a10 10 0 0 1 10-10Z" /><circle className="a-fill" cx="110" cy="62" r="18" /><path className="a-fill" d="M80 108c4-34 56-34 60 0Z" /><circle className="a-pop" cx="158" cy="36" r="15" /><path className="a-line a-on" d="m151 36 5 5 9-10" /></>,
  headphones: <><circle className="a-soft" cx="110" cy="72" r="58" /><path className="a-line a-thick" d="M66 84V70a44 44 0 0 1 88 0v14" /><path className="a-fill" d="M56 78h22v40H66a10 10 0 0 1-10-10Zm86 0h22v30a10 10 0 0 1-10 10h-12Z" /><path className="a-line" d="M96 88v20M108 78v40M120 90v16M132 98v0" /><circle className="a-pop" cx="168" cy="38" r="10" /></>,
  book: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M110 46c-16-14-42-14-62-8v72c20-6 46-6 62 8Z" /><path className="a-card" d="M110 46c16-14 42-14 62-8v72c-20-6-46-6-62 8Z" /><path className="a-line" d="M110 46v72M62 58c12-2 24-1 34 4M62 74c12-2 24-1 34 4M124 62c10-5 22-6 34-4M124 78c10-5 22-6 34-4" /><path className="a-pop" d="M138 22h18v38l-9-7-9 7Z" /></>,
  pen: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M56 30h86v92H56z" /><path className="a-line" d="M70 52h58M70 66h58M70 80h40M70 94h30" /><path className="a-fill" d="m164 30 18 18-62 62-24 6 6-24Z" /><path className="a-pop" d="m164 30 8-8a6 6 0 0 1 8 0l10 10a6 6 0 0 1 0 8l-8 8Z" /></>,
  mic: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-fill" d="M110 22a20 20 0 0 1 20 20v30a20 20 0 0 1-40 0V42a20 20 0 0 1 20-20Z" /><path className="a-line a-thick" d="M74 68c0 48 72 48 72 0M110 104v18M90 124h40" /><path className="a-line" d="M56 50v24M44 58v8M164 50v24M176 58v8" /><circle className="a-pop" cx="122" cy="38" r="5" /></>,
  timer: <><circle className="a-soft" cx="110" cy="72" r="58" /><circle className="a-card" cx="110" cy="76" r="44" /><path className="a-pop" d="M110 76V32a44 44 0 0 1 42 31Z" /><path className="a-line a-thick" d="M110 76V50M110 76l18 12" /><path className="a-fill" d="M100 14h20v12h-20z" /></>,
  chart: <><circle className="a-soft" cx="110" cy="70" r="58" /><path className="a-card" d="M50 32h120v90H50z" /><path className="a-soft" d="M66 86h16v24H66z" /><path className="a-fill" d="M92 68h16v42H92zm26-18h16v60h-16z" /><path className="a-pop" d="M144 40h16v70h-16z" /><path className="a-line" d="m66 70 34-22 26-8 28-20" /></>,
  lost: <><circle className="a-soft" cx="110" cy="70" r="58" /><circle className="a-card" cx="102" cy="66" r="34" /><path className="a-line a-thick" d="m126 92 30 28" /><path className="a-line a-thick" d="M92 56c0-14 22-14 22 0 0 9-11 8-11 18" /><circle className="a-pop" cx="103" cy="86" r="4" /></>,
};

export function Art({ name, className = "art" }: { name: string; className?: string }) {
  return <svg className={className} viewBox="0 0 220 140" aria-hidden="true" focusable="false">{scenes[name] ?? scenes.journey}</svg>;
}

// A small landscape per destination: one recognisable motif over layered hills.
const motifs: Record<string, ReactNode> = {
  CA: <path className="a-pop" d="m160 40 6 12 8-4-3 20 11-10 3 7 12-2-5 13 6 4-18 14 2 8-18-3v16h-6V99l-18 3 2-8-18-14 6-4-5-13 12 2 3-7 11 10-3-20 8 4Z" transform="translate(-6 -8) scale(.95)" />,
  DE: <path className="a-card" d="M130 110V60h8V44l12-16 12 16v16h8v50Zm52 0V76h26v34Z" />,
  GB: <path className="a-card" d="M146 110V38l10-18 10 18v72Zm-34 0V74h28v36Zm60 0V68h28v42Z" />,
  SE: <path className="a-card" d="M122 110V70l18-20 18 20v40Zm40 0V62l18-20 18 20v48Z" />,
  FI: <path className="a-fill" d="m134 110 16-48 16 48Zm28 0 20-64 20 64ZM112 110l12-34 12 34Z" />,
  IT: <path className="a-card" d="M124 110c0-60 88-60 88 0h-14c0-18-16-18-16 0h-14c0-18-16-18-16 0h-14Zm36-58h16V34l-8-12-8 12Z" />,
  JP: <><path className="a-card" d="M122 56h88v8h-88Zm10 16h68v7h-68Z" /><path className="a-pop" d="M138 64h9v46h-9Zm47 0h9v46h-9Z" /></>,
  KR: <path className="a-card" d="M118 62c30 0 38-20 48-28 10 8 18 28 48 28-8 8-22 8-26 8v40h-12V82h-20v28h-12V70c-4 0-18 0-26-8Z" />,
  AU: <path className="a-card" d="M120 110c4-44 24-52 34-52-4 12-2 34 0 52Zm34 0c4-58 26-68 38-68-6 18-4 46-2 68Zm36 0c2-30 14-38 24-38-4 10-3 24-2 38Z" />,
  NL: <><path className="a-card" d="m156 110 8-52h16l8 52Z" /><path className="a-line a-thick" d="m148 34 48 48M196 34l-48 48" /></>,
  FR: <path className="a-card" d="M148 110c14-22 18-46 20-84h8c2 38 6 62 20 84h-14c-4-16-16-16-20 0Z" />,
  CH: <><path className="a-fill" d="m108 110 48-76 48 76Z" /><path className="a-card" d="m156 34-16 25 10-4 8 8 6-8 8 4Z" /></>,
  AT: <><path className="a-fill" d="m112 110 40-66 40 66Zm54 0 28-44 28 44Z" /><path className="a-card" d="m152 44-12 20 12-6 12 6Z" /></>,
  BE: <path className="a-card" d="M130 110V62h12V46h8V30h16v16h8v16h12v48Zm58 0V78h22v32Z" />,
  AE: <path className="a-card" d="M158 110V54l8-40 8 40v56Zm-28 0V72h20v38Zm52 0V66h20v44Z" />,
  SA: <><path className="a-card" d="M130 110V80c0-30 52-30 52 0v30Zm62 0V40l6-12 6 12v70Z" /><circle className="a-pop" cx="156" cy="48" r="6" /></>,
};

export function CountryArt({ code }: { code: string }) {
  const tone = (code.charCodeAt(0) * 7 + code.charCodeAt(1)) % 6;
  return <svg className="country-art" data-hue={tone} viewBox="0 0 240 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <path className="a-sky" d="M0 0h240v130H0z" /><circle className="a-sun" cx="52" cy="42" r="18" />
    <path className="a-soft" d="M0 96c40-34 78-30 118-8s84 8 122-24v66H0Z" />
    {motifs[code] ?? <path className="a-card" d="M128 110V76h20v34Zm24 0V54h24v56Zm28 0V70h22v40Z" />}
    <path className="a-fill" d="M0 116c50-20 96-8 130-2s74 2 110-12v28H0Z" />
  </svg>;
}
