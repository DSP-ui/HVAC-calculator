// ==========================================
// GLOBALNI NAČIN UNOSA DIMENZIJA
// ==========================================

let unosUnutarnjihDimenzija = true;
const sviKalkulatori = [];

function postaviNacinDimenzija() {
  const btnInternal = document.getElementById("dim-mode-internal");
  const btnExternal = document.getElementById("dim-mode-external");
  if (!btnInternal || !btnExternal) return;

  try {
    const spremljeno = localStorage.getItem("hvac_calc_dim_mode");
    if (spremljeno === "external") {
      unosUnutarnjihDimenzija = false;
    } else if (spremljeno === "internal") {
      unosUnutarnjihDimenzija = true;
    }
  } catch (e) {}

  function osvjeziGumbe() {
    btnInternal.classList.toggle("is-active", unosUnutarnjihDimenzija);
    btnInternal.setAttribute("aria-pressed", String(unosUnutarnjihDimenzija));

    btnExternal.classList.toggle("is-active", !unosUnutarnjihDimenzija);
    btnExternal.setAttribute("aria-pressed", String(!unosUnutarnjihDimenzija));
  }

  function postaviNacin(unutarnje) {
    if (unosUnutarnjihDimenzija === unutarnje) return;
    unosUnutarnjihDimenzija = unutarnje;
    try {
      localStorage.setItem("hvac_calc_dim_mode", unutarnje ? "internal" : "external");
    } catch (e) {}
    osvjeziGumbe();
    sviKalkulatori.forEach((fn) => fn());
  }

  btnInternal.addEventListener("click", () => postaviNacin(true));
  btnExternal.addEventListener("click", () => postaviNacin(false));

  osvjeziGumbe();
}

function prikaziRezultate(prefix, povLima, povVanjska, masa) {
  document.getElementById(`${prefix}-lim`).textContent = `${formatBroj(povLima, 3)} m²`;
  document.getElementById(`${prefix}-pov`).textContent = `${formatBroj(povVanjska, 3)} m²`;
  document.getElementById(`${prefix}-mas`).textContent = `${formatBroj(masa, 3)} kg`;
}

// ==========================================
// OPĆE POMOĆNE FUNKCIJE
// ==========================================

function citajBroj(id) {
  const el = document.getElementById(id);
  const tekst = el.value.trim().replace(",", ".");
  if (tekst === "") {
    throw new Error("Sva polja moraju biti ispunjena ispravnim brojem.");
  }
  const vrijednost = Number(tekst);
  if (!Number.isFinite(vrijednost)) {
    throw new Error("Neispravna brojčana vrijednost.");
  }
  return vrijednost;
}

function formatBroj(broj, decimale = 3) {
  const fiksno = broj.toFixed(decimale);
  const dijelovi = fiksno.split(".");
  const cijeli = dijelovi[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dijelovi.length > 1 ? `${cijeli},${dijelovi[1]}` : cijeli;
}

function fmtDim(v) {
  return Number(v.toPrecision(12)).toString();
}

function prikaziGresku(id, poruka) {
  const el = document.getElementById(id);
  el.textContent = poruka;
  el.style.display = "block";
}

function sakrijGresku(id) {
  const el = document.getElementById(id);
  el.textContent = "";
  el.style.display = "none";
}

function simpson(f, a, b, n = 2000) {
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  let suma = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    suma += (i % 2 ? 4 : 2) * f(x);
  }
  return (suma * h) / 3;
}

// ==========================================
// POMOĆNE FUNKCIJE ZA CANVAS CRTEŽ
// ==========================================

