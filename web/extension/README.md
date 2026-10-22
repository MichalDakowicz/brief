# Brief browser capture

Build with `npm run extension --workspace @brief/web`. Load the printed directory as an unpacked extension in Chrome or Edge. The default target is the separate local web app on port 5173. Set `BRIEF_WEB_ORIGIN` before building for the deployed Brief origin.
The popup captures only the active tab title/address and the words you choose. Context menus capture a selection, page or image reference. Alt+Shift+B captures the current page. Captures persist in extension storage while Brief is closed or signed out.
The content bridge talks only to the configured Brief origin. The app writes captures with its own existing session; no access or refresh token leaves the app. Stable request and note IDs make retries idempotent. The paired desktop host is not required for capture.
Extension installation and real Chrome/Edge lifecycle checks are separate from the web preview. Image context capture currently retains the source URL rather than downloading image bytes.
