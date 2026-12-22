const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

const MP_ACCESS_TOKEN = defineSecret("MP_ACCESS_TOKEN");

exports.criarPreferenciaMP = onRequest(
  {
    cors: ["https://tiagofagundessantana-sketch.github.io"],
    secrets: [MP_ACCESS_TOKEN],
  },
  async (req, res) => {
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Método não permitido" });
    }

    try {
      const { items, payer, back_url } = req.body || {};
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Carrinho vazio" });
      }

      const preferencia = {
        items: items.map((item) => ({
          title: String(item.title || "Produto CARBOMEL"),
          quantity: Math.max(1, Number(item.quantity || 1)),
          unit_price: Number(item.unit_price || 0),
          currency_id: "BRL",
        })),
        payer: {
          name: payer?.name || "",
          email: payer?.email || "",
        },
        back_urls: {
          success: back_url || "https://tiagofagundessantana-sketch.github.io/mel/",
          failure: back_url || "https://tiagofagundessantana-sketch.github.io/mel/",
          pending: back_url || "https://tiagofagundessantana-sketch.github.io/mel/",
        },
        auto_return: "approved",
      };

      const mpResp = await fetch("https://api.mercadopago.com/checkout/preferences", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${MP_ACCESS_TOKEN.value()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(preferencia),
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
      return res.status(500).json({ error: err.message || "Erro interno na função" });
    }
  }
);