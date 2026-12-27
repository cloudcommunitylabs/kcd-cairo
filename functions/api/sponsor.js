/**
 * Cloudflare Pages Function behind the sponsor form on the landing page.
 *
 * POST /api/sponsor creates an item on the "Interest form" board in monday,
 * tagged KCD Cairo. It needs MONDAY_API_TOKEN set as a secret on the Pages
 * project. Errors use 4xx codes on purpose: Cloudflare replaces 502/503/504
 * bodies with its own error page.
 */
const MONDAY = {
  boardId: "18437518126",
  groupId: "topics",
  columns: {
    name: "short_texthkwitnzo",
    email: "email6130brn3",
    events: "multi_selectrh4e16av",
    notes: "long_text5b5jecmz",
  },
  // Dropdown label "KCD Cairo 2027 (16 Apr)".
  eventLabelId: 0,
};

const CREATE_ITEM = `mutation ($board: ID!, $group: String!, $name: String!, $values: JSON!) {
  create_item(board_id: $board, group_id: $group, item_name: $name, column_values: $values) { id }
}`;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

async function createItem(token, { name, company, email, tier, message }) {
  const { columns } = MONDAY;
  const notes = [`Interested in: ${tier}`, "Source: KCD Cairo website", message].filter(Boolean).join("\n");
  const res = await fetch("https://api.monday.com/v2", {
    method: "POST",
    headers: { authorization: token, "content-type": "application/json" },
    body: JSON.stringify({
      query: CREATE_ITEM,
      variables: {
        board: MONDAY.boardId,
        group: MONDAY.groupId,
        name: company,
        values: JSON.stringify({
          [columns.name]: name,
          [columns.email]: { email, text: email },
          [columns.events]: { ids: [MONDAY.eventLabelId] },
          [columns.notes]: { text: notes },
        }),
      },
    }),
  });
  const text = await res.text();
  // monday reports most errors in the body of a 200 response, so check for the created item.
  if (!res.ok || !JSON.parse(text)?.data?.create_item?.id) {
    throw new Error(`monday ${res.status}: ${text.slice(0, 300)}`);
  }
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object") {
    return json({ error: "Invalid body" }, 400);
  }
  const field = (key) => String(body[key] ?? "").trim();

  // Honeypot: bots fill the hidden "website" field. Pretend success.
  if (field("website")) {
    return json({ ok: true });
  }

  const fields = {
    name: field("name"),
    company: field("company"),
    email: field("email"),
    tier: field("tier") || "Not sure yet",
    message: field("message"),
  };
  if (!fields.name || !fields.company || !isEmail(fields.email)) {
    return json({ error: "name, company and a valid email are required" }, 422);
  }
  // A monday long text column holds 2,000 characters, including the lines added in front of the message.
  if (fields.name.length > 200 || fields.company.length > 200 || fields.tier.length > 50 || fields.message.length > 1800) {
    return json({ error: "Too long" }, 413);
  }

  if (!env.MONDAY_API_TOKEN) {
    return json({ error: "Form delivery is not configured" }, 501);
  }
  try {
    await createItem(env.MONDAY_API_TOKEN, fields);
    return json({ ok: true });
  } catch (error) {
    console.error("sponsor form delivery failed", error);
    return json({ error: "Delivery failed" }, 424);
  }
}

export const onRequest = () => json({ error: "Method not allowed" }, 405, { allow: "POST" });
