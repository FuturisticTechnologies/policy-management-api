# Remote Aires-like Policy API

This is a real remotely deployable REST API for development/integration testing. It is Aires-LIKE, not the proprietary Aires production API.

## Deploy on Render (free testing tier)

1. Put this `aires-policy-api` folder in a GitHub repository.
2. In Render choose **New -> Web Service**.
3. Connect the repository.
4. If this API is in a subfolder, set Root Directory to `aires-policy-api`.
5. Build Command: `npm install`
6. Start Command: `npm start`
7. Choose Free and deploy.

Render will provide an HTTPS URL such as:
`https://aires-policy-api-xxxx.onrender.com`

Test `/health`, `/policies`, `/policies/1001`, `/policies/1001/benefits`.

## Angular

Set the development API base URL to your Render URL and keep the existing endpoint paths.

## Important

Render free web services can sleep after inactivity, so the first request after a period of inactivity can be slow. The free filesystem is also ephemeral; CRUD changes are for development/testing and can be lost after restart/redeploy. For durable data, use a hosted database such as Supabase.
