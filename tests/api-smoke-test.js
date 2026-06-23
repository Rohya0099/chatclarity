const API_URL = process.env.API_URL || "http://127.0.0.1:3001/api/analyze";

const samples = [
  {
    name: "high interest/flirty",
    text: [
      "Me: Kal coffee pe jaana hai?",
      "Them: Haha maybe, tum itne confident kaise ho?",
      "Me: Bas tumse baat karke confidence aa gaya.",
      "Them: Smooth. Friday evening free hu, let's see.",
      "Me: Done, I'll find a nice place.",
      "Them: Achha place hona chahiye, no boring vibes."
    ].join("\n")
  },
  {
    name: "neutral/uncertain",
    text: [
      "Me: Hey, are you free this weekend?",
      "Them: Not sure yet.",
      "Me: No worries, just checking.",
      "Them: Okay."
    ].join("\n")
  },
  {
    name: "low interest/dry replies",
    text: [
      "Me: I had a really good time talking to you yesterday.",
      "Them: ok",
      "Me: Want to do something this week?",
      "Them: busy",
      "Me: Maybe another day?",
      "Them: hmm"
    ].join("\n")
  },
  {
    name: "mixed signals",
    text: [
      "Me: I like talking to you.",
      "Them: Haha you're sweet.",
      "Me: Want to meet Friday?",
      "Them: Maybe, let's see. Work is crazy.",
      "Me: No pressure.",
      "Them: I do enjoy our chats though."
    ].join("\n")
  },
  {
    name: "one-sided user overinvesting",
    text: [
      "Me: Hey, just checking in.",
      "Me: I know you are busy but I miss talking.",
      "Me: If I did something wrong, tell me.",
      "Me: Are you there?"
    ].join("\n")
  },
  {
    name: "Hinglish",
    text: [
      "Me: kya tum kal free ho?",
      "Them: haha maybe, tum itne confident kaise ho?",
      "Me: bas tumse baat karke confidence aa gaya",
      "Them: smooth, friday dekhte hain"
    ].join("\n"),
    replyPattern: /mood|tum|vibe|baat|comfortable/i
  },
  {
    name: "Roman Marathi",
    text: [
      "Me: tu udya free ahes ka?",
      "Them: haha baghu, tu khup confident ahes",
      "Me: chal coffee la bhetu",
      "Them: friday la baghu"
    ].join("\n"),
    replyPattern: /mood|chal|vibe|baghu|comfortable|bolu/i
  },
  {
    name: "Marathi Devanagari",
    text: [
      "मी: तू उद्या मोकळी आहेस का?",
      "तू: बघू, तू खूप आत्मविश्वासात आहेस",
      "मी: चल कॉफीला भेटू",
      "तू: शुक्रवारी बघू"
    ].join("\n"),
    replyPattern: /मला|vibe|ठीक|बघू|comfortable|बोलू/
  },
  {
    name: "Tanglish",
    text: [
      "Me: nee nalaiku free ah?",
      "Them: haha maybe, romba confident ah iruka",
      "Me: coffee polama?",
      "Them: seri friday paakalam"
    ].join("\n"),
    replyPattern: /vibe|seri|mood|paakalam|pannalam|pesalam/i
  },
  {
    name: "complex long chat",
    text: [
      "Me: I feel like sometimes we talk a lot and then you disappear.",
      "Them: I know, work has been a lot. I am not ignoring you.",
      "Me: I just don't want to be the only one trying.",
      "Them: That's fair. I like talking to you, I just move slowly.",
      "Me: So should I stop asking to meet?",
      "Them: No, don't stop. Maybe next weekend when things calm down?",
      "Me: I can do that, but only if you actually want it.",
      "Them: I do. I just don't want to promise and cancel. You deserve better than that."
    ].join("\n")
  },
  {
    name: "very short invalid chat",
    text: "hi",
    expectedStatus: 400
  }
];

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const text = await response.text();
  let json;

  try {
    json = text ? JSON.parse(text) : null;
  } catch (error) {
    json = { raw: text };
  }

  return {
    status: response.status,
    json
  };
}

function assertAnalysisShape(sample, data) {
  if (!Number.isFinite(Number(data && data.score))) throw new Error(`${sample.name} did not return a valid score`);
  if (typeof data.label !== "string" || !data.label) throw new Error(`${sample.name} did not return label`);
  if (!Array.isArray(data.psychology_read) || data.psychology_read.length === 0) throw new Error(`${sample.name} did not return psychology_read`);
  if (!data.replies || !data.replies.bold || !data.replies.playful || !data.replies.safe) throw new Error(`${sample.name} did not return replies`);
  if (!["bold", "playful", "safe"].includes(data.recommended_reply)) throw new Error(`${sample.name} did not return recommended_reply`);
  if (!data.emotional_investment || typeof data.emotional_investment !== "object") throw new Error(`${sample.name} did not return emotional_investment`);
  if (!data.conversation_momentum || typeof data.conversation_momentum !== "object") throw new Error(`${sample.name} did not return conversation_momentum`);

  const replies = Object.values(data.replies).join(" ");
  if (sample.replyPattern && !sample.replyPattern.test(replies)) {
    throw new Error(`${sample.name} replies did not match expected language style`);
  }
}

async function run() {
  console.log(`API smoke test target: ${API_URL}`);

  for (const sample of samples) {
    console.log(`\n=== ${sample.name} ===`);
    const result = await postJson(API_URL, {
      text: sample.text,
      userId: `smoke_${sample.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}`,
      tier: "free"
    });
    console.log("Status:", result.status);
    console.log("Response JSON:");
    console.log(JSON.stringify(result.json, null, 2));

    const expectedStatus = sample.expectedStatus || 200;
    if (result.status !== expectedStatus) {
      throw new Error(`${sample.name} expected status ${expectedStatus}, got ${result.status}`);
    }

    if (expectedStatus === 200) {
      const data = result.json && (result.json.data || result.json);
      assertAnalysisShape(sample, data);
    }
  }
}

run().catch((error) => {
  const isConnectionError = error && (
    error.code === "ECONNREFUSED"
    || String(error.cause && error.cause.code) === "ECONNREFUSED"
    || String(error.message || "").includes("fetch failed")
  );

  if (isConnectionError) {
    console.error(`\nCould not reach the API server at ${API_URL}.`);
    console.error("Start it in another PowerShell window with:");
    console.error("  npm.cmd run dev");
    process.exitCode = 1;
    return;
  }

  console.error("\nAPI smoke test failed unexpectedly.");
  console.error(error);
  process.exitCode = 1;
});