function pripremiCanvas(id) {
  const canvas = document.getElementById(id);
  const w = Number(canvas.getAttribute("width"));
  const h = Number(canvas.getAttribute("height"));
  const dpr = Math.max(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.aspectRatio = `${w} / ${h}`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function ocistiCanvas(ctx, w, h) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
}

function linija(ctx, x1, y1, x2, y2, boja = "#555555", debljina = 1, crtica = []) {
  ctx.save();
  ctx.strokeStyle = boja;
  ctx.lineWidth = debljina;
  ctx.lineCap = "round";
  ctx.setLineDash(crtica);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function pravokutnik(ctx, x1, y1, x2, y2, boja = "red", debljina = 2) {
  ctx.save();
  ctx.strokeStyle = boja;
  ctx.lineWidth = debljina;
  ctx.lineJoin = "miter";
  ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
  ctx.restore();
}

function kruznica(ctx, cx, cy, r, boja = "red", debljina = 2, ispuna = null) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  if (ispuna) {
    ctx.fillStyle = ispuna;
    ctx.fill();
  }
  if (boja && debljina > 0) {
    ctx.strokeStyle = boja;
    ctx.lineWidth = debljina;
    ctx.stroke();
  }
  ctx.restore();
}

function poligon(ctx, tocke, boja = "red", debljina = 2) {
  ctx.save();
  ctx.strokeStyle = boja;
  ctx.lineWidth = debljina;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(tocke[0][0], tocke[0][1]);
  for (let i = 1; i < tocke.length; i++) {
    ctx.lineTo(tocke[i][0], tocke[i][1]);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function vrhStrelice(ctx, odX, odY, doX, doY, boja, duljina = 8, sirina = 3) {
  const kut = Math.atan2(doY - odY, doX - odX);
  ctx.save();
  ctx.fillStyle = boja;
  ctx.beginPath();
  ctx.moveTo(doX, doY);
  ctx.lineTo(
    doX - duljina * Math.cos(kut) + sirina * Math.sin(kut),
    doY - duljina * Math.sin(kut) - sirina * Math.cos(kut)
  );
  ctx.lineTo(
    doX - duljina * Math.cos(kut) - sirina * Math.sin(kut),
    doY - duljina * Math.sin(kut) + sirina * Math.cos(kut)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function strelica(ctx, x1, y1, x2, y2, boja = "#555555", debljina = 1, obostrana = true) {
  linija(ctx, x1, y1, x2, y2, boja, debljina);
  vrhStrelice(ctx, x1, y1, x2, y2, boja);
  if (obostrana) {
    vrhStrelice(ctx, x2, y2, x1, y1, boja);
  }
}

function tekst(ctx, x, y, sadrzaj, boja = "#555555", font = "bold 11px Arial", kutDeg = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (kutDeg !== 0) {
    ctx.rotate((-kutDeg * Math.PI) / 180);
  }
  ctx.fillStyle = boja;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sadrzaj, 0, 0);
  ctx.restore();
}

function crtajKoordinatniSustav(ctx, cx, cy, naslov, opis1, opis2 = null) {
  const siva = "#555555";
  const osX = 34;
  const osY = 30;

  tekst(ctx, cx, cy - (opis2 ? 65 : 54), naslov, siva, "bold 10px Arial");

  strelica(ctx, cx, cy, cx, cy - osY, siva, 2, false);
  linija(ctx, cx, cy, cx, cy + osY - 2, "#888888", 1, [3, 3]);
  tekst(ctx, cx, cy - osY - 11, "+ez", siva, "bold 10px Arial");
  tekst(ctx, cx, cy + osY + 9, "-ez", "#777777", "10px Arial");

  strelica(ctx, cx, cy, cx + osX, cy, siva, 2, false);
  linija(ctx, cx, cy, cx - osX, cy, "#888888", 1, [3, 3]);
  tekst(ctx, cx + osX + 15, cy, "+ey", siva, "bold 10px Arial");
  tekst(ctx, cx - osX - 15, cy, "-ey", "#777777", "10px Arial");

  kruznica(ctx, cx, cy, 3, "red", 1, "red");

  if (opis2) {
    tekst(ctx, cx, cy + 62, opis1, siva, "10px Arial");
    tekst(ctx, cx, cy + 77, opis2, siva, "10px Arial");
  } else {
    tekst(ctx, cx, cy + 56, opis1, siva, "10px Arial");
  }
}

function crtajSlikuUOkvir(ctx, img, x, y, maxW, maxH) {
  const omjer = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const w = img.naturalWidth * omjer;
  const h = img.naturalHeight * omjer;
  const dx = x + (maxW - w) / 2;
  const dy = y + (maxH - h) / 2;
  ctx.drawImage(img, dx, dy, w, h);
}

// ==========================================
// 1. PRAVOKUTNI RAVNI KANAL
// ==========================================

const k1 = pripremiCanvas("k1-canvas");

function crtajKanal(W, H, L) {
  const { ctx, w, h } = k1;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const x1p = 48, y1p = 105, x2p = 280, y2p = 255;
  const cy = (y1p + y2p) / 2;

  linija(ctx, x1p - 14, cy, x2p + 14, cy, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x1p, y1p, x2p, y2p, crvena, 3);

  const x1b = 350, y1b = 105, x2b = 430, y2b = 255;
  const cxB = (x1b + x2b) / 2;

  linija(ctx, x1b - 10, cy, x2b + 10, cy, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxB, y1b - 10, cxB, y2b + 10, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x1b, y1b, x2b, y2b, crvena, 3);

  const ykl = 295;
  linija(ctx, x1p, y2p, x1p, ykl + 8, siva, 1);
  linija(ctx, x2p, y2p, x2p, ykl + 8, siva, 1);
  strelica(ctx, x1p, ykl, x2p, ykl, siva, 1, true);
  tekst(ctx, (x1p + x2p) / 2, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 11px Arial");

  const ykw = 295;
  linija(ctx, x1b, y2b, x1b, ykw + 8, siva, 1);
  linija(ctx, x2b, y2b, x2b, ykw + 8, siva, 1);
  strelica(ctx, x1b, ykw, x2b, ykw, siva, 1, true);
  tekst(ctx, cxB, ykw - 13, `W = ${fmtDim(W)}`, siva, "bold 11px Arial");

  const xkh = 480;
  linija(ctx, x2b, y1b, xkh + 8, y1b, siva, 1);
  linija(ctx, x2b, y2b, xkh + 8, y2b, siva, 1);
  strelica(ctx, xkh, y1b, xkh, y2b, siva, 1, true);
  tekst(ctx, xkh - 12, cy, `H = ${fmtDim(H)}`, siva, "bold 11px Arial", 90);
}

function izracunajKanal() {
  try {
    const W = citajBroj("k1-W");
    const H = citajBroj("k1-H");
    const L = citajBroj("k1-L");
    const deb = citajBroj("k1-deb");
    const gus = citajBroj("k1-gus");

    if (Math.min(W, H, L, deb, gus) <= 0) {
      throw new Error("Sve vrijednosti moraju biti veće od nule.");
    }

    const pov = (d) => (2 * ((W + d) + (H + d)) * L) / 1_000_000;

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k1", povLima, povVanjska, masa);
    sakrijGresku("k1-err");
    crtajKanal(W, H, L);
  } catch (err) {
    prikaziGresku("k1-err", err.message);
  }
}

// ==========================================
// 2. KOLJENO PRAVOKUTNOG KANALA
// ==========================================

const k2 = pripremiCanvas("k2-canvas");

function crtajKoljeno(A, B, W, H, R, kut) {
  const { ctx, w, h } = k2;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const cx = 225;
  const cy = 260;
  const rVanjski = 172;
  const rUnutarnji = 38;
  const rSrednji = (rVanjski + rUnutarnji) / 2;

  ctx.save();
  ctx.strokeStyle = crvena;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, rVanjski, -Math.PI / 2, Math.PI, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rUnutarnji, -Math.PI / 2, Math.PI, true);
  ctx.stroke();

  ctx.strokeStyle = osBoja;
  ctx.lineWidth = 1;
  ctx.setLineDash([10, 4, 2, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, rSrednji, -Math.PI / 2, Math.PI, true);
  ctx.stroke();
  ctx.restore();

  strelica(ctx, cx, cy, cx - rUnutarnji * 0.707, cy - rUnutarnji * 0.707, siva, 1, false);
  tekst(ctx, cx + 28, cy - 10, `R = ${fmtDim(R)}`, siva, "bold 10px Arial");
  tekst(ctx, cx - 138, cy - 138, `${fmtDim(kut)}°`, siva, "bold 11px Arial");

  const xAvan = cx - rVanjski;
  const xAunu = cx - rUnutarnji;
  const xAsre = (xAvan + xAunu) / 2;
  const yAdno = cy + 65;
  linija(ctx, xAvan, cy, xAvan, yAdno, crvena, 3);
  linija(ctx, xAunu, cy, xAunu, yAdno, crvena, 3);
  linija(ctx, xAvan, yAdno, xAunu, yAdno, crvena, 3);
  linija(ctx, xAvan, cy, xAunu, cy, crvena, 1);
  linija(ctx, xAsre, cy, xAsre, yAdno + 8, osBoja, 1, [10, 4, 2, 4]);

  const xPoc = cx;
  const xKraj = cx + 68;
  const yBsre = cy - rSrednji;
  linija(ctx, xPoc, cy - rVanjski, xKraj, cy - rVanjski, crvena, 3);
  linija(ctx, xPoc, cy - rUnutarnji, xKraj, cy - rUnutarnji, crvena, 3);
  linija(ctx, xKraj, cy - rVanjski, xKraj, cy - rUnutarnji, crvena, 3);
  linija(ctx, xPoc, cy - rVanjski, xPoc, cy - rUnutarnji, crvena, 1);
  linija(ctx, xPoc, yBsre, xKraj + 8, yBsre, osBoja, 1, [10, 4, 2, 4]);

  linija(ctx, xAvan, cy, 20, cy, siva, 1);
  linija(ctx, xAvan, yAdno, 20, yAdno, siva, 1);
  strelica(ctx, 26, cy, 26, yAdno, siva, 1, true);
  tekst(ctx, 14, (cy + yAdno) / 2, `A = ${fmtDim(A)}`, siva, "bold 10px Arial", 90);

  linija(ctx, xPoc, cy - rVanjski, xPoc, 48, siva, 1);
  linija(ctx, xKraj, cy - rVanjski, xKraj, 48, siva, 1);
  strelica(ctx, xPoc, 56, xKraj, 56, siva, 1, true);
  tekst(ctx, (xPoc + xKraj) / 2, 43, `B = ${fmtDim(B)}`, siva, "bold 10px Arial");

  linija(ctx, xAvan, yAdno, xAvan, 372, siva, 1);
  linija(ctx, xAunu, yAdno, xAunu, 372, siva, 1);
  strelica(ctx, xAvan, 364, xAunu, 364, siva, 1, true);
  tekst(ctx, xAsre, 351, `W = ${fmtDim(W)}`, siva, "bold 10px Arial");

  const xr1 = 365;
  const xr2 = 445;
  const cxSide = (xr1 + xr2) / 2;

  linija(ctx, cxSide, cy - rVanjski - 8, cxSide, yAdno + 8, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, xr1 - 8, yBsre, xr2 + 8, yBsre, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, xr1, cy - rVanjski, xr2, yAdno, crvena, 3);
  linija(ctx, xr1, cy - rUnutarnji, xr2, cy - rUnutarnji, crvena, 2, [10, 6]);
  linija(ctx, xr1, cy, xr2, cy, crvena, 1);

  linija(ctx, xr1, yAdno, xr1, 372, siva, 1);
  linija(ctx, xr2, yAdno, xr2, 372, siva, 1);
  strelica(ctx, xr1, 364, xr2, 364, siva, 1, true);
  tekst(ctx, cxSide, 351, `H = ${fmtDim(H)}`, siva, "bold 10px Arial");
}

function izracunajKoljeno() {
  try {
    const A = citajBroj("k2-A");
    const B = citajBroj("k2-B");
    const W = citajBroj("k2-W");
    const H = citajBroj("k2-H");
    const R = citajBroj("k2-R");
    const kut = citajBroj("k2-kut");
    const deb = citajBroj("k2-deb");
    const gus = citajBroj("k2-gus");

    if (A < 0 || B < 0) {
      throw new Error("Ravni dijelovi A i B ne mogu biti negativni.");
    }
    if (Math.min(W, H, R, deb, gus) <= 0) {
      throw new Error("W, H, R, debljina i gustoća moraju biti veći od nule.");
    }
    if (kut < 0 || kut > 180) {
      throw new Error("Kut koljena mora biti između 0 i 180 stupnjeva.");
    }

    const R_srednji = R + W / 2;
    const duljina_luka = (Math.PI * R_srednji * kut) / 180;
    const duljina = A + B + duljina_luka;
    const pov = (d) => (2 * ((W + d) + (H + d)) * duljina) / 1_000_000;

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k2", povLima, povVanjska, masa);
    sakrijGresku("k2-err");
    crtajKoljeno(A, B, W, H, R, kut);
  } catch (err) {
    prikaziGresku("k2-err", err.message);
  }
}

// ==========================================
// 3. PRAVOKUTNI PRIJELAZ
// ==========================================

const k3 = pripremiCanvas("k3-canvas");

function crtajPravPrijelaz(A1, B1, A2, B2, L, L1, L2) {
  const { ctx, w, h } = k3;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const x0 = 65, x1 = 105, x2 = 275, x3 = 315;
  const cyTop = 175, cyBot = 365;
  const B1h = 34, B2h = 74, A1h = 38, A2h = 78;

  const yb1t = cyTop - B1h, yb1b = cyTop + B1h;
  const yb2t = cyTop - B2h, yb2b = cyTop + B2h;

  linija(ctx, x0 - 12, cyTop, x3 + 12, cyTop, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x0, yb1t, x1, yb1b, crvena, 3);
  linija(ctx, x1, yb1t, x2, yb2t, crvena, 3);
  linija(ctx, x1, yb1b, x2, yb2b, crvena, 3);
  pravokutnik(ctx, x2, yb2t, x3, yb2b, crvena, 3);

  const ykl = 65;
  [[x0, yb1t], [x1, yb1t], [x2, yb2t], [x3, yb2t]].forEach(([tx, tyRef]) => {
    linija(ctx, tx, tyRef - 3, tx, ykl - 8, siva, 1);
  });
  strelica(ctx, x0, ykl, x1, ykl, siva, 1, true);
  tekst(ctx, (x0 + x1) / 2, ykl - 13, `L1 = ${fmtDim(L1)}`, siva, "bold 10px Arial");

  strelica(ctx, x1, ykl, x2, ykl, siva, 1, true);
  tekst(ctx, (x1 + x2) / 2, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  strelica(ctx, x2, ykl, x3, ykl, siva, 1, true);
  tekst(ctx, (x2 + x3) / 2, ykl - 13, `L2 = ${fmtDim(L2)}`, siva, "bold 10px Arial");

  const xkb1 = 35;
  linija(ctx, x0, yb1t, xkb1 - 8, yb1t, siva, 1);
  linija(ctx, x0, yb1b, xkb1 - 8, yb1b, siva, 1);
  strelica(ctx, xkb1, yb1t, xkb1, yb1b, siva, 1, true);
  tekst(ctx, xkb1 - 12, cyTop, `B1 = ${fmtDim(B1)}`, siva, "bold 10px Arial", 90);

  const xkb2 = 348;
  linija(ctx, x3, yb2t, xkb2 + 8, yb2t, siva, 1);
  linija(ctx, x3, yb2b, xkb2 + 8, yb2b, siva, 1);
  strelica(ctx, xkb2, yb2t, xkb2, yb2b, siva, 1, true);
  tekst(ctx, xkb2 - 12, cyTop, `B2 = ${fmtDim(B2)}`, siva, "bold 10px Arial", 90);

  const ya1t = cyBot - A1h, ya1b = cyBot + A1h;
  const ya2t = cyBot - A2h, ya2b = cyBot + A2h;

  linija(ctx, x0 - 12, cyBot, x3 + 12, cyBot, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x0, ya1t, x1, ya1b, crvena, 3);
  linija(ctx, x1, ya1t, x2, ya2t, crvena, 3);
  linija(ctx, x1, ya1b, x2, ya2b, crvena, 3);
  pravokutnik(ctx, x2, ya2t, x3, ya2b, crvena, 3);

  const xka1 = 35;
  linija(ctx, x0, ya1t, xka1 - 8, ya1t, siva, 1);
  linija(ctx, x0, ya1b, xka1 - 8, ya1b, siva, 1);
  strelica(ctx, xka1, ya1t, xka1, ya1b, siva, 1, true);
  tekst(ctx, xka1 - 12, cyBot, `A1 = ${fmtDim(A1)}`, siva, "bold 10px Arial", 90);

  const xka2 = 348;
  linija(ctx, x3, ya2t, xka2 + 8, ya2t, siva, 1);
  linija(ctx, x3, ya2b, xka2 + 8, ya2b, siva, 1);
  strelica(ctx, xka2, ya2t, xka2, ya2b, siva, 1, true);
  tekst(ctx, xka2 - 12, cyBot, `A2 = ${fmtDim(A2)}`, siva, "bold 10px Arial", 90);

  const cxEnd = 515;
  linija(ctx, cxEnd - A2h - 10, cyTop, cxEnd + A2h + 10, cyTop, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxEnd, cyTop - B2h - 10, cxEnd, cyTop + B2h + 10, osBoja, 1, [10, 4, 2, 4]);

  const rx21 = cxEnd - A2h, ry21 = cyTop - B2h, rx22 = cxEnd + A2h, ry22 = cyTop + B2h;
  const rx11 = cxEnd - A1h, ry11 = cyTop - B1h, rx12 = cxEnd + A1h, ry12 = cyTop + B1h;

  pravokutnik(ctx, rx21, ry21, rx22, ry22, crvena, 3);
  pravokutnik(ctx, rx11, ry11, rx12, ry12, crvena, 3);
  linija(ctx, rx11, ry11, rx21, ry21, crvena, 2);
  linija(ctx, rx12, ry11, rx22, ry21, crvena, 2);
  linija(ctx, rx12, ry12, rx22, ry22, crvena, 2);
  linija(ctx, rx11, ry12, rx21, ry22, crvena, 2);

  crtajKoordinatniSustav(
    ctx,
    cxEnd,
    cyBot,
    "POMAK IZLAZA A2 x B2",
    "ey = pomak po širini (A)",
    "ez = pomak po visini (B)"
  );
}

function izracunajPravPrijelaz() {
  try {
    const A1 = citajBroj("k3-A1");
    const B1 = citajBroj("k3-B1");
    const A2 = citajBroj("k3-A2");
    const B2 = citajBroj("k3-B2");
    const L = citajBroj("k3-L");
    const L1 = citajBroj("k3-L1");
    const L2 = citajBroj("k3-L2");
    const ey = citajBroj("k3-ey");
    const ez = citajBroj("k3-ez");
    const deb = citajBroj("k3-deb");
    const gus = citajBroj("k3-gus");

    if (Math.min(A1, B1, A2, B2, L, deb, gus) <= 0) {
      throw new Error("A1, B1, A2, B2, L, debljina i gustoća moraju biti veći od nule.");
    }
    if (L1 < 0 || L2 < 0) {
      throw new Error("L1 i L2 ne mogu biti negativni.");
    }

    const dA = (A2 - A1) / 2;
    const dB = (B2 - B1) / 2;

    const hGore = Math.sqrt(L * L + (dB + ez) ** 2);
    const hDolje = Math.sqrt(L * L + (dB - ez) ** 2);
    const hDesno = Math.sqrt(L * L + (dA + ey) ** 2);
    const hLijevo = Math.sqrt(L * L + (dA - ey) ** 2);

    const pov = (d) => {
      const a1 = A1 + d, b1 = B1 + d, a2 = A2 + d, b2 = B2 + d;
      const plohaGD = ((a1 + a2) / 2) * (hGore + hDolje);
      const plohaLD = ((b1 + b2) / 2) * (hDesno + hLijevo);
      const nastavak1 = 2 * (a1 + b1) * L1;
      const nastavak2 = 2 * (a2 + b2) * L2;
      return (plohaGD + plohaLD + nastavak1 + nastavak2) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k3", povLima, povVanjska, masa);
    sakrijGresku("k3-err");
    crtajPravPrijelaz(A1, B1, A2, B2, L, L1, L2);
  } catch (err) {
    prikaziGresku("k3-err", err.message);
  }
}

// ==========================================
// 4. KRUŽNI RAVNI KANAL
// ==========================================

const k4 = pripremiCanvas("k4-canvas");

function crtajKruzniKanal(D, L) {
  const { ctx, w, h } = k4;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const cy = 180;
  const rPx = 65;
  const x1p = 48, x2p = 280;
  const y1p = cy - rPx, y2p = cy + rPx;

  linija(ctx, x1p - 14, cy, x2p + 14, cy, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x1p, y1p, x2p, y2p, crvena, 3);

  const ykl = 290;
  linija(ctx, x1p, y2p, x1p, ykl + 8, siva, 1);
  linija(ctx, x2p, y2p, x2p, ykl + 8, siva, 1);
  strelica(ctx, x1p, ykl, x2p, ykl, siva, 1, true);
  tekst(ctx, (x1p + x2p) / 2, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 11px Arial");

  const cxEnd = 405;
  linija(ctx, cxEnd - rPx - 10, cy, cxEnd + rPx + 10, cy, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxEnd, cy - rPx - 10, cxEnd, cy + rPx + 10, osBoja, 1, [10, 4, 2, 4]);
  kruznica(ctx, cxEnd, cy, rPx, crvena, 3);

  const xkd = 505;
  linija(ctx, cxEnd, y1p, xkd + 8, y1p, siva, 1);
  linija(ctx, cxEnd, y2p, xkd + 8, y2p, siva, 1);
  strelica(ctx, xkd, y1p, xkd, y2p, siva, 1, true);
  tekst(ctx, xkd - 12, cy, `D = ${fmtDim(D)}`, siva, "bold 11px Arial", 90);
}

function izracunajKruzniKanal() {
  try {
    const D = citajBroj("k4-D");
    const L = citajBroj("k4-L");
    const deb = citajBroj("k4-deb");
    const gus = citajBroj("k4-gus");

    if (Math.min(D, L, deb, gus) <= 0) {
      throw new Error("Sve vrijednosti moraju biti veće od nule.");
    }

    const pov = (d) => (Math.PI * (D + d) * L) / 1_000_000;

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k4", povLima, povVanjska, masa);
    sakrijGresku("k4-err");
    crtajKruzniKanal(D, L);
  } catch (err) {
    prikaziGresku("k4-err", err.message);
  }
}

// ==========================================
// 5. KOLJENO KRUŽNOG KANALA
// ==========================================

const k5 = pripremiCanvas("k5-canvas");

function crtajKruznoKoljeno(A, B, D, R, kut) {
  const { ctx, w, h } = k5;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const cx = 205;
  const cy = 245;
  const rVanjski = 150;
  const rUnutarnji = 85;
  const rSrednji = (rVanjski + rUnutarnji) / 2;
  const rCijev = (rVanjski - rUnutarnji) / 2;

  ctx.save();
  ctx.strokeStyle = crvena;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, rVanjski, -Math.PI / 2, Math.PI, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rUnutarnji, -Math.PI / 2, Math.PI, true);
  ctx.stroke();

  ctx.strokeStyle = osBoja;
  ctx.lineWidth = 1;
  ctx.setLineDash([10, 4, 2, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, rSrednji, -Math.PI / 2, Math.PI, true);
  ctx.stroke();
  ctx.restore();

  strelica(ctx, cx, cy, cx - rUnutarnji * 0.707, cy - rUnutarnji * 0.707, siva, 1, false);
  tekst(ctx, cx + 24, cy - 30, `R = ${fmtDim(R)}`, siva, "bold 10px Arial");
  tekst(ctx, cx - 122, cy - 122, `${fmtDim(kut)}°`, siva, "bold 11px Arial");

  const xAvan = cx - rVanjski;
  const xAunu = cx - rUnutarnji;
  const xAsre = (xAvan + xAunu) / 2;
  const yAdno = cy + 75;

  linija(ctx, xAvan, cy, xAvan, yAdno, crvena, 3);
  linija(ctx, xAunu, cy, xAunu, yAdno, crvena, 3);
  linija(ctx, xAvan, yAdno, xAunu, yAdno, crvena, 3);
  linija(ctx, xAvan, cy, xAunu, cy, crvena, 1);
  linija(ctx, xAsre, cy, xAsre, yAdno + 8, osBoja, 1, [10, 4, 2, 4]);

  const xPoc = cx;
  const xKraj = cx + 75;
  const yBsre = cy - rSrednji;

  linija(ctx, xPoc, cy - rVanjski, xKraj, cy - rVanjski, crvena, 3);
  linija(ctx, xPoc, cy - rUnutarnji, xKraj, cy - rUnutarnji, crvena, 3);
  linija(ctx, xKraj, cy - rVanjski, xKraj, cy - rUnutarnji, crvena, 3);
  linija(ctx, xPoc, cy - rVanjski, xPoc, cy - rUnutarnji, crvena, 1);
  linija(ctx, xPoc, yBsre, xKraj + 8, yBsre, osBoja, 1, [10, 4, 2, 4]);

  linija(ctx, xAvan, cy, 20, cy, siva, 1);
  linija(ctx, xAvan, yAdno, 20, yAdno, siva, 1);
  strelica(ctx, 26, cy, 26, yAdno, siva, 1, true);
  tekst(ctx, 14, (cy + yAdno) / 2, `A = ${fmtDim(A)}`, siva, "bold 10px Arial", 90);

  linija(ctx, xPoc, cy - rVanjski, xPoc, 52, siva, 1);
  linija(ctx, xKraj, cy - rVanjski, xKraj, 52, siva, 1);
  strelica(ctx, xPoc, 60, xKraj, 60, siva, 1, true);
  tekst(ctx, (xPoc + xKraj) / 2, 47, `B = ${fmtDim(B)}`, siva, "bold 10px Arial");

  linija(ctx, xAvan, yAdno, xAvan, 368, siva, 1);
  linija(ctx, xAunu, yAdno, xAunu, 368, siva, 1);
  strelica(ctx, xAvan, 360, xAunu, 360, siva, 1, true);
  tekst(ctx, xAsre, 347, `D = ${fmtDim(D)}`, siva, "bold 10px Arial");

  const cxSide = 405;
  const xL = cxSide - rCijev;
  const xR = cxSide + rCijev;

  linija(ctx, cxSide, cy - rVanjski - 8, cxSide, yAdno + 8, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, xL - 8, yBsre, xR + 8, yBsre, osBoja, 1, [10, 4, 2, 4]);

  linija(ctx, xL, yBsre, xL, yAdno, crvena, 3);
  linija(ctx, xR, yBsre, xR, yAdno, crvena, 3);
  linija(ctx, xL, yAdno, xR, yAdno, crvena, 3);
  linija(ctx, xL, cy, xR, cy, crvena, 1);
  kruznica(ctx, cxSide, yBsre, rCijev, crvena, 3);

  linija(ctx, xL, yAdno, xL, 368, siva, 1);
  linija(ctx, xR, yAdno, xR, 368, siva, 1);
  strelica(ctx, xL, 360, xR, 360, siva, 1, true);
  tekst(ctx, cxSide, 347, `D = ${fmtDim(D)}`, siva, "bold 10px Arial");
}

function izracunajKruznoKoljeno() {
  try {
    const A = citajBroj("k5-A");
    const B = citajBroj("k5-B");
    const D = citajBroj("k5-D");
    const R = citajBroj("k5-R");
    const kut = citajBroj("k5-kut");
    const deb = citajBroj("k5-deb");
    const gus = citajBroj("k5-gus");

    if (A < 0 || B < 0) {
      throw new Error("Ravni dijelovi A i B ne mogu biti negativni.");
    }
    if (Math.min(D, R, deb, gus) <= 0) {
      throw new Error("D, R, debljina i gustoća moraju biti veći od nule.");
    }
    if (kut < 0 || kut > 180) {
      throw new Error("Kut koljena mora biti između 0 i 180 stupnjeva.");
    }

    const R_srednji = R + D / 2;
    const duljina_luka = (Math.PI * R_srednji * kut) / 180;
    const duljina = A + B + duljina_luka;
    const pov = (d) => (Math.PI * (D + d) * duljina) / 1_000_000;

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k5", povLima, povVanjska, masa);
    sakrijGresku("k5-err");
    crtajKruznoKoljeno(A, B, D, R, kut);
  } catch (err) {
    prikaziGresku("k5-err", err.message);
  }
}

// ==========================================
// 6. KRUŽNI PRIJELAZ
// ==========================================

const k6 = pripremiCanvas("k6-canvas");

function crtajKruzniPrijelaz(D1, D2, L, L1, L2) {
  const { ctx, w, h } = k6;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const cy = 250;
  const x0 = 65, x1 = 105, x2 = 275, x3 = 315;
  const r1 = 36, r2 = 78;

  const y1t = cy - r1, y1b = cy + r1;
  const y2t = cy - r2, y2b = cy + r2;

  linija(ctx, x0 - 14, cy, x3 + 14, cy, osBoja, 1, [10, 4, 2, 4]);

  pravokutnik(ctx, x0, y1t, x1, y1b, crvena, 3);
  linija(ctx, x1, y1t, x2, y2t, crvena, 3);
  linija(ctx, x1, y1b, x2, y2b, crvena, 3);
  pravokutnik(ctx, x2, y2t, x3, y2b, crvena, 3);

  const ykl = 132;
  [[x0, y1t], [x1, y1t], [x2, y2t], [x3, y2t]].forEach(([tx, tyRef]) => {
    linija(ctx, tx, tyRef - 3, tx, ykl - 8, siva, 1);
  });
  strelica(ctx, x0, ykl, x1, ykl, siva, 1, true);
  tekst(ctx, (x0 + x1) / 2, ykl - 13, `L1 = ${fmtDim(L1)}`, siva, "bold 10px Arial");

  strelica(ctx, x1, ykl, x2, ykl, siva, 1, true);
  tekst(ctx, (x1 + x2) / 2, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  strelica(ctx, x2, ykl, x3, ykl, siva, 1, true);
  tekst(ctx, (x2 + x3) / 2, ykl - 13, `L2 = ${fmtDim(L2)}`, siva, "bold 10px Arial");

  const xkd1 = 35;
  linija(ctx, x0, y1t, xkd1 - 8, y1t, siva, 1);
  linija(ctx, x0, y1b, xkd1 - 8, y1b, siva, 1);
  strelica(ctx, xkd1, y1t, xkd1, y1b, siva, 1, true);
  tekst(ctx, xkd1 - 12, cy, `D1 = ${fmtDim(D1)}`, siva, "bold 10px Arial", 90);

  const xkd2 = 348;
  linija(ctx, x3, y2t, xkd2 + 8, y2t, siva, 1);
  linija(ctx, x3, y2b, xkd2 + 8, y2b, siva, 1);
  strelica(ctx, xkd2, y2t, xkd2, y2b, siva, 1, true);
  tekst(ctx, xkd2 - 12, cy, `D2 = ${fmtDim(D2)}`, siva, "bold 10px Arial", 90);

  const cxEnd = 495;
  linija(ctx, cxEnd - r2 - 10, cy, cxEnd + r2 + 10, cy, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxEnd, cy - r2 - 10, cxEnd, cy + r2 + 10, osBoja, 1, [10, 4, 2, 4]);
  kruznica(ctx, cxEnd, cy, r2, crvena, 3);
  kruznica(ctx, cxEnd, cy, r1, crvena, 3);

  crtajKoordinatniSustav(ctx, cxEnd, 72, "POMAK KRUŽNICE D2", "ey: horizontalno  |  ez: vertikalno");
}

function izracunajKruzniPrijelaz() {
  try {
    const D1 = citajBroj("k6-D1");
    const D2 = citajBroj("k6-D2");
    const L = citajBroj("k6-L");
    const L1 = citajBroj("k6-L1");
    const L2 = citajBroj("k6-L2");
    const ey = citajBroj("k6-ey");
    const ez = citajBroj("k6-ez");
    const deb = citajBroj("k6-deb");
    const gus = citajBroj("k6-gus");

    if (Math.min(D1, D2, L, deb, gus) <= 0) {
      throw new Error("D1, D2, L, debljina i gustoća moraju biti veći od nule.");
    }
    if (L1 < 0 || L2 < 0) {
      throw new Error("L1 i L2 ne mogu biti negativni.");
    }

    const dR = (D2 - D1) / 2;
    const integralOs = simpson((theta) => {
      const q = dR + ey * Math.cos(theta) + ez * Math.sin(theta);
      return Math.sqrt(L * L + q * q);
    }, 0, 2 * Math.PI);

    const pov = (d) => {
      const d1 = D1 + d;
      const d2 = D2 + d;
      const r1 = d1 / 2;
      const r2 = d2 / 2;
      const prijelaz_mm2 = ((r1 + r2) / 2) * integralOs;
      return (prijelaz_mm2 + Math.PI * d1 * L1 + Math.PI * d2 * L2) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k6", povLima, povVanjska, masa);
    sakrijGresku("k6-err");
    crtajKruzniPrijelaz(D1, D2, L, L1, L2);
  } catch (err) {
    prikaziGresku("k6-err", err.message);
  }
}

// ==========================================
// 7. PRAVOKUTNO-KRUŽNI PRIJELAZ
// ==========================================

const k7 = pripremiCanvas("k7-canvas");

const slika7L = new Image();
slika7L.src = "images/pravokutno-kruzni-prijelaz_L.png";
slika7L.onload = () => izracunajPravKruzniPrijelaz();

const slika7R = new Image();
slika7R.src = "images/pravokutno-kruzni-prijelaz_R.png";
slika7R.onload = () => izracunajPravKruzniPrijelaz();

function vanjskeTangente(rogovi, cx, cy, R) {
  const rezultat = [];
  for (let i = 0; i < rogovi.length; i++) {
    const [px, py] = rogovi[i];
    const vx = px - cx;
    const vy = py - cy;
    const d = Math.sqrt(vx * vx + vy * vy);
    if (d <= R + 1e-6) continue;

    const alpha = Math.atan2(vy, vx);
    const beta = Math.acos(Math.min(1, Math.max(-1, R / d)));
    const ostali = rogovi.filter((_, idx) => idx !== i).concat([[cx, cy]]);

    for (const kut of [alpha + beta, alpha - beta]) {
      const tx = cx + R * Math.cos(kut);
      const ty = cy + R * Math.sin(kut);
      const ux = tx - px;
      const uy = ty - py;

      let poz = false;
      let neg = false;
      for (const [ox, oy] of ostali) {
        const kroz = ux * (oy - py) - uy * (ox - px);
        if (kroz > 1e-6) poz = true;
        else if (kroz < -1e-6) neg = true;
      }
      if (!(poz && neg)) {
        rezultat.push([px, py, tx, ty]);
      }
    }
  }
  return rezultat;
}

function odsijeciIzvanKruznice(x1, y1, x2, y2, cx, cy, R) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const fx = x1 - cx;
  const fy = y1 - cy;

  const a = dx * dx + dy * dy;
  if (a < 1e-12) return [];

  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * a * c;

  if (disc <= 0) return [[x1, y1, x2, y2]];

  const sd = Math.sqrt(disc);
  const t1 = (-b - sd) / (2 * a);
  const t2 = (-b + sd) / (2 * a);

  const dijelovi = [];
  if (t1 > 0) {
    const tKraj = Math.min(1, t1);
    if (tKraj > 1e-6) {
      dijelovi.push([x1, y1, x1 + tKraj * dx, y1 + tKraj * dy]);
    }
  }
  if (t2 < 1) {
    const tPoc = Math.max(0, t2);
    if (1 - tPoc > 1e-6) {
      dijelovi.push([x1 + tPoc * dx, y1 + tPoc * dy, x2, y2]);
    }
  }
  return dijelovi;
}

function vanjskeTangenteElipsa(rogovi, ue, ve, ax, ay, bx, by) {
  const det = ax * by - bx * ay;
  const rezultat = [];

  for (let i = 0; i < rogovi.length; i++) {
    const [px, py] = rogovi[i];
    const dx = px - ue;
    const dy = py - ve;
    const pxU = (by * dx - bx * dy) / det;
    const pyU = (-ay * dx + ax * dy) / det;
    const d = Math.sqrt(pxU * pxU + pyU * pyU);
    if (d <= 1 + 1e-6) continue;

    const alpha = Math.atan2(pyU, pxU);
    const beta = Math.acos(Math.min(1, Math.max(-1, 1 / d)));
    const ostali = rogovi.filter((_, idx) => idx !== i).concat([[ue, ve]]);

    for (const theta of [alpha + beta, alpha - beta]) {
      const tx = ue + ax * Math.cos(theta) + bx * Math.sin(theta);
      const ty = ve + ay * Math.cos(theta) + by * Math.sin(theta);
      const ux = tx - px;
      const uy = ty - py;

      let poz = false;
      let neg = false;
      for (const [ox, oy] of ostali) {
        const kroz = ux * (oy - py) - uy * (ox - px);
        if (kroz > 1e-6) poz = true;
        else if (kroz < -1e-6) neg = true;
      }
      if (!(poz && neg)) {
        rezultat.push([px, py, tx, ty]);
      }
    }
  }
  return rezultat;
}

function crtajIzometrijuKrugSprijeda(ctx, cx, cy) {
  const skala = 0.8;
  const Ai = 100 * skala;
  const Bi = 58 * skala;
  const Ri = 42 * skala;
  const Li = 85 * skala;
  const c30 = Math.cos((30 * Math.PI) / 180);
  const s30 = Math.sin((30 * Math.PI) / 180);

  const proj = (x, y, z) => [cx - x * c30 + y * c30, cy + x * s30 + y * s30 - z];

  const tl = proj(-Li / 2, -Ai / 2, Bi / 2);
  const tr = proj(-Li / 2, Ai / 2, Bi / 2);
  const br = proj(-Li / 2, Ai / 2, -Bi / 2);
  const bl = proj(-Li / 2, -Ai / 2, -Bi / 2);

  linija(ctx, tl[0], tl[1], tr[0], tr[1], "red", 2);
  linija(ctx, tr[0], tr[1], br[0], br[1], "red", 2);

  const [ue, ve] = proj(Li / 2, 0, 0);
  const ax = Ri * c30, ay = Ri * s30;
  const bx = 0, by = -Ri;

  for (const [x1, y1, x2, y2] of vanjskeTangenteElipsa([tl, tr, br, bl], ue, ve, ax, ay, bx, by)) {
    linija(ctx, x1, y1, x2, y2, "red", 2);
  }

  const tocke = [];
  for (let k = 0; k < 180; k++) {
    const th = (2 * Math.PI * k) / 180;
    tocke.push([
      ue + ax * Math.cos(th) + bx * Math.sin(th),
      ve + ay * Math.cos(th) + by * Math.sin(th),
    ]);
  }
  poligon(ctx, tocke, "red", 2);
}

function crtajIzometrijuPravokutnikSprijeda(ctx, cx, cy) {
  const skala = 0.8;
  const Ai = 100 * skala;
  const Bi = 58 * skala;
  const Ri = 42 * skala;
  const Li = 85 * skala;
  const c30 = Math.cos((30 * Math.PI) / 180);
  const s30 = Math.sin((30 * Math.PI) / 180);

  const proj = (x, y, z) => [cx - x * c30 + y * c30, cy + x * s30 + y * s30 - z];

  const tl = proj(Li / 2, -Ai / 2, Bi / 2);
  const tr = proj(Li / 2, Ai / 2, Bi / 2);
  const br = proj(Li / 2, Ai / 2, -Bi / 2);
  const bl = proj(Li / 2, -Ai / 2, -Bi / 2);

  const [ue, ve] = proj(-Li / 2, 0, 0);
  const ax = Ri * c30, ay = Ri * s30;
  const bx = 0, by = -Ri;

  const rogovi = [tl, tr, br, bl];
  const ostaliSvi = rogovi.concat([[ue, ve]]);
  const koraka = 360;

  for (let k = 0; k < koraka; k++) {
    const th1 = (2 * Math.PI * k) / koraka;
    const th2 = (2 * Math.PI * (k + 1)) / koraka;
    const thm = 0.5 * (th1 + th2);

    const mx = ue + ax * Math.cos(thm) + bx * Math.sin(thm);
    const my = ve + ay * Math.cos(thm) + by * Math.sin(thm);
    const tx = -ax * Math.sin(thm) + bx * Math.cos(thm);
    const ty = -ay * Math.sin(thm) + by * Math.cos(thm);

    let poz = false;
    let neg = false;
    for (const [ox, oy] of ostaliSvi) {
      const kroz = tx * (oy - my) - ty * (ox - mx);
      if (kroz > 1e-6) poz = true;
      else if (kroz < -1e-6) neg = true;
    }

    if (!(poz && neg)) {
      linija(
        ctx,
        ue + ax * Math.cos(th1) + bx * Math.sin(th1),
        ve + ay * Math.cos(th1) + by * Math.sin(th1),
        ue + ax * Math.cos(th2) + bx * Math.sin(th2),
        ve + ay * Math.cos(th2) + by * Math.sin(th2),
        "red",
        2
      );
    }
  }

  for (const [x1, y1, x2, y2] of vanjskeTangenteElipsa(rogovi, ue, ve, ax, ay, bx, by)) {
    linija(ctx, x1, y1, x2, y2, "red", 2);
  }

  poligon(ctx, rogovi, "red", 2);
}

function crtajPravKruzniPrijelaz(A, B, D, L, L1, L2) {
  const { ctx, w, h } = k7;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#444444";
  const osBoja = "#888888";

  const Apx = 102, Bpx = 148, Dpx = 130, Rpx = Dpx / 2;
  const L1px = 45, Lpx = 135, L2px = 45;
  const cyTop = 240, cyBot = 455;
  const cxTl = 115, x0 = 245, x1 = x0 + L1px, x2 = x1 + Lpx, x3 = x2 + L2px, cxTr = 605;

  crtajKoordinatniSustav(ctx, cxTl, 76, "POMAK KRUŽNICE D", "ey: širina (A)  |  ez: visina (B)");

  linija(ctx, cxTl - Rpx - 10, cyTop, cxTl + Rpx + 10, cyTop, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxTl, cyTop - Bpx / 2 - 10, cxTl, cyTop + Bpx / 2 + 10, osBoja, 1, [10, 4, 2, 4]);

  kruznica(ctx, cxTl, cyTop, Rpx, crvena, 2);

  const rx1 = cxTl - Apx / 2, rx2 = cxTl + Apx / 2;
  const ry1 = cyTop - Bpx / 2, ry2 = cyTop + Bpx / 2;
  const rubovi1 = [
    [rx1, ry1, rx2, ry1],
    [rx2, ry1, rx2, ry2],
    [rx2, ry2, rx1, ry2],
    [rx1, ry2, rx1, ry1],
  ];
  for (const [ex1, ey1, ex2, ey2] of rubovi1) {
    for (const [sx1, sy1, sx2, sy2] of odsijeciIzvanKruznice(ex1, ey1, ex2, ey2, cxTl, cyTop, Rpx)) {
      linija(ctx, sx1, sy1, sx2, sy2, crvena, 2);
    }
  }

  const rogovi1 = [[rx1, ry1], [rx2, ry1], [rx2, ry2], [rx1, ry2]];
  for (const [tx1, ty1, tx2, ty2] of vanjskeTangente(rogovi1, cxTl, cyTop, Rpx)) {
    linija(ctx, tx1, ty1, tx2, ty2, crvena, 2);
  }

  const kutD = (32 * Math.PI) / 180;
  const dxd = Rpx * Math.cos(kutD);
  const dyd = Rpx * Math.sin(kutD);
  strelica(ctx, cxTl - dxd, cyTop - dyd, cxTl + dxd, cyTop + dyd, siva, 1, true);

  const tekstD = `D = ${fmtDim(D)}`;
  ctx.save();
  ctx.font = "bold 10px Arial";
  const sirinaD = ctx.measureText(tekstD).width;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cxTl - sirinaD / 2 - 4, cyTop - 8, sirinaD + 8, 16);
  ctx.restore();
  tekst(ctx, cxTl, cyTop, tekstD, siva, "bold 10px Arial");

  const ybTop = cyTop - Bpx / 2, ybBot = cyTop + Bpx / 2;
  const ydTop = cyTop - Rpx, ydBot = cyTop + Rpx;

  linija(ctx, x0 - 12, cyTop, x3 + 12, cyTop, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x0, ybTop, x1, ybBot, crvena, 2);
  linija(ctx, x1, ybTop, x2, ydTop, crvena, 2);
  linija(ctx, x1, ybBot, x2, ydBot, crvena, 2);
  pravokutnik(ctx, x2, ydTop, x3, ydBot, crvena, 2);

  const yKotaL = ybTop - 30;
  [[x0, ybTop], [x1, ybTop], [x2, ydTop], [x3, ydTop]].forEach(([tx, tyRef]) => {
    linija(ctx, tx, tyRef - 3, tx, yKotaL - 6, siva, 1);
  });
  strelica(ctx, x0, yKotaL, x1, yKotaL, siva, 1, true);
  tekst(ctx, (x0 + x1) / 2, yKotaL - 11, `L1 = ${fmtDim(L1)}`, siva, "bold 10px Arial");

  strelica(ctx, x1, yKotaL, x2, yKotaL, siva, 1, true);
  tekst(ctx, (x1 + x2) / 2, yKotaL - 11, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  strelica(ctx, x2, yKotaL, x3, yKotaL, siva, 1, true);
  tekst(ctx, (x2 + x3) / 2, yKotaL - 11, `L2 = ${fmtDim(L2)}`, siva, "bold 10px Arial");

  const xkb = x0 - 24;
  linija(ctx, x0 - 3, ybTop, xkb - 6, ybTop, siva, 1);
  linija(ctx, x0 - 3, ybBot, xkb - 6, ybBot, siva, 1);
  strelica(ctx, xkb, ybTop, xkb, ybBot, siva, 1, true);
  tekst(ctx, xkb - 11, cyTop, `B = ${fmtDim(B)}`, siva, "bold 10px Arial", 90);

  const xkd = x3 + 28;
  linija(ctx, x3 + 3, ydTop, xkd + 6, ydTop, siva, 1);
  linija(ctx, x3 + 3, ydBot, xkd + 6, ydBot, siva, 1);
  strelica(ctx, xkd, ydTop, xkd, ydBot, siva, 1, true);
  tekst(ctx, xkd - 11, cyTop, `D = ${fmtDim(D)}`, siva, "bold 10px Arial", 90);

  const rx31 = cxTr - Apx / 2, rx32 = cxTr + Apx / 2;
  const ry31 = cyTop - Bpx / 2, ry32 = cyTop + Bpx / 2;

  linija(ctx, cxTr - Rpx - 10, cyTop, cxTr + Rpx + 10, cyTop, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxTr, cyTop - Bpx / 2 - 10, cxTr, cyTop + Bpx / 2 + 10, osBoja, 1, [10, 4, 2, 4]);

  for (let k = 0; k < 360; k++) {
    const a1 = (k * Math.PI) / 180;
    const a2 = ((k + 1) * Math.PI) / 180;
    const amid = 0.5 * (a1 + a2);
    const mx = cxTr + Rpx * Math.cos(amid);
    const my = cyTop + Rpx * Math.sin(amid);
    if (!(mx >= rx31 && mx <= rx32 && my >= ry31 && my <= ry32)) {
      linija(
        ctx,
        cxTr + Rpx * Math.cos(a1),
        cyTop + Rpx * Math.sin(a1),
        cxTr + Rpx * Math.cos(a2),
        cyTop + Rpx * Math.sin(a2),
        crvena,
        2
      );
    }
  }

  const rogovi3 = [[rx31, ry31], [rx32, ry31], [rx32, ry32], [rx31, ry32]];
  for (const [tx1, ty1, tx2, ty2] of vanjskeTangente(rogovi3, cxTr, cyTop, Rpx)) {
    linija(ctx, tx1, ty1, tx2, ty2, crvena, 2);
  }
  pravokutnik(ctx, rx31, ry31, rx32, ry32, crvena, 2);

  const yKotaA = ry31 - 30;
  linija(ctx, rx31, ry31 - 3, rx31, yKotaA - 6, siva, 1);
  linija(ctx, rx32, ry31 - 3, rx32, yKotaA - 6, siva, 1);
  strelica(ctx, rx31, yKotaA, rx32, yKotaA, siva, 1, true);
  tekst(ctx, cxTr, yKotaA - 11, `A = ${fmtDim(A)}`, siva, "bold 10px Arial");

  const xkb2 = cxTr + Rpx + 28;
  linija(ctx, rx32 + 3, ry31, xkb2 + 6, ry31, siva, 1);
  linija(ctx, rx32 + 3, ry32, xkb2 + 6, ry32, siva, 1);
  strelica(ctx, xkb2, ry31, xkb2, ry32, siva, 1, true);
  tekst(ctx, xkb2 - 11, cyTop, `B = ${fmtDim(B)}`, siva, "bold 10px Arial", 90);

  const yaTop = cyBot - Apx / 2, yaBot = cyBot + Apx / 2;
  const yd2Top = cyBot - Rpx, yd2Bot = cyBot + Rpx;

  linija(ctx, x0 - 12, cyBot, x3 + 12, cyBot, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, x0, yaTop, x1, yaBot, crvena, 2);
  linija(ctx, x1, yaTop, x2, yd2Top, crvena, 2);
  linija(ctx, x1, yaBot, x2, yd2Bot, crvena, 2);
  pravokutnik(ctx, x2, yd2Top, x3, yd2Bot, crvena, 2);

  const xka2 = x0 - 24;
  linija(ctx, x0 - 3, yaTop, xka2 - 6, yaTop, siva, 1);
  linija(ctx, x0 - 3, yaBot, xka2 - 6, yaBot, siva, 1);
  strelica(ctx, xka2, yaTop, xka2, yaBot, siva, 1, true);
  tekst(ctx, xka2 - 11, cyBot, `A = ${fmtDim(A)}`, siva, "bold 10px Arial", 90);

  if (slika7L.complete && slika7L.naturalWidth > 0) {
    crtajSlikuUOkvir(ctx, slika7L, 22, 355, 176, 190);
  } else {
    crtajIzometrijuKrugSprijeda(ctx, cxTl - 3, cyBot);
  }

  if (slika7R.complete && slika7R.naturalWidth > 0) {
    crtajSlikuUOkvir(ctx, slika7R, 510, 355, 190, 190);
  } else {
    crtajIzometrijuPravokutnikSprijeda(ctx, cxTr + 7, cyBot);
  }
}

function izracunajPravKruzniPrijelaz() {
  try {
    const A = citajBroj("k7-A");
    const B = citajBroj("k7-B");
    const D = citajBroj("k7-D");
    const L = citajBroj("k7-L");
    const L1 = citajBroj("k7-L1");
    const L2 = citajBroj("k7-L2");
    const ey = citajBroj("k7-ey");
    const ez = citajBroj("k7-ez");
    const deb = citajBroj("k7-deb");
    const gus = citajBroj("k7-gus");

    if (Math.min(A, B, D, L, deb, gus) <= 0) {
      throw new Error("A, B, D, L, debljina i gustoća moraju biti veći od nule.");
    }
    if (L1 < 0 || L2 < 0) {
      throw new Error("L1 i L2 ne mogu biti negativni.");
    }

    const dijelovi = [
      [1, 1, 0, Math.PI / 2],
      [-1, 1, Math.PI / 2, Math.PI],
      [-1, -1, Math.PI, (3 * Math.PI) / 2],
      [1, -1, (3 * Math.PI) / 2, 2 * Math.PI],
    ];

    const pov = (d) => {
      const a = A + d;
      const b = B + d;
      const dEff = D + d;
      const r = dEff / 2;

      const ravne =
        (a / 2) * Math.sqrt(L * L + (r - b / 2 + ez) ** 2) +
        (a / 2) * Math.sqrt(L * L + (r - b / 2 - ez) ** 2) +
        (b / 2) * Math.sqrt(L * L + (r - a / 2 + ey) ** 2) +
        (b / 2) * Math.sqrt(L * L + (r - a / 2 - ey) ** 2);

      let zakrivljene = 0;
      for (const [s, t, k1, k2] of dijelovi) {
        zakrivljene += simpson((theta) => {
          const q = r + (ey - (s * a) / 2) * Math.cos(theta) + (ez - (t * b) / 2) * Math.sin(theta);
          return (dEff / 4) * Math.sqrt(L * L + q * q);
        }, k1, k2);
      }

      const nastavci = 2 * (a + b) * L1 + Math.PI * dEff * L2;
      return (ravne + zakrivljene + nastavci) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k7", povLima, povVanjska, masa);
    sakrijGresku("k7-err");
    crtajPravKruzniPrijelaz(A, B, D, L, L1, L2);
  } catch (err) {
    prikaziGresku("k7-err", err.message);
  }
}

// ==========================================
// 8. S-KOMAD / ETAGE (OFFSET)
// ==========================================

const k8 = pripremiCanvas("k8-canvas");

function crtajSKomad(W, H, L, E, L1, L2) {
  const { ctx, w, h } = k8;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const x0 = 65, x1 = 110, x2 = 290, x3 = 335;
  const Lpx = x2 - x1;
  const Epx = 76;
  const Hhalf = 30;

  const yIn = 265;
  const yOut = yIn - Epx;
  const yInT = yIn - Hhalf, yInB = yIn + Hhalf;
  const yOutT = yOut - Hhalf, yOutB = yOut + Hhalf;

  const alpha = 2 * Math.atan2(Epx, Lpx);
  const rSr = (Lpx * Lpx + Epx * Epx) / (4 * Epx);
  const rIn = rSr - Hhalf;
  const rOut = rSr + Hhalf;

  const cx1 = x1, cy1 = yIn - rSr;
  const cx2 = x2, cy2 = yOut + rSr;

  pravokutnik(ctx, x0, yInT, x1, yInB, crvena, 3);
  linija(ctx, x0 - 12, yIn, x1, yIn, osBoja, 1, [10, 4, 2, 4]);

  pravokutnik(ctx, x2, yOutT, x3, yOutB, crvena, 3);
  linija(ctx, x2, yOut, x3 + 12, yOut, osBoja, 1, [10, 4, 2, 4]);

  ctx.save();
  ctx.strokeStyle = osBoja;
  ctx.lineWidth = 1;
  ctx.setLineDash([10, 4, 2, 4]);
  ctx.beginPath();
  ctx.arc(cx1, cy1, rSr, Math.PI / 2, Math.PI / 2 - alpha, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx2, cy2, rSr, -Math.PI / 2 - alpha, -Math.PI / 2, false);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = crvena;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx1, cy1, rIn, Math.PI / 2, Math.PI / 2 - alpha, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx1, cy1, rOut, Math.PI / 2, Math.PI / 2 - alpha, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx2, cy2, rOut, -Math.PI / 2 - alpha, -Math.PI / 2, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx2, cy2, rIn, -Math.PI / 2 - alpha, -Math.PI / 2, false);
  ctx.stroke();
  ctx.restore();

  const ykl = 108;
  [[x0, yInT], [x1, yInT], [x2, yOutT], [x3, yOutT]].forEach(([tx, tyRef]) => {
    linija(ctx, tx, tyRef - 3, tx, ykl - 8, siva, 1);
  });
  strelica(ctx, x0, ykl, x1, ykl, siva, 1, true);
  tekst(ctx, (x0 + x1) / 2, ykl - 13, `L1 = ${fmtDim(L1)}`, siva, "bold 10px Arial");

  strelica(ctx, x1, ykl, x2, ykl, siva, 1, true);
  tekst(ctx, (x1 + x2) / 2, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  strelica(ctx, x2, ykl, x3, ykl, siva, 1, true);
  tekst(ctx, (x2 + x3) / 2, ykl - 13, `L2 = ${fmtDim(L2)}`, siva, "bold 10px Arial");

  const xkhL = 35;
  linija(ctx, x0, yInT, xkhL - 8, yInT, siva, 1);
  linija(ctx, x0, yInB, xkhL - 8, yInB, siva, 1);
  strelica(ctx, xkhL, yInT, xkhL, yInB, siva, 1, true);
  tekst(ctx, xkhL - 12, yIn, `H = ${fmtDim(H)}`, siva, "bold 10px Arial", 90);

  const xke = 370;
  linija(ctx, x3 + 12, yIn, xke + 8, yIn, osBoja, 1, [4, 4]);
  linija(ctx, x3 + 12, yOut, xke + 8, yOut, siva, 1);
  strelica(ctx, xke, yOut, xke, yIn, siva, 1, true);
  tekst(ctx, xke - 12, (yOut + yIn) / 2, `E = ${fmtDim(E)}`, siva, "bold 10px Arial", 90);

  const xs1 = 468, xs2 = 522;
  const xsMid = (xs1 + xs2) / 2;
  linija(ctx, xsMid, yOutT - 10, xsMid, yInB + 10, osBoja, 1, [10, 4, 2, 4]);

  pravokutnik(ctx, xs1, yInT, xs2, yInB, crvena, 3);
  linija(ctx, xs1, yOutT, xs1, yInT, crvena, 3);
  linija(ctx, xs2, yOutT, xs2, yInT, crvena, 3);
  linija(ctx, xs1, yOutT, xs2, yOutT, crvena, 3);
  linija(ctx, xs1, yOutB, xs2, yOutB, crvena, 2, [10, 6]);

  const ykw = 335;
  linija(ctx, xs1, yInB, xs1, ykw + 8, siva, 1);
  linija(ctx, xs2, yInB, xs2, ykw + 8, siva, 1);
  strelica(ctx, xs1, ykw, xs2, ykw, siva, 1, true);
  tekst(ctx, xsMid, ykw - 13, `W = ${fmtDim(W)}`, siva, "bold 10px Arial");
}

function izracunajSKomad() {
  try {
    const W = citajBroj("k8-W");
    const H = citajBroj("k8-H");
    const L = citajBroj("k8-L");
    const E = citajBroj("k8-E");
    const L1 = citajBroj("k8-L1");
    const L2 = citajBroj("k8-L2");
    const deb = citajBroj("k8-deb");
    const gus = citajBroj("k8-gus");

    if (Math.min(W, H, L, deb, gus) <= 0) {
      throw new Error("W, H, L, debljina i gustoća moraju biti veći od nule.");
    }
    if (L1 < 0 || L2 < 0) {
      throw new Error("L1 i L2 ne mogu biti negativni.");
    }

    const e = Math.abs(E);
    let duljinaS = L;
    if (e > 0) {
      const alpha = 2 * Math.atan(e / L);
      const rSr = (L * L + e * e) / (4 * e);
      duljinaS = 2 * rSr * alpha;
    }

    const ukupnaDuljina = L1 + duljinaS + L2;
    const pov = (d) => (2 * ((W + d) + (H + d)) * ukupnaDuljina) / 1_000_000;

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k8", povLima, povVanjska, masa);
    sakrijGresku("k8-err");
    crtajSKomad(W, H, L, E, L1, L2);
  } catch (err) {
    prikaziGresku("k8-err", err.message);
  }
}

// ==========================================
// 9. KRUŽNI T-KOMAD
// ==========================================

const k9 = pripremiCanvas("k9-canvas");

function crtajKruzniTKomad(D1, L, D2, B, kut) {
  const { ctx, w, h } = k9;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const x1 = 65, x2 = 315;
  const xMid = (x1 + x2) / 2;
  const cy = 275;
  const r1 = 68;
  const r2 = 44;

  const y1t = cy - r1, y1b = cy + r1;
  const yBranchTop = 115;
  const xBL = xMid - r2, xBR = xMid + r2;

  linija(ctx, x1 - 14, cy, x2 + 14, cy, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, x1, y1t, x1, y1b, crvena, 3);
  linija(ctx, x2, y1t, x2, y1b, crvena, 3);
  linija(ctx, x1, y1b, x2, y1b, crvena, 3);
  linija(ctx, x1, y1t, xBL, y1t, crvena, 3);
  linija(ctx, xBR, y1t, x2, y1t, crvena, 3);

  linija(ctx, xBL, yBranchTop, xBL, y1t, crvena, 3);
  linija(ctx, xBR, yBranchTop, xBR, y1t, crvena, 3);
  linija(ctx, xBL, yBranchTop, xBR, yBranchTop, crvena, 3);
  linija(ctx, xMid, yBranchTop - 12, xMid, y1b + 8, osBoja, 1, [10, 4, 2, 4]);

  ctx.save();
  ctx.strokeStyle = crvena;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const t = -1 + (2 * i) / 40;
    const px = xMid + t * r2;
    const py = cy - Math.sqrt(r1 * r1 - r2 * r2 + (t * r2) * (t * r2));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  tekst(ctx, xBL - 18, y1t - 18, `${fmtDim(kut)}°`, siva, "bold 10px Arial");

  const xkd1 = 35;
  linija(ctx, x1, y1t, xkd1 - 8, y1t, siva, 1);
  linija(ctx, x1, y1b, xkd1 - 8, y1b, siva, 1);
  strelica(ctx, xkd1, y1t, xkd1, y1b, siva, 1, true);
  tekst(ctx, xkd1 - 12, cy, `D1 = ${fmtDim(D1)}`, siva, "bold 10px Arial", 90);

  const ykl = 378;
  linija(ctx, x1, y1b, x1, ykl + 8, siva, 1);
  linija(ctx, x2, y1b, x2, ykl + 8, siva, 1);
  strelica(ctx, x1, ykl, x2, ykl, siva, 1, true);
  tekst(ctx, xMid, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  const ykd2 = 82;
  linija(ctx, xBL, yBranchTop, xBL, ykd2 - 8, siva, 1);
  linija(ctx, xBR, yBranchTop, xBR, ykd2 - 8, siva, 1);
  strelica(ctx, xBL, ykd2, xBR, ykd2, siva, 1, true);
  tekst(ctx, xMid, ykd2 - 13, `D2 = ${fmtDim(D2)}`, siva, "bold 10px Arial");

  const xkb = 345;
  linija(ctx, xBR, yBranchTop, xkb + 8, yBranchTop, siva, 1);
  linija(ctx, x2 + 14, cy, xkb + 8, cy, osBoja, 1, [4, 4]);
  strelica(ctx, xkb, yBranchTop, xkb, cy, siva, 1, true);
  tekst(ctx, xkb - 12, (yBranchTop + cy) / 2, `B = ${fmtDim(B)}`, siva, "bold 10px Arial", 90);

  const cxEnd = 470;
  const yInt = cy - Math.sqrt(r1 * r1 - r2 * r2);

  linija(ctx, cxEnd - r1 - 10, cy, cxEnd + r1 + 10, cy, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxEnd, yBranchTop - 10, cxEnd, y1b + 10, osBoja, 1, [10, 4, 2, 4]);

  kruznica(ctx, cxEnd, cy, r1, crvena, 3);

  const xb1 = cxEnd - r2, xb2 = cxEnd + r2;
  linija(ctx, xb1, yBranchTop, xb2, yBranchTop, crvena, 3);
  linija(ctx, xb1, yBranchTop, xb1, yInt, crvena, 3);
  linija(ctx, xb2, yBranchTop, xb2, yInt, crvena, 3);
}

function izracunajKruzniTKomad() {
  try {
    const D1 = citajBroj("k9-D1");
    const L = citajBroj("k9-L");
    const D2 = citajBroj("k9-D2");
    const B = citajBroj("k9-B");
    const kut = citajBroj("k9-kut");
    const deb = citajBroj("k9-deb");
    const gus = citajBroj("k9-gus");

    if (Math.min(D1, L, D2, B, deb, gus) <= 0) {
      throw new Error("D1, L, D2, B, debljina i gustoća moraju biti veći od nule.");
    }
    if (D2 > D1) {
      throw new Error("Promjer odvojka D2 ne može biti veći od promjera glavne cijevi D1.");
    }
    if (kut < 15 || kut > 90) {
      throw new Error("Kut odvojka mora biti između 15 i 90 stupnjeva.");
    }

    const alpha = (kut * Math.PI) / 180;
    const sinA = Math.sin(alpha);
    const cosA = Math.cos(alpha);

    const maxPomak = unosUnutarnjihDimenzija ? 2 * deb : 0;
    const R1Max = (D1 + maxPomak) / 2;
    const R2Max = (D2 + maxPomak) / 2;

    const sMax = (R1Max + R2Max * cosA) / sinA;
    if (B <= sMax) {
      throw new Error("Visina odvojka B mora biti veća od priključne duljine na glavnoj cijevi.");
    }

    const xHoleSpan = (2 * R2Max) / sinA;
    if (L < xHoleSpan) {
      throw new Error("Duljina glavne cijevi L je premala za zadani odvojak i kut.");
    }

    const pov = (d) => {
      const d1 = D1 + d;
      const d2 = D2 + d;
      const r1 = d1 / 2;
      const r2 = d2 / 2;

      let odvojakIzrez = 0;
      let otvor = 0;

      if (Math.abs(r1 - r2) < 1e-9) {
        odvojakIzrez = (4 * r1 * r1) / sinA;
        otvor = (4 * r1 * r1) / sinA;
      } else {
        odvojakIzrez =
          (r2 / sinA) *
          simpson((th) => Math.sqrt(r1 * r1 - r2 * r2 * Math.cos(th) ** 2), 0, 2 * Math.PI);
        otvor =
          ((r1 * r2 * r2) / sinA) *
          simpson(
            (th) => (Math.sin(th) ** 2) / Math.sqrt(r1 * r1 - r2 * r2 * Math.cos(th) ** 2),
            0,
            2 * Math.PI
          );
      }

      const povGlavna = Math.PI * d1 * L - otvor;
      const povOdvojak = Math.PI * d2 * B - odvojakIzrez;
      return (povGlavna + povOdvojak) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k9", povLima, povVanjska, masa);
    sakrijGresku("k9-err");
    crtajKruzniTKomad(D1, L, D2, B, kut);
  } catch (err) {
    prikaziGresku("k9-err", err.message);
  }
}

// ==========================================
// 10. PRAVOKUTNI T-KOMAD
// ==========================================

const k10 = pripremiCanvas("k10-canvas");

function crtajPravokutniTKomad(W1, H1, L, W2, H2, B, kut) {
  const { ctx, w, h } = k10;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const x1 = 65, x2 = 315;
  const xMid = (x1 + x2) / 2;
  const yTop = 225, yBot = 345;
  const cyMain = (yTop + yBot) / 2;
  const yBranchTop = 105;
  const xBL = xMid - 40, xBR = xMid + 40;

  linija(ctx, x1 - 14, cyMain, x2 + 14, cyMain, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, xMid, yBranchTop - 12, xMid, yBot + 8, osBoja, 1, [10, 4, 2, 4]);

  linija(ctx, x1, yTop, xBL, yTop, crvena, 3);
  linija(ctx, xBR, yTop, x2, yTop, crvena, 3);
  linija(ctx, x1, yTop, x1, yBot, crvena, 3);
  linija(ctx, x2, yTop, x2, yBot, crvena, 3);
  linija(ctx, x1, yBot, x2, yBot, crvena, 3);

  linija(ctx, xBL, yBranchTop, xBL, yTop, crvena, 3);
  linija(ctx, xBR, yBranchTop, xBR, yTop, crvena, 3);
  linija(ctx, xBL, yBranchTop, xBR, yBranchTop, crvena, 3);
  linija(ctx, xBL, yTop, xBR, yTop, crvena, 1);

  tekst(ctx, xBL - 18, yTop - 18, `${fmtDim(kut)}°`, siva, "bold 10px Arial");

  const xkw1 = 35;
  linija(ctx, x1, yTop, xkw1 - 8, yTop, siva, 1);
  linija(ctx, x1, yBot, xkw1 - 8, yBot, siva, 1);
  strelica(ctx, xkw1, yTop, xkw1, yBot, siva, 1, true);
  tekst(ctx, xkw1 - 12, cyMain, `H1 = ${fmtDim(H1)}`, siva, "bold 10px Arial", 90);

  const ykl = 380;
  linija(ctx, x1, yBot, x1, ykl + 8, siva, 1);
  linija(ctx, x2, yBot, x2, ykl + 8, siva, 1);
  strelica(ctx, x1, ykl, x2, ykl, siva, 1, true);
  tekst(ctx, xMid, ykl - 13, `L = ${fmtDim(L)}`, siva, "bold 10px Arial");

  const ykw2 = 72;
  linija(ctx, xBL, yBranchTop, xBL, ykw2 - 8, siva, 1);
  linija(ctx, xBR, yBranchTop, xBR, ykw2 - 8, siva, 1);
  strelica(ctx, xBL, ykw2, xBR, ykw2, siva, 1, true);
  tekst(ctx, xMid, ykw2 - 13, `H2 = ${fmtDim(H2)}`, siva, "bold 10px Arial");

  const xkb = 262;
  linija(ctx, xBR, yBranchTop, xkb + 8, yBranchTop, siva, 1);
  linija(ctx, xBR, yTop, xkb + 8, yTop, siva, 1);
  strelica(ctx, xkb, yBranchTop, xkb, yTop, siva, 1, true);
  tekst(ctx, xkb - 12, (yBranchTop + yTop) / 2, `B = ${fmtDim(B)}`, siva, "bold 10px Arial", 90);

  const xr1 = 400, xr2 = 530;
  const cxR = (xr1 + xr2) / 2;
  const xb1 = cxR - 45, xb2 = cxR + 45;

  linija(ctx, xr1 - 12, cyMain, xr2 + 12, cyMain, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, cxR, yBranchTop - 12, cxR, yBot + 8, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, xr1, yTop, xr2, yBot, crvena, 3);

  linija(ctx, xb1, yBranchTop, xb1, yTop, crvena, 3);
  linija(ctx, xb2, yBranchTop, xb2, yTop, crvena, 3);
  linija(ctx, xb1, yBranchTop, xb2, yBranchTop, crvena, 3);

  linija(ctx, xr1, yBot, xr1, ykl + 8, siva, 1);
  linija(ctx, xr2, yBot, xr2, ykl + 8, siva, 1);
  strelica(ctx, xr1, ykl, xr2, ykl, siva, 1, true);
  tekst(ctx, cxR, ykl - 13, `W1 = ${fmtDim(W1)}`, siva, "bold 10px Arial");

  linija(ctx, xb1, yBranchTop, xb1, ykw2 - 8, siva, 1);
  linija(ctx, xb2, yBranchTop, xb2, ykw2 - 8, siva, 1);
  strelica(ctx, xb1, ykw2, xb2, ykw2, siva, 1, true);
  tekst(ctx, cxR, ykw2 - 13, `W2 = ${fmtDim(W2)}`, siva, "bold 10px Arial");
}

function izracunajPravokutniTKomad() {
  try {
    const W1 = citajBroj("k10-W1");
    const H1 = citajBroj("k10-H1");
    const L = citajBroj("k10-L");
    const W2 = citajBroj("k10-W2");
    const H2 = citajBroj("k10-H2");
    const B = citajBroj("k10-B");
    const kut = citajBroj("k10-kut");
    const deb = citajBroj("k10-deb");
    const gus = citajBroj("k10-gus");

    if (Math.min(W1, H1, L, W2, H2, B, deb, gus) <= 0) {
      throw new Error("Sve vrijednosti moraju biti veće od nule.");
    }
    if (W2 > W1) {
      throw new Error("Širina odvojka W2 ne može biti veća od širine glavnog kanala W1.");
    }
    if (kut < 15 || kut > 90) {
      throw new Error("Kut odvojka mora biti između 15 i 90 stupnjeva.");
    }

    const alpha = (kut * Math.PI) / 180;
    const sinA = Math.sin(alpha);
    const cotA = Math.cos(alpha) / sinA;

    const maxPomak = unosUnutarnjihDimenzija ? 2 * deb : 0;
    const H2Max = H2 + maxPomak;

    if (L < H2Max / sinA) {
      throw new Error("Duljina glavnog kanala L je premala za dubinu odvojka H2 pod zadanim kutom.");
    }
    if (B <= (H2Max / 2) * cotA) {
      throw new Error("Duljina odvojka B je premala za zadani kut i dubinu H2.");
    }

    const pov = (d) => {
      const w1 = W1 + d, h1 = H1 + d, w2 = W2 + d, h2 = H2 + d;
      const povGlavni = 2 * (w1 + h1) * L;
      const povOdvojak = 2 * (w2 + h2) * B;
      const otvor = (w2 * h2) / sinA;
      return (povGlavni + povOdvojak - otvor) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k10", povLima, povVanjska, masa);
    sakrijGresku("k10-err");
    crtajPravokutniTKomad(W1, H1, L, W2, H2, B, kut);
  } catch (err) {
    prikaziGresku("k10-err", err.message);
  }
}

// ==========================================
// 11. KUTNO KOLJENO PRAVOKUTNOG KANALA
// ==========================================

function povrsinaTrokuta3D(p1, p2, p3) {
  const ux = p2[0] - p1[0], uy = p2[1] - p1[1], uz = p2[2] - p1[2];
  const vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  return 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
}

function povrsinaZida(duljina2D, hStart, hKraj) {
  const dz = (hKraj - hStart) / 2;
  const kosaDuljina = Math.sqrt(duljina2D * duljina2D + dz * dz);
  return ((hStart + hKraj) / 2) * kosaDuljina;
}

const k11 = pripremiCanvas("k11-canvas");

function crtajKutnoKoljeno(A, B, W1, H1, W2, H2) {
  const { ctx, w, h } = k11;
  ocistiCanvas(ctx, w, h);

  const crvena = "red";
  const siva = "#555555";
  const osBoja = "#888888";

  const xVan = 78;
  const xKraj = 308;
  const xUnu = 262;

  const yTop = 75;
  const yBot = 335;
  const yUnu = 278;

  const xMidIn = (xVan + xUnu) / 2;
  const yMidOut = (yTop + yUnu) / 2;
  linija(ctx, xMidIn, yBot + 8, xMidIn, yMidOut, osBoja, 1, [10, 4, 2, 4]);
  linija(ctx, xMidIn, yMidOut, xKraj + 6, yMidOut, osBoja, 1, [10, 4, 2, 4]);

  linija(ctx, xVan, yTop, xKraj, yTop, crvena, 3);
  linija(ctx, xVan, yTop, xVan, yBot, crvena, 3);
  linija(ctx, xKraj, yTop, xKraj, yUnu, crvena, 3);
  linija(ctx, xUnu, yUnu, xKraj, yUnu, crvena, 3);
  linija(ctx, xUnu, yUnu, xUnu, yBot, crvena, 3);
  linija(ctx, xVan, yBot, xUnu, yBot, crvena, 3);

  linija(ctx, xVan, yTop, 30, yTop, siva, 1);
  linija(ctx, xVan, yBot, 30, yBot, siva, 1);
  strelica(ctx, 36, yTop, 36, yBot, siva, 1, true);
  tekst(ctx, 22, (yTop + yBot) / 2, `A = ${fmtDim(A)}`, siva, "bold 10px Arial", 90);

  linija(ctx, xVan, yTop, xVan, 42, siva, 1);
  linija(ctx, xKraj, yTop, xKraj, 42, siva, 1);
  strelica(ctx, xVan, 50, xKraj, 50, siva, 1, true);
  tekst(ctx, (xVan + xKraj) / 2, 37, `B = ${fmtDim(B)}`, siva, "bold 10px Arial");

  linija(ctx, xVan, yBot, xVan, 374, siva, 1);
  linija(ctx, xUnu, yBot, xUnu, 374, siva, 1);
  strelica(ctx, xVan, 366, xUnu, 366, siva, 1, true);
  tekst(ctx, xMidIn, 353, `W1 = ${fmtDim(W1)}`, siva, "bold 10px Arial");

  linija(ctx, xKraj, yTop, 344, yTop, siva, 1);
  linija(ctx, xKraj, yUnu, 344, yUnu, siva, 1);
  strelica(ctx, 336, yTop, 336, yUnu, siva, 1, true);
  tekst(ctx, 323, yMidOut, `W2 = ${fmtDim(W2)}`, siva, "bold 10px Arial", 90);

  const xr1 = 420;
  const xr2 = 506;
  const cxR = (xr1 + xr2) / 2;

  linija(ctx, cxR, yTop - 10, cxR, yBot + 10, osBoja, 1, [10, 4, 2, 4]);
  pravokutnik(ctx, xr1, yTop, xr2, yBot, crvena, 3);
  linija(ctx, xr1, yUnu, xr2, yUnu, crvena, 2, [10, 6]);

  linija(ctx, xr1, yBot, xr1, 374, siva, 1);
  linija(ctx, xr2, yBot, xr2, 374, siva, 1);
  strelica(ctx, xr1, 366, xr2, 366, siva, 1, true);
  tekst(ctx, cxR, 353, `H1 = ${fmtDim(H1)}`, siva, "bold 10px Arial");

  linija(ctx, xr1, yTop, xr1, 42, siva, 1);
  linija(ctx, xr2, yTop, xr2, 42, siva, 1);
  strelica(ctx, xr1, 50, xr2, 50, siva, 1, true);
  tekst(ctx, cxR, 37, `H2 = ${fmtDim(H2)}`, siva, "bold 10px Arial");
}

function izracunajKutnoKoljeno() {
  try {
    const A = citajBroj("k11-A");
    const B = citajBroj("k11-B");
    const W1 = citajBroj("k11-W1");
    const H1 = citajBroj("k11-H1");
    const W2 = citajBroj("k11-W2");
    const H2 = citajBroj("k11-H2");
    const deb = citajBroj("k11-deb");
    const gus = citajBroj("k11-gus");

    if (Math.min(A, B, W1, H1, W2, H2, deb, gus) <= 0) {
      throw new Error("Sve vrijednosti moraju biti veće od nule.");
    }

    const maxPomakPresjek = unosUnutarnjihDimenzija ? 2 * deb : 0;
    const maxPomakDuljina = unosUnutarnjihDimenzija ? deb : 0;

    if (W1 + maxPomakPresjek >= B + maxPomakDuljina) {
      throw new Error("Ulazna širina W1 mora biti manja od ukupne horizontalne duljine B.");
    }
    if (W2 + maxPomakPresjek >= A + maxPomakDuljina) {
      throw new Error("Izlazna duljina W2 mora biti manja od ukupne vertikalne duljine A.");
    }

    const pov = (d) => {
      const a = A + 0.5 * d;
      const b = B + 0.5 * d;
      const w1 = W1 + d;
      const h1 = H1 + d;
      const w2 = W2 + d;
      const h2 = H2 + d;
      const hm = (h1 + h2) / 2;

      const p1 = [0, 0, h1 / 2];
      const p2 = [w1, 0, h1 / 2];
      const p3 = [w1, a - w2, hm / 2];
      const p4 = [0, a, hm / 2];
      const p5 = [b, a - w2, h2 / 2];
      const p6 = [b, a, h2 / 2];

      const jednaBocna =
        povrsinaTrokuta3D(p1, p2, p3) +
        povrsinaTrokuta3D(p1, p3, p4) +
        povrsinaTrokuta3D(p3, p5, p6) +
        povrsinaTrokuta3D(p3, p6, p4);

      const zidLijevi = povrsinaZida(a, h1, hm);
      const zidGornji = povrsinaZida(b, hm, h2);
      const zidUnuVert = povrsinaZida(a - w2, h1, hm);
      const zidUnuHor = povrsinaZida(b - w1, hm, h2);

      return (2 * jednaBocna + zidLijevi + zidGornji + zidUnuVert + zidUnuHor) / 1_000_000;
    };

    const povLima = unosUnutarnjihDimenzija ? pov(deb) : pov(0);
    const povVanjska = unosUnutarnjihDimenzija ? pov(2 * deb) : pov(0);
    const masa = povLima * (deb / 1000) * gus;

    prikaziRezultate("k11", povLima, povVanjska, masa);
    sakrijGresku("k11-err");
    crtajKutnoKoljeno(A, B, W1, H1, W2, H2);
  } catch (err) {
    prikaziGresku("k11-err", err.message);
  }
}

// ==========================================
// ZUM SAMO ZA KALKULATORE (LIJEVI IZBORNIK FIKSAN)
// ==========================================

function postaviZum() {
  const container = document.getElementById("calc-container");
  const mainArea = document.getElementById("main-area");
  const btnOut = document.getElementById("zoom-out");
  const btnReset = document.getElementById("zoom-reset");
  const btnIn = document.getElementById("zoom-in");

  let zum = 1.0;
  try {
    const spremljeno = parseFloat(localStorage.getItem("hvac_calc_zoom"));
    if (Number.isFinite(spremljeno) && spremljeno >= 0.7 && spremljeno <= 1.6) {
      zum = spremljeno;
    }
  } catch (e) {}

  function primijeniZum(noviZum) {
    zum = Math.round(Math.min(1.6, Math.max(0.7, noviZum)) * 10) / 10;
    container.style.zoom = String(zum);
    btnReset.textContent = `${Math.round(zum * 100)}%`;
    try {
      localStorage.setItem("hvac_calc_zoom", String(zum));
    } catch (e) {}
  }

  btnOut.addEventListener("click", () => primijeniZum(zum - 0.1));
  btnReset.addEventListener("click", () => primijeniZum(1.0));
  btnIn.addEventListener("click", () => primijeniZum(zum + 0.1));

  mainArea.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        primijeniZum(zum + (e.deltaY < 0 ? 0.1 : -0.1));
      }
    },
    { passive: false }
  );

  primijeniZum(zum);
}

// ==========================================
// POVEZIVANJE DOGAĐAJA I POČETNI IZRAČUN
// ==========================================

function azurirajMaterijal(selectEl, inputEl, fokusiraj = false) {
  if (selectEl.value === "manual") {
    inputEl.disabled = false;
    if (fokusiraj) {
      inputEl.focus();
      inputEl.select();
    }
  } else {
    inputEl.value = selectEl.value;
    inputEl.disabled = true;
  }
}

function poveziKalkulator(sekcijaId, gumbId, funkcija) {
  sviKalkulatori.push(funkcija);
  document.getElementById(gumbId).addEventListener("click", funkcija);
  const sekcija = document.getElementById(sekcijaId);

  const matSelect = sekcija.querySelector(".mat-select");
  const gusInput = sekcija.querySelector('input[id$="-gus"]');

  if (matSelect && gusInput) {
    azurirajMaterijal(matSelect, gusInput, false);
    matSelect.addEventListener("change", () => {
      azurirajMaterijal(matSelect, gusInput, true);
      funkcija();
    });
  }

  sekcija.querySelectorAll("input").forEach((unos) => {
    unos.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        funkcija();
      }
    });
  });

  funkcija();
}

window.addEventListener("DOMContentLoaded", () => {
  postaviZum();
  postaviNacinDimenzija();
  poveziKalkulator("kanal", "k1-btn", izracunajKanal);
  poveziKalkulator("koljeno", "k2-btn", izracunajKoljeno);
  poveziKalkulator("prav-prijelaz", "k3-btn", izracunajPravPrijelaz);
  poveziKalkulator("kruzni-kanal", "k4-btn", izracunajKruzniKanal);
  poveziKalkulator("kruzno-koljeno", "k5-btn", izracunajKruznoKoljeno);
  poveziKalkulator("kruzni-prijelaz", "k6-btn", izracunajKruzniPrijelaz);
  poveziKalkulator("prav-kruzni-prijelaz", "k7-btn", izracunajPravKruzniPrijelaz);
  poveziKalkulator("s-komad", "k8-btn", izracunajSKomad);
  poveziKalkulator("kruzni-t-komad", "k9-btn", izracunajKruzniTKomad);
  poveziKalkulator("pravokutni-t-komad", "k10-btn", izracunajPravokutniTKomad);
  poveziKalkulator("kutno-koljeno", "k11-btn", izracunajKutnoKoljeno);
});
