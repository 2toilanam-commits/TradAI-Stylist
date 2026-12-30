# TradAI Stylist

**Explore Vietnamese traditional clothing through an interactive wardrobe.**

[Try TradAI Stylist](https://tro-ly-co-phuc.ai.studio/) · [Take a quick tour](#a-tết-photo-session) · [Explore the code](#how-it-works) · [Run locally](#local-development)

TradAI Stylist helps students and curious newcomers explore *Việt phục*, a broad term for Vietnamese clothing traditions. Choose an outfit for an occasion, try different combinations on a digital model, and learn the names and cultural context of the garments you see.

The current interface is in Vietnamese. The guide below pairs Vietnamese labels with their English meanings.

## A Tết photo session

Imagine a student planning photos for Tết, the Vietnamese Lunar New Year. They know where they want to take the photos but have no idea what to wear.

1. **Start with the setting.** Upload a photo of the location in **AI Scanner**. Review the suggested outfit and the reasoning behind it.
2. **Make it your own.** Select **Mở trong Studio** (Open in Studio). Try a different garment, adjust its color, or add a *nón lá* (conical hat).
3. **Compare two looks.** Use **So sánh** (Compare) to move the slider between outfits. Look at how the color and accessories change the overall effect.
4. **Keep a shortlist.** Save the looks you like and revisit them in **Đã lưu** (Saved) before deciding what to borrow, rent, or wear.

Prefer to explore without uploading a photo? Open the **Studio** directly, or ask the AI assistant:

> Gợi ý trang phục Việt phục để chụp ảnh Tết ở sân đình.
>
> *What traditional Vietnamese outfit would you suggest for Tết photos in a communal house courtyard?*

## Learn through the clothing

| Feature | What you can explore |
| --- | --- |
| **Sổ Việt Phục** · Cultural handbook | Read about garments such as the *áo ngũ thân* (five-panel tunic) and *áo Nhật Bình*, and follow the references provided in the handbook. |
| **2.5D Lookbook** | Browse styled looks and see how garments and accessories work together. |
| **Quiz Cổ Phục** · Heritage quiz | Match pairs, identify visual details, and listen to Vietnamese garment names. |

The wardrobe includes traditional garments and contemporary pieces. A creative combination may be suitable for a photo session without being historically accurate. For a period reconstruction or formal ceremony, check the handbook references and consult a knowledgeable practitioner.

## How it works

The Studio assembles outfits from illustrated layers. Gemini helps interpret questions and images, while the renderer displays pieces from the wardrobe. Changing a shoe or recoloring a garment does not require generating a new image.

| Component | Implementation |
| --- | --- |
| **Wardrobe and rendering** | The [layer registry](src/data/studioLayerRegistry.ts) maps wardrobe items to visual assets. The [avatar stage](src/components/avatar/LayeredAvatarStage.tsx) stacks them on a base model. |
| **Fabric colors** | [Recoloring utilities](src/utils/fabricRecolor.ts) use [garment masks](public/assets/studio-layers/masks/) to target fabric regions while preserving visual details. |
| **Styling guidance** | The [shared rule engine](src/shared/stylingRuleEngine.ts) helps keep recommendations consistent across the Studio, assistant, and scanner. |
| **AI integration** | The [Gemini service](src/services/geminiService.ts) and [server](server.ts) handle AI requests. Curated suggestions provide a fallback when live recommendations are unavailable. |
| **Cultural content** | The [handbook data](src/shared/culturalHandbookData.ts) and [quiz content](src/data/heritageQuizData.ts) are maintained separately from the interface. |

**Core technologies** — React, TypeScript, Vite, Google Gemini, WebP illustrations, and PNG masks.

## Local development

The repository includes a Bun lockfile. The steps below use Bun and assume a development script named `dev`. Check [package.json](package.json) for the scripts available in your checkout.

### 1. Get the project

Install [Git](https://git-scm.com/) and [Bun](https://bun.sh/), then run:

```sh
git clone https://github.com/2toilanam-commits/TradAI-Stylist.git
cd TradAI-Stylist
bun install
```

### 2. Configure Gemini

Open [.env.example](.env.example) and use its variable names to configure your local server environment. For live AI features, supply your own [Gemini API key](https://aistudio.google.com/apikey).

Keep the key on the server. Leave only placeholders in `.env.example`, and make sure Git ignores any local file containing credentials. Never put the key in a `VITE_` variable or browser code.

### 3. Start the app

```sh
bun run dev
```

Open the local URL printed in the terminal. If the script name differs, run `bun run` to list the available scripts and select the one that starts the application server.

### Quick checks

- **Studio:** Select a garment, change its color, and check that the background and accessories retain their original colors.
- **Comparison:** Save two outfits and move the comparison slider to both ends.
- **Scanner:** With Gemini configured, upload a scene, open the suggestion in the Studio, and check that the suggested pieces appear.
- **Quiz:** Start a round and play an audio hint.

## Development notes

TradAI Stylist began as an independent student project before Cosmo Hacks 2026. The earlier versions established the interactive wardrobe and AI styling concept. During the event period, I continued work on the third iteration, refining the interface, fixing bugs, and improving consistency across styling tools.

I used Google AI Studio and Gemini to prototype components, write and debug code, and iterate on prompts. I designed the user flows, evaluated recommendations, and manually tested outfit combinations. My V3 checks covered **37 combinations on the female model and 27 on the male model**. These checks focused on how the pieces rendered together. Historical accuracy requires separate review.

## Author

**Lưu Viết Trần Nam**  
Natural Resource Economics · National Economics University · Hanoi, Vietnam
