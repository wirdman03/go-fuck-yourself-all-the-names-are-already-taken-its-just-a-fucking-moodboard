FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node server /app/server
RUN cd server && npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --chown=node:node src/local-core.js /app/src/local-core.js
COPY --chown=node:node dist/web /app/dist/web
COPY --chown=node:node dist/Moodboard.html /app/dist/Moodboard.html
COPY --chown=node:node dist/Moodboard-source.zip /app/dist/Moodboard-source.zip
COPY --chown=node:node LICENSE THIRD_PARTY_NOTICES.md /app/
RUN mkdir /data /backups && chown node:node /data /backups
USER node
ENV LISTEN_HOST=0.0.0.0 PORT=18930 DATA_DIR=/data
EXPOSE 18930
CMD ["node", "server/main.mjs"]
