# FARMSUTRA

FARMSUTRA helps farmers compare buyer offers by estimated net proceeds instead of headline price, keep a local record of selling decisions, and ask a Gemini-powered farming assistant for general guidance.

## MVP features

- English and Hindi interface.
- Crop and harvest quantity entry.
- Buyer-offer comparison using `quantity × price per quintal − transport − deductions`.
- Farm Passport for saved selling records.
- Gemini assistant that receives the selected language and the current crop/offer context.

## Run locally

1. Install Node.js and npm.
2. Install project dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and add a Gemini API key:

   ```env
   GEMINI_API_KEY=your_key_here
   ```

   Keep `.env` private; it is excluded by `.gitignore`.

4. Start the app and assistant API:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173).

The assistant requires internet access and a valid Gemini API key. The key is read by the local server and is not included in frontend code.

## Deploy to Render

1. Push the project source to a GitHub repository. Do not upload `.env`; keep it local.
2. In Render, create a new Blueprint from that repository. Render will use `render.yaml` to build and start the web service.
3. Add `GEMINI_API_KEY` as a secret environment variable in Render, then deploy.

The Node server serves the built Vite app and `/api/assistant` from the same origin. `/healthz` is the service health-check route.

## Demo flow

1. Select a crop and enter the harvest quantity.
2. Compare the sample buyer offers or add your own offer with price and costs.
3. Review the best estimated net proceeds and save the decision to Farm Passport.
4. Open Farm Passport to review or delete saved records.
5. Ask the assistant a question in English or Hindi.

## MVP limitations

- Buyer prices and expenses are entered by the farmer; FARMSUTRA does not provide live market prices.
- Farm Passport records and language preference are stored in the current browser only. They are not synced across devices, and clearing browser data can remove them.
- Gemini responses are informational. Verify important crop, market, and selling decisions with trusted local sources.
