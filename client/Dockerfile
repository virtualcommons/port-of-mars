FROM node:24-bookworm

LABEL maintainer="Allen Lee <allen.lee@asu.edu>"

EXPOSE 3000

WORKDIR /code/client

COPY ./client/package.json ./client/package-lock.json ./client/.npmrc /code/client/
RUN npm ci

COPY ./shared/package.json ./shared/package-lock.json /code/shared/
RUN cd /code/shared && npm ci

COPY ./client /code/client
COPY ./shared /code/shared

ENV NODE_ENV=development

CMD ["npm", "run", "serve"]
