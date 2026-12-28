const PLANES = [
  {
    nombre: "PLAN ECO",
    meses: 48,
    cantRef: 4,
    pctEntrega: 0.10,
    pctRef: 0.04,
    pctRenov: 0.25,
    beneficios: ["🛡️ Seguro gratuito 1 año", "📄 Escritura 100%"]
  },
  {
    nombre: "PLAN PLUS 3",
    meses: 36,
    cantRef: 3,
    pctEntrega: 0.15,
    pctRef: 0.04,
    pctRenov: 0.36,
    beneficios: ["🛡️ Seguro gratuito 3 años", "🔧 Mantenimiento básico 3 años", "📄 Escritura 100%"]
  },
  {
    nombre: "PLAN FAMILIAR",
    meses: 60,
    cantRef: 5,
    pctEntrega: 0.10,
    pctRef: 0.04,
    pctRenov: 0.00,
    beneficios: ["🛡️ Seguro gratuito 1 año", "📄 Escritura 100%"]
  }
];

function parseMonto(raw, moneda) {
  if (!raw) return 0;
  let s = String(raw).trim().replace(/\s+/g, "");

  if (moneda === "PYG") {
    s = s.replace(/[.,]/g, "");
    return parseFloat(s) || 0;
  }

  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) {
    s = s.replace(/[.,]/g, "");
  } else if (s.includes(",") && s.includes(".")) {
    s = s.replace(/,/g, "");
  } else if (s.includes(",")) {
    const parts = s.split(",");
    s = parts[1]?.length === 3 ? s.replace(/,/g, "") : s.replace(",", ".");
  }

  return parseFloat(s) || 0;
}

const fmt = (n) => Math.round(n).toLocaleString("es-PY");
const redGs = (usd, tc) => Math.round((usd * tc) / 1000) * 1000;

let ultimoTextoWhatsApp = "";

