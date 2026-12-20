export default async function handler(req, res) {
  // Libera CORS para o seu site no GitHub Pages conseguir chamar a API
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return res.status(500).json({ error: "MP_ACCESS_TOKEN não configurado na Vercel." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { items, payer, external_reference, back_urls } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Nenhum item enviado para o checkout." });
    }

    const mpResp = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        items: items.map((item) => ({
          title: String(item.title || "Produto CARBOMEL"),
          quantity: Number(item.quantity || 1),
          currency_id: "BRL",
          unit_price: Number(item.unit_price || 0),
        })),
        payer: payer || undefined,
        external_reference: external_reference || undefined,
        back_urls: back_urls || {
          success: "https://tiagofagundessantana-sketch.github.io/mel/",
          failure: "https://tiagofagundessantana-sketch.github.io/mel/",
          pending: "https://tiagofagundessantana-sketch.github.io/mel/",
        },
        auto_return: "approved",
      }),
    });

    const data = await mpResp.json();

    if (!mpResp.ok) {
      return res.status(mpResp.status).json({
        error: data.message || "Erro ao criar preferência no Mercado Pago",
        details: data,
      });
    }

    return res.status(200).json({
      id: data.id,
      init_point: data.init_point,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Erro interno" });
  }
}