function calcular() {
  const tc = Math.max(1, parseMonto(document.getElementById("tc").value, "PYG") || 1);

  const monPrecio = document.getElementById("monedaPrecio").value;
  const rawPrecio = parseMonto(document.getElementById("precio").value, monPrecio);
  const precioUsd = monPrecio === "USD" ? rawPrecio : rawPrecio / tc;

  const monEntrega = document.getElementById("monedaEntrega").value;
  const rawEntrega = parseMonto(document.getElementById("entrega").value, monEntrega);

  const monBono = document.getElementById("monedaBono").value;
  const rawBono = parseMonto(document.getElementById("bono").value, monBono);
  const bonoUsd = monBono === "USD" ? rawBono : rawBono / tc;

  const destinoBono = document.getElementById("destinoBono").value;
  const conRefuerzos = document.getElementById("conRefuerzos").checked;

  document.getElementById("tcBadge").textContent =
    `💱 TC: ${fmt(tc)} Gs.  ·  Ref: USD ${fmt(precioUsd)}`;

  const cont = document.getElementById("resultados");
  cont.innerHTML = "";

  let texto = `🚗 *GARDEN BY SEBASTIAN LEBEVRE*\n💵 Precio ref.: USD ${fmt(precioUsd)}\n💱 Cambio del día: ${fmt(tc)} Gs.\n\n`;

  PLANES.forEach((p) => {
    const entregaUsd = rawEntrega > 0
      ? (monEntrega === "USD" ? rawEntrega : rawEntrega / tc)
      : Math.round(precioUsd * p.pctEntrega);

    const renovUsd = Math.round(precioUsd * p.pctRenov);
    let refAnualUsd = conRefuerzos ? Math.round(precioUsd * p.pctRef) : 0;
    let totalRefUsd = refAnualUsd * p.cantRef;

    let bonoCuotas = 0;
    if (destinoBono === "refuerzos" && conRefuerzos && p.cantRef > 0) {
      const aplicadoRef = Math.min(bonoUsd, totalRefUsd);
      totalRefUsd -= aplicadoRef;
      refAnualUsd = Math.round(totalRefUsd / p.cantRef);
      bonoCuotas = Math.max(0, bonoUsd - aplicadoRef);
    } else {
      bonoCuotas = bonoUsd;
    }

    const saldoUsd = precioUsd - entregaUsd - totalRefUsd - renovUsd - bonoCuotas;
    const cuotaUsd = Math.round(saldoUsd / p.meses);

    const entregaPyg = redGs(entregaUsd, tc);
    const cuotaPyg = redGs(cuotaUsd, tc);
    const refPyg = redGs(refAnualUsd, tc);
    const renovPyg = redGs(renovUsd, tc);

    const aviso = saldoUsd < 0 ? "⚠️ La entrega o el bono superan el saldo del plan." : "";

    cont.innerHTML += `
      <article class="plan-box">
        <div class="plan-top">
          <h3 class="plan-name">${p.nombre}</h3>
          <span class="plan-pill">${p.meses} meses</span>
        </div>

        <div class="cuota-banner">
          <div class="kicker">💳 Cuota mensual</div>
          <div class="main-usd">USD ${fmt(cuotaUsd)}</div>
          <div class="sub-gs">Gs. ${fmt(cuotaPyg)}</div>
        </div>

        <div class="rows-stack">
          <div class="data-row">
            <span class="lbl">💵 Entrega inicial</span>
            <span class="vals">
              <span class="usd">USD ${fmt(entregaUsd)}</span>
              <span class="gs">Gs. ${fmt(entregaPyg)}</span>
            </span>
          </div>

          ${conRefuerzos ? `
          <div class="data-row">
            <span class="lbl">📌 Refuerzos (${p.cantRef}x anuales)</span>
            <span class="vals">
              <span class="usd">USD ${fmt(refAnualUsd)} c/u</span>
              <span class="gs">Gs. ${fmt(refPyg)} c/u</span>
            </span>
          </div>` : ""}

          ${renovUsd > 0 ? `
          <div class="data-row">
            <span class="lbl">🔄 Renovación</span>
            <span class="vals">
              <span class="usd">USD ${fmt(renovUsd)}</span>
              <span class="gs">Gs. ${fmt(renovPyg)}</span>
            </span>
          </div>` : ""}
        </div>

        ${aviso ? `<div class="warn-box">${aviso}</div>` : ""}

        <div class="benefits-box">
          ${p.beneficios.map((b) => `<span class="benefit-chip">${b}</span>`).join("")}
        </div>
      </article>
    `;

    texto += `━━━━━━━━━━━━━━━\n`;
    texto += `*${p.nombre}* (${p.meses} meses)\n`;
    texto += `💵 Entrega: USD ${fmt(entregaUsd)}\n`;
    texto += `💵 Entrega Gs.: ${fmt(entregaPyg)}\n`;
    texto += `💳 Cuota: USD ${fmt(cuotaUsd)}\n`;
    texto += `💳 Cuota Gs.: ${fmt(cuotaPyg)}\n`;
    if (conRefuerzos) {
      texto += `📌 Refuerzos: ${p.cantRef}x USD ${fmt(refAnualUsd)}\n`;
      texto += `📌 Refuerzos Gs.: ${fmt(refPyg)} c/u\n`;
    }
    if (renovUsd > 0) {
      texto += `🔄 Renovación: USD ${fmt(renovUsd)}\n`;
      texto += `🔄 Renovación Gs.: ${fmt(renovPyg)}\n`;
    }
    texto += `✅ ${p.beneficios.join(" · ")}\n\n`;
  });

  ultimoTextoWhatsApp = texto.trim();
}

document.querySelectorAll("input, select").forEach((el) => {
  el.addEventListener("input", calcular);
  el.addEventListener("change", calcular);
});

document.getElementById("btnCopiar").addEventListener("click", async () => {
  await navigator.clipboard.writeText(ultimoTextoWhatsApp);
  const btn = document.getElementById("btnCopiar");
  const prev = btn.textContent;
  btn.textContent = "✅ ¡Copiado para WhatsApp!";
  setTimeout(() => (btn.textContent = prev), 1600);
});

calcular();